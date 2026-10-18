# Architectural Survey & Codebase Exploration Report

## 1. Observation

### 1.1 Project Structure & Build Configuration
- **Package Configuration** (`package.json`):
  - Dependencies: `@ai-sdk/anthropic` (^4.0.78), `@e2b/desktop` (^2.4.0), `@supabase/supabase-js` (^2.117.3), `ai` (^7.0.136), `dotenv` (^18.0.6), `node-telegram-bot-api` (^0.66.0), `playwright` (^1.64.0), `zod` (^3.25.76).
  - DevDependencies: `@types/node` (^26.6.4), `@types/node-telegram-bot-api` (^0.64.15), `tsx` (^4.23.15), `typescript` (^7.0.2).
  - Scripts:
    ```json
    "scripts": {
      "start": "tsx src/index.ts",
      "start:bot": "tsx src/telegram_bot.ts",
      "test": "tsx test_agent.ts"
    }
    ```
- **TypeScript Configuration** (`tsconfig.json`):
  - Lines 1–13:
    ```json
    {
      "compilerOptions": {
        "target": "ES2022",
        "module": "CommonJS",
        "moduleResolution": "bundler",
        "strict": true,
        "esModuleInterop": true,
        "skipLibCheck": true,
        "forceConsistentCasingInFileNames": true,
        "outDir": "./dist"
      },
      "include": ["src/**/*"]
    }
    ```
  - `npx tsc --noEmit` only includes `src/**/*` and exits cleanly with 0 errors (verified via CLI: exit code 0).
- **Test Runner Location & Framework**:
  - Direct search for `tests/` directory (`find_by_name`) returned 0 results. There is **no separate `tests/` directory**; tests are organized as standalone scripts in the project root (`test_*.ts`).
  - Running `npm test` executes `tsx test_agent.ts`.
  - CLI execution of `npm test` completed with code 0:
    ```
    ========================================
    Results: 101 passed, 0 failed
    ========================================
    ```
  - Test harness in `test_agent.ts:9-20`: Custom lightweight test runner:
    ```typescript
    let testsPassed = 0;
    let testsFailed = 0;
    function assert(condition: boolean, message: string) { ... }
    ```
  - Mocking framework: Uses `MockLanguageModelV4` from `ai/test` to deterministically mock LLM turn flows without external network or LLM API calls. Mocks `desktop` (`screenshot`, `commands.run`, `files.read`), and `mockBot` (`sendMessage`, `sendPhoto`).

