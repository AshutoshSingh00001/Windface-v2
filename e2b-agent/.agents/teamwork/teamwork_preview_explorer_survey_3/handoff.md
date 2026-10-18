# Handoff Report: Technical Specification for R3, R4, and R5

- **Author**: Survey Explorer 3 (`teamwork_preview_explorer`)
- **Working Directory**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_3`
- **Target Artifact**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_3/handoff.md`
- **Reference**: `ORIGINAL_REQUEST.md` (2026-10-13T06:09:29Z)

---

## 1. Observation

### 1.1 Existing Test Suite Status & Test Directory
- Execution of `npm test` runs `tsx test_agent.ts`.
- Result of `npm test`:
  ```
  ========================================
  Results: 101 passed, 0 failed
  ========================================
  ```
- Execution of `npx tsc --noEmit` exits with status `0` and zero diagnostics.
- Secondary test suites pass cleanly:
  - `test_screenshot_guard.ts`: 4 test sections passing (compactHistoryForAgent, isScreenshotRequested, Screenshot Guard Logic, Finish on Non-Screenshot Task).
  - `test_rules_scope.ts`: Validates dynamic loading of `rules.md` and anti-overaction constraints.
  - `test_smarter_agent.ts`: Validates `rules.md` sections ('Speed & Action Chaining', 'Consciousness of Failure & Roadblocks', 'Recoverable Roadblocks (Call `ask_user`)', 'Unrecoverable Roadblocks', 'Stuck & Loop Prevention').
  - `test_tools.ts`: Tool execution validation passing.
- Directory Structure: There is **no separate `tests/` subdirectory**. All unit tests reside as top-level files (`test_agent.ts`, `test_screenshot_guard.ts`, `test_rules_scope.ts`, etc.) within the project root.

### 1.2 Current Browser / CDP Bridge Implementation (`src/browser.ts`)
- In `src/browser.ts`, Chrome automation is conducted via remote CDP using a Python forwarder deployed to the E2B sandbox at `/tmp/e2b_cdp_bridge.py` (lines 110–159).
- Chrome listens locally on `127.0.0.1:9222`.
- The bridge listens on `0.0.0.0:9223` and rewrites the incoming HTTP `Host` header to `Host: 127.0.0.1:9222` using regex:
  ```python
  data = re.sub(rb'(?i)host:\s*[^\r\n]+', b'Host: 127.0.0.1:9222', data)
  ```
- External connection is obtained via `desktop.getHost(9223)` (line 161), fetching `/json/version` over HTTPS, and establishing a WebSocket connection via `chromium.connectOverCDP(wsDebuggerUrl)` (line 185).

### 1.3 Virtual Desktop Tools (`src/tools/computer_use.ts`)
- `src/tools/computer_use.ts` currently exports `mouse_move`, `left_click`, `type_text`, `press_key`, `run_bash`, `send_sandbox_image`, and `finish`.
- There are currently **no Dogtail AT-SPI2 tools** (`desktop_get_tree`, `desktop_click`, `desktop_type`) and **no window-cropping desktop screenshot tool**.
- The `finish` tool currently only accepts `{ summary: string }` and returns it.

### 1.4 Agent Loop & Finish Validation (`src/agent.ts`)
- `isScreenshotRequested(task)` (lines 75–94) identifies visual tasks using regex matching keywords (`screenshot`, `render`, `rendering`, `show me`, `photo`, `image`, etc.) while excluding informational queries.
- Visual finish validation gating is implemented at lines 391–402:
  ```typescript
  if (call.toolName === 'finish') {
    const isErrorSummary = /fail|error|unable|cannot|could not|crashed|aborted/i.test(String(args.summary || ''));
    if (requestsScreenshot && !screenshotDelivered && !isErrorSummary && finishVisualRejections < 2) {
      finishVisualRejections++;
      console.warn(`[Agent] finish called, but user explicitly requested an image/screenshot which has not been captured yet! (rejection ${finishVisualRejections}/2)`);
      isFinish = false;
      result = 'Error: The user explicitly requested an image or screenshot. You have NOT delivered an image yet! You MUST call send_sandbox_image (for sandbox/Blender renders) or browser_screenshot (for web pages) before you can finish the task.';
    } else {
      isFinish = true;
      finishSummary = args.summary || (typeof result === 'string' ? result : JSON.stringify(result));
    }
  }
  ```
- `screenshotDelivered` is set to `true` when `browser_screenshot` (line 381) or `send_sandbox_image` (line 386) successfully executes.

