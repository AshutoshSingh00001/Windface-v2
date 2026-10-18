# Project: Unified Multi-Tier Desktop Automation Architecture (E2B Agent)

## Architecture
Unified 5-tier automation architecture providing full parity between browser and desktop environments:
- **Tier 0**: Web (Playwright CDP over port 9222 -> 9223 bridge)
- **Tier 1**: Native Desktop Apps (Dogtail AT-SPI2 over D-Bus + scrot bounding box crop `< 15ms`)
- **Tier 2**: Electron Desktop Apps (Playwright CDP over port 9224 -> 9225 bridge + automated heuristics)
- **Tier 3**: Scriptable 3D / Creative Apps (Native Python & CLI: `bpy`, PyUNO, Cycles CPU 32 samples, studio lighting)
- **Tier 4**: Fallback / Raw Canvas (OS mouse/keyboard coordinate simulation)

Quality & Safety Infrastructure:
- Zero-dependency RFC 2083 PNG luminance pre-flight guard (`calculatePngLuminance`) rejecting underexposed/black images ($\bar{Y} < 5.0 / 255$) with actionable diagnostic alerts.
- First-class `desktop_screenshot` tool with targeted AT-SPI window/element cropping (`scrot -a`), `feh -F` fullscreen display, and Telegram delivery gating (`allowDelivery: requestsScreenshot`).
- Visual finish validation gating in `src/agent.ts` ensuring visual tasks deliver image proof before task conclusion.

## Code Layout
- `src/tools/computer_use.ts`: `desktop_screenshot`, `calculatePngLuminance`, `desktop_get_tree`, `desktop_click`, `desktop_type`, `send_sandbox_image`, `finish`
- `src/electron.ts`: Remote Electron CDP bridge (`0.0.0.0:9225` -> `127.0.0.1:9224`), detection heuristics (`isElectronApp`, `detectElectronProcesses`)
- `src/agent.ts`: Delivery tracking (`screenshotDelivered`), `finish` validation gating, system prompt with 4-tier matrix and Blender studio standard
- `rules.md`: Section 7 codifying 4-tier automation matrix and headless Blender studio standards
- `test_agent.ts`: Regression suite and automated unit tests for all requirements

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | R1.1 Full desktop screenshot | Full desktop capture via `desktop.screenshot('bytes')` (`scrot --pointer`) | M2 | R1 |
| 2 | R1.2 Targeted window/element crop | Query AT-SPI node bounding box `(x, y, w, h)` via Dogtail and run `scrot -a x,y,w,h` in `< 15ms` | M2 | R1 |
| 3 | R1.3 `displayFile` fullscreen projection | Open image fullscreen on `DISPLAY=:99` via `feh -F` before capturing | M2 | R1 |
| 4 | R1.4 Screenshot delivery gating | Deliver to Telegram (`onSendImage`) only when `allowDelivery: requestsScreenshot` is true; update `screenshotDelivered = true` in `agent.ts` | M2 | R1 |
| 5 | R2.1 Zero-dependency RFC 2083 parser | Parse PNG signature, IHDR, IDAT chunks, decompress scanlines via native `zlib.inflateSync` | M1 | R2 |
| 6 | R2.2 Scanline unfiltering | Reconstruct scanlines using RFC 2083 filters: None (0), Sub (1), Up (2), Average (3), Paeth (4) | M1 | R2 |
| 7 | R2.3 ITU-R BT.601 luminance calculation | Compute $Y = 0.299R + 0.587G + 0.114B$ (or grayscale) averaged across all pixels | M1 | R2 |
| 8 | R2.4 Luminance rejection guard & alert | If $\bar{Y} < 5.0 / 255$ (< 2%), reject Telegram delivery and return actionable diagnostic alert (World light, camera TRACK_TO, 3-point wattage >=2000W) | M1 | R2 |
| 9 | R3.1 XFCE a11y initialization | Launch `at-spi-bus-launcher --launch-immediately`, set env vars `GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`, `DISPLAY=:99` | M3 | R3 |
| 10 | R3.2 Sandboxed Dogtail helper script | Deploy `/tmp/dogtail_helper.py` in sandbox supporting tree dump, element bounding box, widget clicking, and typing | M3 | R3 |
| 11 | R3.3 Dogtail desktop tools | Expose `desktop_get_tree`, `desktop_click`, `desktop_type` in `src/tools/computer_use.ts` | M3 | R3 |
| 12 | R4.1 Remote Electron CDP bridge | Python bridge forwarder `0.0.0.0:9225` -> `127.0.0.1:9224` with Host header rewriting | M4 | R4 |
| 13 | R4.2 Playwright CDP connection | Connect via `playwright.chromium.connectOverCDP(wssUrl)` using `desktop.getHost(9225)` | M4 | R4 |
| 14 | R4.3 Electron detection heuristics | Inspect `resources/app.asar`, `libffmpeg.so`, and Chromium process flags | M4 | R4 |
| 15 | R5.1 4-Tier behavioral rules in `rules.md` | Add Section 7 codifying Tier 0 (Web), Tier 1 (Native Dogtail), Tier 2 (Electron CDP), Tier 3 (Scriptable 3D), Tier 4 (Fallback mouse/key) | M5 | R5 |
| 16 | R5.2 Headless Blender studio standard | World node (Strength 1.2, Color 0.85, 0.88, 0.92), camera TRACK_TO + active camera, 3-point lighting >=2000W, Cycles CPU 32 samples in `rules.md` and `src/agent.ts` | M5 | R5 |
| 17 | R5.3 Finish tool validation gating | In `src/agent.ts`, reject `finish` on visual tasks until visual proof is delivered via `desktop_screenshot`, `send_sandbox_image`, or `browser_screenshot` | M5 | R5 |
| 18 | Final Verification & Zero Regressions | Full regression suite passes with 0 failures (`npm test`, 101 existing + new unit tests) and `npx tsc --noEmit` exits with 0 errors | M6 | Criteria |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | PNG Luminance Pre-Flight Guard (R2) | `calculatePngLuminance` in `src/tools/computer_use.ts`, RFC 2083 chunk parser, inflateSync, defiltering, ITU-R BT.601, diagnostic alert | none | DONE |
| M2 | Dogtail Helper & XFCE a11y (R3) | Sandbox helper `/tmp/dogtail_helper.py`, a11y environment init, `desktop_get_tree`, `desktop_click`, `desktop_type` | none | DONE |
| M3 | First-Class `desktop_screenshot` Tool (R1) | `desktop_screenshot` in `src/tools/computer_use.ts`, full desktop capture, AT-SPI crop `< 15ms`, `feh -F`, delivery gating, wiring in `agent.ts` | M1, M2 | DONE |
| M4 | Remote Electron CDP Bridge (R4) | `src/electron.ts`, bridge forwarder 9225->9224, Playwright CDP connection, detection heuristics | none | DONE |
| M5 | 4-Tier Rules, Blender Standard & Finish Gating (R5) | `rules.md` Section 7, `src/agent.ts` system prompt, finish tool validation gating | M3 | DONE |
| M6 | Final Milestone: Full E2E & Unit Test Pass | Pass 100% test suite in `test_agent.ts` (101 existing + new unit tests for R1-R5), typecheck `npx tsc --noEmit`, adversarial coverage hardening | M1-M5 | PLANNED |