### 1.2 Tool Architecture in `src/tools/`
- **File Organization**:
  - `src/tools/computer_use.ts`: Exports `getComputerTools(desktop: Sandbox, onSendImage?: (buffer: Buffer, caption?: string) => Promise<void> | void): any`.
    - Tools registered: `mouse_move`, `left_click`, `type_text`, `press_key`, `run_bash`, `send_sandbox_image`, `finish`.
    - Parameter definitions: Built with `zod` via `inputSchema: z.object({...})`.
    - `run_bash` (lines 53–76): Disables default timeout with `{ timeoutMs: 0 }`, captures stdout/stderr, and truncates both to the most recent 4,000 characters (`slice(-4000)`).
    - `send_sandbox_image` (lines 78–100): Reads file from E2B via `desktop.files.read(filePath, { format: 'bytes' })`, guards against 0-byte images, and calls `onSendImage(buf, caption)` if provided.
  - `src/tools/browser_tools.ts`: Exports `getBrowserTools(browserManager: BrowserManager, options?: { allowDelivery?: boolean })`.
    - Tools: `browser_navigate`, `browser_click`, `browser_type`, `browser_press_key`, `browser_get_content`, `browser_scroll`, `browser_screenshot`, `browser_eval`.
    - `browser_screenshot` delivery gating (lines 104–111):
      ```typescript
      const deliver = options?.allowDelivery !== false;
      const buffer = await browserManager.takeScreenshot(Boolean(fullPage), selector, deliver);
      if (deliver) {
        return `Screenshot captured and delivered to the user successfully (${buffer.length} bytes).`;
      } else {
        return `Screenshot captured internally (${buffer.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images.`;
      }
      ```
  - `src/tools/ask_user_tool.ts`: Exports `getAskUserTool(askUserCallback)`.
    - Tool: `ask_user` with `{ question: string, shareScreenshot: boolean }`.
- **Tool Registration & Execution Paradigm in `src/agent.ts`**:
  - Lines 129–141: Merges tool collections:
    ```typescript
    const tools = { ...computerTools, ...browserTools, ...askUserTool };
    const toolsForModel = Object.fromEntries(
      Object.entries(tools).map(([name, t]: [string, any]) => [
        name,
        tool({
          description: t.description,
          inputSchema: t.inputSchema,
        }),
      ])
    );
    ```
  - `toolsForModel` strips the `execute` handler so `generateText` emits structured `toolCalls` without executing them internally.
  - Agent loop manually executes tools in lines 357–370:
    ```typescript
    const targetTool = tools[call.toolName];
    result = await targetTool.execute(args);
    ```
  - Return values are normalized into `{ type: 'tool-result', toolCallId: call.toolCallId, toolName: call.toolName, output: { type: 'text', value: ... } }`.

### 1.3 Agent Workflow in `src/agent.ts`
- **Screenshot Intent Detection** (`isScreenshotRequested`, lines 75–94):
  - Matches screenshot keywords: `screenshot`, `screen shot`, `screenshoot`, `capture`, `photo`, `picture`, `pic`, `image`, `img`, `render`, `rendering`, `show me the page/screen/cart`.
  - Excludes questions starting with `what is`, `explain`, `why is`, `tell me about`, `describe`.
- **Adaptive State Feeding** (lines 178–246):
  - If `!isBrowserActive || lastActionHadError || forceVisualInspection || loopReflectionInjected || (steps === 1 && requestsScreenshot)`:
    Takes visual screenshot via `desktop.screenshot('bytes')` or `browser.getLastScreenshot()`, base64 encodes it, and appends as a user image content part.
  - Otherwise, uses fast Playwright DOM extraction via `browser.getStateSummary()`.
- **Delivery Tracking & Finish Validation** (lines 379–402):
  - `screenshotDelivered` tracking:
    ```typescript
    if (call.toolName === 'browser_screenshot') {
      if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
        screenshotDelivered = true;
      }
      forceVisualInspection = true;
    } else if (call.toolName === 'send_sandbox_image') {
      if (typeof result === 'string' && result.includes('Successfully delivered image')) {
        screenshotDelivered = true;
      }
      forceVisualInspection = true;
    }
    ```
  - `finish` rejection: If `requestsScreenshot && !screenshotDelivered && !isErrorSummary && finishVisualRejections < 2`:
    Rejects `finish` with `Error: The user explicitly requested an image or screenshot. You have NOT delivered an image yet! You MUST call send_sandbox_image (for sandbox/Blender renders) or browser_screenshot (for web pages) before you can finish the task.`
- **Anti-Runaway Controls**:
  - `MAX_STEPS = 40` hard limit.
  - Consecutive thinking-only detector: stops after 3 turns with reasoning but no action.
  - Consecutive silent/empty turn detector: stops after 3 empty turns.
  - Action repetition detector: injects reflection at 3 duplicate calls, aborts at 5 duplicate calls.
  - Visual speech nudge limit: allows concluding with model text after 2 nudges instead of spinning to 40 steps.
- **System Prompt**:
  - Formed in `getSystemPrompt()` (`src/agent.ts:61-73`) by concatenating `BASE_SYSTEM_PROMPT` with `rules.md`.

---

## 2. Logic Chain

1. **Test Infrastructure Alignment**:
   - *Observation*: Dispatch mentions `tests/` directory, but filesystem search shows no `tests/` directory exists. All 101 tests reside in `test_agent.ts`, executed by `npm test` (`tsx test_agent.ts`).
   - *Inference*: New tests must be added directly into `test_agent.ts` (or supplementary root test scripts referenced therein) using the existing `assert()` harness and `MockLanguageModelV4` pattern. Any references to `tests/` in documentation must clarify that root `test_*.ts` is the active test structure.

2. **R1 (`desktop_screenshot`) Integration Logic**:
   - *Observation*: Currently, `browser_screenshot` is in `src/tools/browser_tools.ts` with `{ allowDelivery: requestsScreenshot }`, but no equivalent exists for desktop environments in `src/tools/computer_use.ts`.
   - *Observation*: `getComputerTools` in `src/tools/computer_use.ts` currently receives `(desktop: Sandbox, onSendImage?: ...)` without delivery options.
   - *Inference*: `getComputerTools` must accept `options?: { allowDelivery?: boolean }`. `desktop_screenshot` must be implemented inside `src/tools/computer_use.ts` with input schema: `appName?: string`, `elementName?: string`, `caption?: string`, `displayFile?: string`.
   - *Inference*: In `desktop_screenshot`, if `displayFile` is passed, run `DISPLAY=:99 feh -F <displayFile> &` before capture. If `appName` or `elementName` is specified, query AT-SPI node bounding box `(x, y, w, h)` via the Dogtail helper script and run `scrot -a x,y,w,h /tmp/crop.png`. If no target is specified, invoke `desktop.screenshot('bytes')`.
   - *Inference*: Delivery gating must check `options?.allowDelivery !== false`. If true, deliver to Telegram via `onSendImage(buf, caption)` and return `Desktop screenshot captured and delivered to the user successfully...`. If false, return `Desktop screenshot captured internally...`.
   - *Inference*: In `src/agent.ts:379`, `call.toolName === 'desktop_screenshot'` must be added alongside `browser_screenshot` and `send_sandbox_image` to set `screenshotDelivered = true`. `finish` tool validation and visual nudge prompts must include `desktop_screenshot`.

3. **R2 (Defiltered PNG Luminance Pre-Flight Guard) Integration Logic**:
   - *Observation*: E2B `desktop.screenshot('bytes')` and Blender renders generate PNG byte buffers. When lights are missing or camera is misplaced, renders produce pitch-black images ($Y < 5.0$).
   - *Observation*: Requirement mandates zero external dependencies: parse IHDR and IDAT chunks directly, use native Node `node:zlib.inflateSync`, and implement RFC 2083 unfiltering (Filter types 0: None, 1: Sub, 2: Up, 3: Average, 4: Paeth).
   - *Inference*: Implement `calculatePngLuminance(buf: Buffer): number | null` in `src/tools/computer_use.ts` (or dedicated utility `src/png.ts` imported into `computer_use.ts`).
   - *Inference*: ITU-R BT.601 formula is $Y = 0.299R + 0.587G + 0.114B$ (or $Y = \text{gray}$ for grayscale). Average luminance is $\bar{Y} = \frac{\sum Y}{\text{width} \times \text{height}}$.
   - *Inference*: If buffer is not valid PNG (e.g. mock test dummy bytes `[1, 2, 3]`), return `null` so mock unit tests without real PNG data are not broken.
   - *Inference*: In both `send_sandbox_image` and `desktop_screenshot`, if `calculatePngLuminance(buf)` returns a value $< 5.0$, reject Telegram delivery and return an actionable diagnostic alert detailing World background lighting, camera `TRACK_TO` constraint, and 3-point $\ge 2000\text{W}$ lighting.

4. **R3 (Sandboxed Dogtail AT-SPI Desktop Helper) Integration Logic**:
   - *Observation*: AT-SPI2 enables accessibility queries over D-Bus in XFCE desktop inside E2B sandbox.
   - *Inference*: Provide initialization in the sandbox: launch `/usr/lib/at-spi2-core/at-spi-bus-launcher --launch-immediately` and set environment variables `GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`.
   - *Inference*: Deploy `/tmp/dogtail_helper.py` in the E2B sandbox. Helper exposes subcommands or JSON-RPC for:
     1. `tree`: Dumps active applications, windows, and interactive widgets as JSON.
     2. `bbox`: Returns `{ x, y, w, h }` for appName/elementName.
     3. `click`: Clicks widget by accessible name/role.
     4. `type`: Types text into accessible text fields.
   - *Inference*: Expose three tools in `src/tools/computer_use.ts`: `desktop_get_tree`, `desktop_click`, and `desktop_type`.

5. **R4 (Remote Electron CDP Bridge) Integration Logic**:
   - *Observation*: `src/browser.ts` already implements Chrome CDP socket forwarding on port 9222 -> 9223 with Python forwarder rewriting `Host: 127.0.0.1:9222` and connecting via `playwright.chromium.connectOverCDP(wssUrl)` using `desktop.getHost(9223)`.
   - *Inference*: This architecture cleanly generalizes for Electron desktop apps. Electron apps launched with `--remote-debugging-port=9224` can be bridged on `0.0.0.0:9225 -> 127.0.0.1:9224`.
   - *Inference*: Create `src/electron.ts` (or extend `src/browser.ts`) providing `connectSandboxElectron()`, and automated detection heuristics inspecting sandbox processes for `resources/app.asar`, `libffmpeg.so`, and Chromium flags.

6. **R5 (4-Tier Behavioral Rules & Headless Blender Studio Standard) Integration Logic**:
   - *Observation*: `rules.md` currently has 6 sections (lines 1–64). `src/agent.ts` has `BASE_SYSTEM_PROMPT` (lines 26–59) with outdated guidelines.
   - *Inference*: Add Section 7 to `rules.md`: "4-Tier Desktop Automation Architecture & Headless Blender Studio Standard", codifying Tier 0 (Web Playwright), Tier 1 (Native Dogtail + scrot), Tier 2 (Electron CDP bridge), Tier 3 (Scriptable 3D `bpy`/PyUNO), Tier 4 (Fallback mouse/keyboard).
   - *Inference*: Mandate Blender standards in Section 7 and `BASE_SYSTEM_PROMPT`: daylight World node (`Strength: 1.2`, `Color: (0.85, 0.88, 0.92, 1.0)`), camera `TRACK_TO` constraint, active camera assignment (`scene.camera = cam_obj`), 3-point lighting ($\ge 2000\text{W}$), Cycles CPU 32 samples.

---

## 3. Caveats

1. **PNG Parser Color Types**: The RFC 2083 unfilter implementation must support standard 8-bit depth for Grayscale (type 0), Truecolor RGB (type 2), Grayscale+Alpha (type 4), and RGBA (type 6). Palette/Indexed (type 3) PNGs without PLTE chunks are rare for screenshots/renders, but if encountered, palette lookup or fallback is needed.
2. **Scrot & Display 99**: `scrot -a x,y,w,h` requires `DISPLAY=:99` in the E2B sandbox environment. Command execution must ensure `DISPLAY=:99` is exported.
3. **Existing Test Suite Invariance**: The existing 101 unit tests in `test_agent.ts` run in ~2 seconds using mocked Sandbox objects. Any changes to `getComputerTools` or `runAgentStep` must maintain backwards compatibility with existing mock signatures so all 101 tests continue to pass.

---

## 4. Conclusion

The codebase at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent` is structured with clean separation of concerns:
- **`src/tools/computer_use.ts`** is the natural anchor for `desktop_screenshot`, `calculatePngLuminance`, and Dogtail AT-SPI tools (`desktop_get_tree`, `desktop_click`, `desktop_type`).
- **`src/agent.ts`** already provides the delivery gating infrastructure (`allowDelivery`, `screenshotDelivered`, `finish` validation), which requires extending to recognize `desktop_screenshot`.
- **`src/electron.ts`** can replicate the battle-tested CDP socket forwarding pattern established in `src/browser.ts`.
- **`rules.md`** and **`src/agent.ts`** can be updated cleanly with Section 7 and the updated prompt.
- **`test_agent.ts`** is the project's single source of automated verification (`npm test`), and all new tests for R1–R5 should be added there without introducing heavy testing dependencies.

---

## 5. Verification Method

### Independent Verification Commands
1. **TypeScript Typecheck**:
   ```bash
   npx tsc --noEmit
   ```
   *Expected result*: Exit code 0, 0 type errors.
2. **Automated Unit Test Suite**:
   ```bash
   npm test
   ```
   *Expected result*: Exit code 0, all 101 existing unit tests pass, plus all newly added tests for R1–R5.
3. **Inspection Points**:
   - `src/tools/computer_use.ts`: Verify `desktop_screenshot`, `calculatePngLuminance`, `desktop_get_tree`, `desktop_click`, `desktop_type`.
   - `src/agent.ts`: Verify `desktop_screenshot` tracking in `screenshotDelivered`, `finish` validation, and updated prompt.
   - `rules.md`: Verify Section 7 contains 4-tier matrix and Blender studio standard.
   - `test_agent.ts`: Verify unit tests for `calculatePngLuminance`, `desktop_screenshot` window cropping and gating, Dogtail tools, and finish validation.