### 1.5 System Prompt and Behavioral Rules (`rules.md` & `src/agent.ts`)
- `rules.md` contains sections 1 to 6 (lines 1–64). Section 7 does **not yet exist**.
- `BASE_SYSTEM_PROMPT` in `src/agent.ts` (lines 26–59) lists 4 tool categories (Image Sharing, Playwright Browser, Ask User, Virtual Desktop) and Blender guidelines. It does not codify the unified 4-tier automation hierarchy or the headless Blender studio lighting and camera setup standard.

---

## 2. Logic Chain

### 2.1 R3: Sandboxed Dogtail AT-SPI2 Architecture & Tool Implementation

#### 2.1.1 XFCE Accessibility Initialization
1. In the E2B desktop environment (`DISPLAY=:99`), desktop applications running under GTK+ and Qt do not publish their accessibility tree to AT-SPI2 unless the D-Bus accessibility bus launcher is running and accessibility environment variables are set.
2. In Ubuntu/Debian XFCE, the launcher is located at `/usr/lib/at-spi2-core/at-spi-bus-launcher` or `/usr/libexec/at-spi-bus-launcher`.
3. Initialization command:
   ```bash
   DISPLAY=:99 /usr/lib/at-spi2-core/at-spi-bus-launcher --launch-immediately &
   ```
4. Mandatory environment variables:
   ```bash
   export GTK_MODULES=gail:atk-bridge
   export NO_AT_BRIDGE=0
   export QT_ACCESSIBILITY=1
   export DISPLAY=:99
   ```
   To ensure persistence across child processes and future bash commands, write these exports to `/etc/environment` and append them to `/home/user/.bashrc`.
5. Configuration toggles:
   ```bash
   gsettings set org.gnome.desktop.interface toolkit-accessibility true 2>/dev/null || true
   xfconf-query -c xfce4-session -p /general/SaveOnExit -s false 2>/dev/null || true
   ```
6. Package availability: Ensure `python3-dogtail` or `dogtail` is present:
   ```bash
   python3 -c "import dogtail" 2>/dev/null || pip3 install --quiet dogtail || sudo apt-get install -y python3-dogtail
   ```

#### 2.1.2 Dogtail Helper Script: `/tmp/dogtail_helper.py`
The helper script deployed in the sandbox provides four key subcommands (`tree`, `click`, `type`, `get_box`):
1. **`tree`**:
   - Enumerates active applications via `dogtail.tree.root.applications()`.
   - Recursively traverses accessible UI elements up to `maxDepth` (default 4).
   - Formats a compact textual tree suitable for model consumption (application, window, widget role, accessible name, bounding box `[x, y, w, h]`, and states).
   - Supports `--format json` for structured consumption.
2. **`click`**:
   - Parameters: `--app <appName>`, `--name <name>`, `--role <role>`, `--index <n>`.
   - Locates node matching name/role in the specified application (or desktop root).
   - Triggers native AT-SPI action (`node.click()` or `node.doAction('click')`). If native action is unavailable, computes bounding box center `(x + w//2, y + h//2)` and executes kinematic click via `dogtail.rawinput.click(cx, cy)`.
   - Returns JSON: `{"success": true, "name": node.name, "role": node.roleName, "position": [cx, cy]}`.
3. **`type`**:
   - Parameters: `--app <appName>`, `--name <name>`, `--role <role>`, `--text <text>`, `--enter`, `--clear`.
   - Focuses target node (`node.grabFocus()` or center click).
   - Clears existing text if `--clear` is passed.
   - Types text via `node.typeText(text)` (or raw input keystroke injection).
   - Presses `Return` if `--enter` is specified.
   - Returns JSON: `{"success": true, "typed": text, "name": node.name}`.
4. **`get_box`** (for R1 `desktop_screenshot` window/element cropping):
   - Parameters: `--app <appName>`, `--element <elementName>`.
   - Locates window or element and outputs exact bounding box:
     `{"x": x, "y": y, "width": w, "height": h}`.
   - Enables fast `scrot -a x,y,w,h` execution in $< 15\text{ms}$.

#### 2.1.3 Tool Expositions in `src/tools/computer_use.ts`
Implement and export:
- `desktop_get_tree`:
  - Input schema: `appName?: string`, `maxDepth?: number`.
  - Calls `/tmp/dogtail_helper.py tree` and returns active applications and interactive controls.
- `desktop_click`:
  - Input schema: `name: string`, `appName?: string`, `role?: string`.
  - Calls `/tmp/dogtail_helper.py click --name ... --app ... --role ...`.