## Interface Contracts
### `calculatePngLuminance(buf: Buffer): number | null`
- Location: Exported from `src/tools/computer_use.ts` (or `src/png.ts` imported by `computer_use.ts`)
- Input: PNG byte buffer
- Output: Average luminance in range `[0.0, 255.0]`, or `null` if buffer is invalid/non-PNG/unsupported
- Threshold: If `luminance !== null && luminance < 5.0`, image is rejected as underexposed/black

### `/tmp/dogtail_helper.py` ↔ `desktop_screenshot` & Dogtail Tools
- Subcommand `bounds --app "<app>" --element "<elem>"` -> returns JSON `{"x": number, "y": number, "width": number, "height": number}`
- Subcommand `tree [--app "<app>"] [--max-depth <n>]` -> returns textual or JSON accessibility hierarchy
- Subcommand `click --name "<name>" [--app "<app>"] [--role "<role>"]` -> executes click, returns JSON status
- Subcommand `type --text "<text>" [--app "<app>"] [--name "<name>"] [--role "<role>"] [--enter] [--clear]` -> types text, returns JSON status

### `desktop_screenshot` ↔ `src/agent.ts`
- Registered in `getComputerTools(desktop, onSendImage, options?: { allowDelivery?: boolean })`
- Input Schema: `{ appName?: string, elementName?: string, caption?: string, displayFile?: string }`
- Return string on delivery: `"Screenshot captured and delivered to the user successfully (${buf.length} bytes)."`
- Return string when delivery disabled: `"Screenshot captured internally (${buf.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images."`
- `src/agent.ts` tracks: if result includes `"delivered to the user successfully"`, set `screenshotDelivered = true`.

### `src/electron.ts`
- Functions exported:
  - `isElectronApp(appPath: string, desktop: Sandbox): Promise<boolean>`
  - `detectElectronProcesses(desktop: Sandbox): Promise<Array<{ pid: number; name: string; port?: number }>>`
  - `ensureElectronCdpBridge(desktop: Sandbox): Promise<void>`
  - `connectElectronCdp(desktop: Sandbox): Promise<any>`
- Bridge Port: `0.0.0.0:9225` mapped to `127.0.0.1:9224` with `Host: 127.0.0.1:9224` header rewriting
