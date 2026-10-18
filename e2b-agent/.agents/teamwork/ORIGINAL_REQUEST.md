# Original User Request

## 2026-10-13T03:51:31Z

This is a single self-contained fix; keep it small and focused.

Execute a comprehensive resilience and stability overhaul of the autonomous E2B desktop agent located at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent`, eliminating command timeouts, infinite empty-nudge loops, and Telegram API crashes.

Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent`
Integrity mode: development

## Requirements

### R1. Infinite Task Execution & Sandbox Keepalive
- Remove the 5-minute inactivity auto-pause in `src/telegram_bot.ts`.
- Ensure the E2B desktop sandbox runs continuously until tasks reach completion or are interrupted manually by the user with `/stop`.
- Implement a periodic background heartbeat lease renewal (`desktop.setTimeout(...)`) every 10 minutes to prevent E2B server-side session expiration during extended workloads.
- Retain `/stop` for manual pause, `/reset` for full teardown, and establish an idle safety cutoff (2 hours) to avoid forgotten sessions running indefinitely.

### R2. Command Execution Timeout Removal & Buffer Safety
- In `src/tools/computer_use.ts`, update `run_bash` to disable the default 60-second command timeout (`timeoutMs: 0` or generous timeout) so heavy package installations (`sudo apt-get install -y blender`) and complex 3D renders never terminate prematurely.
- Cap command stdout and stderr return buffers to the most recent 4,000 characters to prevent context window blowout.

### R3. Thinking Block Preservation & Anti-Runaway Message Normalization
- In `src/agent.ts`, detect reasoning content in `response.reasoningText` when `response.text` is empty, preserving the assistant turn in message history rather than rebuking the model.
- In `src/messages.ts`, preserve `type: 'reasoning'` in message filtering, and automatically coalesce consecutive `user` turns and consecutive `assistant` turns into strictly alternating turns.
- Implement a safety ceiling (`maxSteps = 40`) and a consecutive silent turn detector (stopping after 3 empty attempts) to guarantee runaway loops can never occur.
- Update `finish` tool validation so that tasks delivering images via `send_sandbox_image` (e.g. Blender renders) are accepted without demanding `browser_screenshot`.

### R4. Telegram Communication Truncation & Error Guarding
- Wrap all Telegram messaging in `src/telegram_bot.ts` with guarded helper functions (`safeSendMessage`, `safeSendPhoto`) that enforce Telegram's character limits (truncating text to 3,950 characters and photo captions to 1,000 characters) and handle rejected promises.
- Truncate long command previews in action logs so multi-line scripts never trigger `ETELEGRAM: 400 Bad Request`.

## Acceptance Criteria

### Automated Verification
- [ ] TypeScript typecheck passes with 0 errors (`npx tsc --noEmit`).
- [ ] Unit tests for message normalization verify `reasoning` blocks are preserved and consecutive `user` turns are merged.
- [ ] Command runner test verifies `run_bash` executes commands exceeding 60 seconds without timing out.
- [ ] Telegram messaging safety test verifies strings exceeding 4,096 characters are truncated and delivered without 400 Bad Request errors.
- [ ] Empty response guard test verifies that models generating thinking-only blocks do not enter consecutive user nudge loops.

### Operational Verification
- [ ] The Telegram bot daemon starts cleanly (`npm run start:bot`).
- [ ] Running a heavy Blender installation and 3D modeling task completes without 5-minute pauses, without command timeouts, and without runaway loop iterations.
- [ ] The resulting rendered image is delivered to Telegram with a success status.


## 2026-10-13T06:09:29Z