- `desktop_type`:
  - Input schema: `text: string`, `appName?: string`, `name?: string`, `role?: string`, `pressEnter?: boolean`, `clearFirst?: boolean`.
  - Calls `/tmp/dogtail_helper.py type --text ...`.

---

### 2.2 R4: Remote Electron CDP Bridge & Detection Heuristics

#### 2.2.1 Remote Electron CDP Bridge Architecture
1. Electron applications are Chromium-based desktop wrappers. When launched with `--remote-debugging-port=9224`, Electron initializes an internal DevTools HTTP and WebSocket listener on `127.0.0.1:9224`.
2. Because E2B sandboxes restrict external network connections to designated mapped ports, and because Chromium rejects CDP requests with external `Host` headers, a socket forwarder with Host header rewriting is required.
3. Dedicated port allocation:
   - Chrome Browser CDP: Port `9222` bridged to `0.0.0.0:9223`.
   - Electron Desktop CDP: Port `9224` bridged to `0.0.0.0:9225`.
   This ensures zero port collisions between browser tasks and desktop Electron tasks.

#### 2.2.2 Port Bridging Python Script: `/tmp/e2b_electron_bridge.py`
```python
import socket, threading, re

def forward_client(src, dst):
    first = True
    while True:
        try:
            data = src.recv(65536)
            if not data: break
            if first:
                first = False
                # Rewrite incoming external Host header to 127.0.0.1:9224
                data = re.sub(rb'(?i)host:\s*[^\r\n]+', b'Host: 127.0.0.1:9224', data)
            dst.sendall(data)
        except: break
    src.close(); dst.close()

def forward_target(src, dst):
    while True:
        try:
            data = src.recv(65536)
            if not data: break
            dst.sendall(data)
        except: break
    src.close(); dst.close()

def server():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(('0.0.0.0', 9225))
    s.listen(20)
    while True:
        client, _ = s.accept()
        target = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        target.connect(('127.0.0.1', 9224))
        threading.Thread(target=forward_client, args=(client, target), daemon=True).start()
        threading.Thread(target=forward_target, args=(target, client), daemon=True).start()

server()
```

#### 2.2.3 Connection via Playwright CDP
1. Query external host via E2B SDK: `const host = desktop.getHost(9225);`.
2. Fetch `https://${host}/json/version`.
3. Extract `versionData.webSocketDebuggerUrl`.
4. Rewrite WebSocket URL:
   ```typescript
   const wsDebuggerUrl = versionData.webSocketDebuggerUrl
     .replace('127.0.0.1:9224', host)
     .replace('ws://', 'wss://');
   ```
5. Connect:
   ```typescript
   const electronBrowser = await playwright.chromium.connectOverCDP(wsDebuggerUrl);
   ```

#### 2.2.4 Automated Detection Heuristics (`src/electron.ts`)
Provide utility functions for detecting and inspecting Electron applications:
1. **Asar Archive Inspection**: Check if `<appPath>/resources/app.asar` or `<appDir>/../resources/app.asar` exists.
2. **Chromium Multimedia Library Inspection**: Check if `<appDir>/libffmpeg.so` exists in the application directory.
3. **Binary String Inspection**: Check binary symbols for `ELECTRON_RUN_AS_NODE` or `electron.asar`.
4. **Process Inspection**: Inspect `ps -eo pid,cmd` for Chromium flags (`--type=renderer`, `--type=gpu-process`) attached to processes other than `google-chrome`.
5. Encapsulate detection into:
   ```typescript
   export async function isElectronApp(appPath: string, desktop: Sandbox): Promise<boolean>;
   export async function detectElectronProcesses(desktop: Sandbox): Promise<Array<{ pid: number; name: string; port?: number }>>;
   export async function ensureElectronCdpBridge(desktop: Sandbox): Promise<void>;
   export async function connectElectronCdp(desktop: Sandbox): Promise<Browser>;
   ```

---

### 2.3 R5: 4-Tier Behavioral Rules, Headless Blender Standards & Finish Gating

#### 2.3.1 4-Tier Automation Matrix in `rules.md` (Section 7)
Section 7 of `rules.md` must codify the multi-tier desktop hierarchy:
- **Tier 0: Web (Playwright CDP)**:
  - Tools: `browser_navigate`, `browser_click`, `browser_type`, `browser_scroll`, `browser_get_content`, `browser_screenshot`.
  - Target: Web applications and local HTTP servers (`http://localhost:<port>`, `file:///...`).
  - Guarantee: First priority for web. Fast, zero coordinate drift, deterministic DOM interaction.
- **Tier 1: Native Desktop Apps (Dogtail AT-SPI + `scrot -a`)**:
  - Tools: `desktop_get_tree`, `desktop_click`, `desktop_type`, `desktop_screenshot`.
  - Target: Linux GTK/Qt applications (Calculator, Gedit, Thunar, System Settings).
  - Guarantee: Semantic tree traversal over D-Bus; precise widget activation without OCR or mouse guessing.
- **Tier 2: Electron Desktop Apps (Playwright CDP via Remote Bridge)**:
  - Tools: Remote CDP bridge (`0.0.0.0:9225` -> `127.0.0.1:9224`).
  - Target: Electron desktop applications (VS Code, Slack, Discord, Obsidian, Postman).
  - Guarantee: Full web-grade Playwright DOM control over desktop Chromium renderers.
- **Tier 3: Scriptable 3D / Creative Apps (Native Python & CLI)**:
  - Tools: `run_bash` executing native headless Python/CLI scripts (`bpy` for Blender, PyUNO for LibreOffice, Python-fu for GIMP, Inkscape CLI, Pandoc, Graphviz/ImageMagick).
  - Target: 3D procedural modeling, vector conversion, automated document pipelines.
  - Guarantee: Direct headless rendering bypassing GUI layers.
- **Tier 4: Fallback / Raw Canvas (Coordinate Simulation)**:
  - Tools: `mouse_move`, `left_click`, `type_text`, `press_key`.
  - Target: Custom OpenGL/Vulkan viewports or non-accessible legacy canvas apps.
  - Guarantee: Used ONLY when Tiers 0–3 cannot be applied.

#### 2.3.2 Headless Blender Studio Standards
Codify the exact rendering specifications in `rules.md` and `src/agent.ts`:
1. **World Lighting**:
   Soft daylight World background node:
   ```python
   world = bpy.context.scene.world
   world.use_nodes = True
   bg_node = world.node_tree.nodes.get('Background')
   if bg_node:
       bg_node.inputs['Strength'].default_value = 1.2
       bg_node.inputs['Color'].default_value = (0.85, 0.88, 0.92, 1.0)
   ```
2. **Camera TRACK_TO Constraint & Active Assignment**:
   ```python
   cam_data = bpy.data.cameras.new(name='Camera')
   cam_obj = bpy.data.objects.new('Camera', cam_data)
   bpy.context.scene.collection.objects.link(cam_obj)
   bpy.context.scene.camera = cam_obj  # Active camera assignment
   
   track = cam_obj.constraints.new(type='TRACK_TO')
   track.target = target_obj  # Center of model
   track.track_axis = 'TRACK_NEGATIVE_Z'
   track.up_axis = 'UP_Y'
   ```
3. **3-Point Studio Lighting ($\ge 2000\text{W}$)**:
   - Key Light: Area or Point light, energy $\ge 2000\text{W}$ (2500W–3000W), 45° off-axis, elevated.
   - Fill Light: Area light, energy $\ge 1000\text{W}$ (1200W–1500W), opposite key light.
   - Rim / Back Light: Sun or Spot light, energy $\ge 1500\text{W}$, positioned behind the model for silhouette definition.
4. **Cycles CPU Rendering Settings**:
   - `scene.render.engine = 'CYCLES'`
   - `scene.cycles.device = 'CPU'`
   - `scene.cycles.samples = 32`
   - `scene.render.resolution_x = 1280`
   - `scene.render.resolution_y = 960`
   - Output path: `/home/user/<filename>.png`
   - Headless execution via `blender -b -P <script.py>` and delivery via `send_sandbox_image`.

#### 2.3.3 Finish Tool Validation Gating
1. Gating condition:
   In `src/agent.ts`, when `call.toolName === 'finish'`:
   - If `requestsScreenshot` is true:
     - Check if visual delivery occurred (`screenshotDelivered === true`).
     - Visual delivery is confirmed if `browser_screenshot`, `send_sandbox_image`, or `desktop_screenshot` succeeded and delivered an image to Telegram.
     - Note: If `calculatePngLuminance` rejects delivery due to pitch-black render ($\bar{Y} < 5.0$), delivery callback is NOT called, so `screenshotDelivered` remains `false`.
     - If `!screenshotDelivered` and `!isErrorSummary` and `finishVisualRejections < 2`:
       Reject finish with informative prompt instructing the model to capture/deliver the image using `desktop_screenshot`, `send_sandbox_image`, or `browser_screenshot`.
     - If `args.summary` indicates an unrecoverable failure (`/fail|error|unable|cannot|could not|crashed|aborted/i`), accept finish immediately without demanding image delivery.

---