Implement a unified multi-tier desktop automation architecture for the autonomous E2B agent, establishing full parity between browser and desktop environments, integrating Dogtail (AT-SPI2) for native desktop apps, Playwright over remote CDP for Electron apps, app-native scripting for Blender/3D, and a first-class desktop screenshot system backed by a defiltered luminance quality guard.

Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent`
Integrity mode: development

## Requirements

### R1. First-Class `desktop_screenshot` Tool with Window/Element Cropping
- In `src/tools/computer_use.ts`, implement `desktop_screenshot` with input schema: `appName?: string`, `elementName?: string`, `caption?: string`, `displayFile?: string`.
- Full desktop captures invoke `desktop.screenshot('bytes')` (using `scrot --pointer` in E2B).
- Targeted application/window captures query the AT-SPI node bounding box `(x, y, w, h)` via the sandboxed Dogtail helper and execute `scrot -a x,y,w,h` in $< 15\text{ms}$.
- If `displayFile` is passed, open the image fullscreen on `DISPLAY=:99` using `feh -F` before capturing.
- Enforce delivery gating via `allowDelivery: requestsScreenshot`: deliver photo to Telegram callback (`safeSendPhoto`) only when requested, updating `screenshotDelivered = true` in `src/agent.ts`.

### R2. Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard
- In `src/tools/computer_use.ts`, implement `calculatePngLuminance(buf: Buffer): number | null` parsing IHDR/IDAT chunks, decompressing scanlines via native `zlib.inflateSync`, and unfiltering rows (Sub, Up, Average, Paeth) according to RFC 2083 before calculating ITU-R BT.601 luminance ($Y = 0.299R + 0.587G + 0.114B$).
- In `send_sandbox_image` and `desktop_screenshot`, if average luminance is $< 5.0 / 255$ (< 2%), reject Telegram delivery and return an actionable diagnostic alert specifying missing World environment lighting, camera orientation, and lighting wattage fixes so the agent self-corrects and re-renders.

### R3. Sandboxed Dogtail (AT-SPI) Desktop Helper & XFCE a11y Initialization
- Deploy `/tmp/dogtail_helper.py` in the E2B sandbox to interface with AT-SPI2 over D-Bus.
- Ensure XFCE accessibility is initialized: `/usr/lib/at-spi2-core/at-spi-bus-launcher --launch-immediately` and environment variables (`GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`).
- Expose Dogtail tools in `src/tools/computer_use.ts`:
  - `desktop_get_tree`: dumps active applications, windows, and interactive widgets.
  - `desktop_click`: clicks widgets by accessible name/role.
  - `desktop_type`: types text into accessible text fields.

### R4. Remote Electron CDP Bridge for Electron Desktop Apps
- In `src/browser.ts` / `src/electron.ts`, implement remote CDP connection for Electron apps launched in the sandbox with `--remote-debugging-port=9224`.
- Bridge `0.0.0.0:9225` -> `127.0.0.1:9224` with Host header rewriting and connect via `playwright.chromium.connectOverCDP(wssUrl)` using `desktop.getHost(9225)`.
- Provide automated detection heuristics (inspecting `resources/app.asar`, `libffmpeg.so`, Chromium process command-line flags).

### R5. 4-Tier Behavioral Rules & Headless Blender Studio Standard
- Update Section 7 of `rules.md` and `src/agent.ts` system prompt codifying the 4-tier automation matrix:
  - Tier 0: Web (Playwright CDP)
  - Tier 1: Native Desktop Apps (Dogtail AT-SPI + `scrot -a`)
  - Tier 2: Electron Desktop Apps (Playwright CDP via Remote Bridge)
  - Tier 3: Scriptable 3D / Creative Apps (Native Python & CLI: `bpy`, PyUNO)
  - Tier 4: Fallback / Raw Canvas (OS mouse/keyboard coordinate simulation)
- Mandate Blender headless studio standards: soft daylight World background node (`Strength: 1.2`, `Color: (0.85, 0.88, 0.92, 1.0)`), camera `TRACK_TO` constraint, active camera assignment (`scene.camera = cam_obj`), 3-point studio lighting ($\ge 2000\text{W}$), and Cycles CPU rendering (32 samples).

## Acceptance Criteria

### Automated Verification
- [ ] TypeScript typecheck passes with 0 errors (`npx tsc --noEmit`).
- [ ] Unit tests for `calculatePngLuminance` verify pitch-black filtered PNGs are detected ($\bar{Y} < 5.0$) and lit PNGs pass ($\bar{Y} \ge 5.0$).
- [ ] `desktop_screenshot` tests verify full desktop capture, window cropping, and delivery gating (`allowDelivery: true` delivers, `allowDelivery: false` captures internally).
- [ ] Dogtail helper tests verify semantic widget tree extraction, clicking, and typing.
- [ ] Finish validation tests verify `finish` rejects completion on visual tasks until visual proof is delivered.
- [ ] All 101 existing unit tests continue to pass with 0 regressions (`npm test`).

### Operational Verification
- [ ] Bot daemon starts cleanly (`npm run start:bot`).
- [ ] A Blender 3D rendering task delivers an illuminated, properly framed image with studio lighting to Telegram.
- [ ] A pitch-black render triggers the diagnostic alert and prevents black image delivery.