## 3. Caveats
1. **Base Sandbox OS Packages**: E2B desktop images may or may not include `python3-dogtail` pre-installed. The initialization logic must include idempotent fallbacks (`pip3 install dogtail` or `apt-get install -y python3-dogtail`) and handle failures gracefully.
2. **Electron Headless vs Headed**: Electron applications running in the E2B sandbox require `DISPLAY=:99`. When launching Electron apps, prepend `DISPLAY=:99` and pass `--no-sandbox` if running as root/default user.
3. **AT-SPI Initialization Latency**: Starting `at-spi-bus-launcher` requires ~500ms to register on the session D-Bus. Applications started before accessibility initialization may need to be restarted or may require GTK accessibility modules injected into their environment.
4. **Existing Test Scope**: The 101 tests in `test_agent.ts` cover message normalization, reasoning block preservation, command runner safety, Telegram guards, thinking-only loop guards, and basic finish gating. All new unit tests must be added in a non-breaking manner to ensure all 101 tests continue to pass.

---

## 4. Conclusion
1. **R3 (Dogtail AT-SPI2 Integration)** is clean and direct: Deploying `/tmp/dogtail_helper.py` over D-Bus with XFCE a11y environment variables (`GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`), and exposing `desktop_get_tree`, `desktop_click`, and `desktop_type` in `src/tools/computer_use.ts`, gives the agent full accessibility awareness. It also enables $< 15\text{ms}$ window cropping for `desktop_screenshot` via `get_box`.
2. **R4 (Remote Electron CDP Bridge)** establishes parity for Electron desktop apps without port collisions: Dedicated bridge `0.0.0.0:9225` -> `127.0.0.1:9224` with Host header rewriting mirrors the existing Chrome forwarder pattern, enabling Playwright to connect via `desktop.getHost(9225)`. Detection heuristics (`app.asar`, `libffmpeg.so`, Chromium process flags) provide automated app identification.
3. **R5 (4-Tier Behavioral Rules, Blender Standards & Finish Gating)** provides an airtight quality guard: Codifying Tiers 0–4 in `rules.md` Section 7 and `src/agent.ts`, establishing the Blender daylight World + 3-point $\ge 2000\text{W}$ lighting + camera constraint standard, and gating the `finish` tool on visual proof ensures the agent never concludes prematurely on visual tasks.

---

## 5. Verification Method

### 5.1 Automated Typecheck & Existing Test Suite
Run:
```bash
npx tsc --noEmit
npm test
```
**Acceptance Criterion**: TypeScript exits with 0 errors; all 101 existing unit tests continue to pass with 0 regressions.

### 5.2 Unit Tests for R3 (Dogtail Tools)
Add tests in `test_agent.ts`:
1. `desktop_get_tree` parses sample widget hierarchy output from `/tmp/dogtail_helper.py tree` and formats active windows and buttons.
2. `desktop_click` invokes `/tmp/dogtail_helper.py click --name "ButtonName" --role "push button"`.
3. `desktop_type` invokes `/tmp/dogtail_helper.py type --text "sample text"`.

### 5.3 Unit Tests for R4 (Electron Bridge & Detection)
Add tests in `test_agent.ts`:
1. `isElectronApp` detects directory containing `resources/app.asar` and `libffmpeg.so`.
2. `detectElectronProcesses` identifies processes running with Chromium flags.
3. Electron forwarder script verification: validates regex Host header rewriting to `127.0.0.1:9224`.

### 5.4 Unit Tests for R5 (Rules, System Prompt, Finish Gating)
Add tests in `test_agent.ts`:
1. `rules.md` Section 7 dynamic loading test: verify `getSystemPrompt()` contains Section 7 and the 4-tier automation matrix.
2. Headless Blender standard verification: verify prompt contains World daylight `Strength: 1.2`, camera `TRACK_TO` constraint, and 3-point lighting $\ge 2000\text{W}$.
3. Finish tool visual gating test:
   - Task `Render a 3D house in Blender`: premature `finish` rejected when `screenshotDelivered = false`.
   - After visual proof delivered via `desktop_screenshot` (or `send_sandbox_image`), `finish` succeeds.
   - If summary indicates unrecoverable failure (`Failed to install blender`), `finish` succeeds immediately without image.

### 5.5 Invalidation Conditions
- If any existing unit test in `test_agent.ts` fails, verification is invalidated.
- If `rules.md` modifications remove or alter sections required by `test_rules_scope.ts` or `test_smarter_agent.ts`, verification is invalidated.
- If Electron CDP bridge collides with Chrome CDP bridge on ports 9222/9223, verification is invalidated.
