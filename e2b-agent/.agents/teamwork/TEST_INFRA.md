# Test Infrastructure Specification: Unified Multi-Tier Desktop Automation

**Author**: E2E Test Suite Designer & Writer (`teamwork_preview_test_writer_e2e`)  
**Date**: 2026-10-13  
**Status**: ACTIVE  
**Primary Suite**: `test_e2e_tiers.ts`  
**Execution Command**: `npx tsx test_e2e_tiers.ts`  

---

## 1. Overview & Architectural Goals

The test infrastructure for the autonomous E2B desktop agent provides an opaque-box, requirement-driven, deterministic verification harness for all five multi-tier desktop automation requirements (R1–R5):
- **R1: First-Class `desktop_screenshot` Tool**: Full virtual desktop capture, AT-SPI window/element cropping (`scrot -a x,y,w,h` in $<15$ms), X11 fullscreen file projection (`feh -F`), and Telegram delivery gating (`allowDelivery: requestsScreenshot`).
- **R2: Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard**: RFC 2083 chunk parser, native `zlib.inflateSync`, 5-filter row unfiltering (None, Sub, Up, Average, Paeth), ITU-R BT.601 luminance calculation ($Y = 0.299R + 0.587G + 0.114B$), and $< 5.0 / 255$ (< 2%) delivery blocking with 3-point remediation diagnostics.
- **R3: Sandboxed Dogtail AT-SPI Desktop Helper**: XFCE accessibility launcher (`at-spi-bus-launcher`), environment variables (`GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`), tree extraction (`desktop_get_tree`), semantic clicking (`desktop_click`), and accessible text input (`desktop_type`).
- **R4: Remote Electron CDP Bridge**: DevTools socket forwarding (`0.0.0.0:9225` -> `127.0.0.1:9224`) with HTTP `Host` header rewriting, Playwright CDP remote connection (`wss://`), and automated app detection heuristics (`resources/app.asar`, `libffmpeg.so`, Chromium flags).
- **R5: 4-Tier Behavioral Rules, Headless Blender Standards & Finish Gating**: Section 7 of `rules.md`, system prompt matrix, Blender headless studio standards (World daylight Strength 1.2 / Color (0.85, 0.88, 0.92, 1.0), active camera with `TRACK_TO`, 3-point $\ge 2000$W lighting, Cycles CPU 32 samples), and visual finish validation gating.

The test infrastructure guarantees **Progressive Testability**, **Zero Facades**, and **Hermetic Isolation**: every test executes genuine mathematical, encoding, parsing, and multi-turn state machine logic without external network dependencies or live API token requirements.

---

## 2. Test Runner & Execution Harness

### 2.1 Framework & Runtime
- **Runtime**: Node.js v20+ with TypeScript execution via `tsx` (`npx tsx`).
- **Build / Typecheck**: TypeScript strict mode (`npx tsc --noEmit`).
- **Primary Regression Command**: `npm test` (runs `tsx test_agent.ts`).
- **Primary E2E Multi-Tier Suite**: `npx tsx test_e2e_tiers.ts`.

### 2.2 Lightweight Assertion Harness
To prevent framework bloat and preserve parity with `test_agent.ts`, the E2E suite uses the project's zero-dependency lightweight assertion harness:

```typescript
let testsPassed = 0;
let testsFailed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    testsPassed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    testsFailed++;
  }
}
```

The runner exits with code `0` on 100% pass and code `1` if any assertion fails, integrating directly with CI and subagent automated verification pipelines.

---

## 3. Test Double & Fixture Infrastructure

### 3.1 E2B Desktop Sandbox Double
Mock sandbox fixtures emulate the `@e2b/desktop` `Sandbox` interface hermetically:
- `desktop.screenshot('bytes')`: Returns in-memory `Uint8Array` representing generated PNG frames.
- `desktop.commands.run(command: string)`: Intercepts CLI commands (`scrot`, `feh`, `dogtail_helper.py`, `at-spi-bus-launcher`, `ps -eo pid,cmd`, `test -f`), returning structured `{ stdout, stderr, exitCode }`.
- `desktop.files.read(path: string, options)`: Returns synthetic file buffers (PNG renders, temporary crops).
- `desktop.files.write(path: string, data)`: In-memory filesystem storage.
- `desktop.getHost(port: number)`: Returns deterministic sandbox proxy hosts (e.g. `mock-sandbox-${port}.e2b.dev`).

### 3.2 AI SDK Model Double (`MockLanguageModelV4`)
Multi-turn agent step interactions are tested using `MockLanguageModelV4` from `ai/test`. The model double emulates:
- Tool-call generations (`finish`, `desktop_screenshot`, `send_sandbox_image`, `run_bash`, `desktop_click`, `desktop_type`).
- Model reasoning blocks (`type: 'reasoning'`).
- Thought/speech-only blocks prompting agent nudges.
- Multi-step conversational histories evaluated through `normalizeModelMessages` and `compactHistoryForAgent`.

### 3.3 Telegram Bot Double
Guarded messaging functions (`safeSendMessage`, `safeSendPhoto`) are tested against mock Telegram bot instances to verify:
- Message length capping (3,950 characters text, 1,000 characters photo caption).
- Handling of whitespace-only or 0-byte image buffers.
- Catching of promise rejections to prevent unhandled rejection termination.

### 3.4 In-Memory RFC 2083 PNG Generator (`buildTestPng`)
A standard-compliant PNG generator creates real PNG byte buffers on the fly:
- Direct byte-level construction of signature `[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]`.
- Proper calculation of 32-bit CRC values (`zlib.crc32`) across `IHDR`, `PLTE`, `IDAT`, and `IEND` chunks.
- Support for multiple color types: Grayscale (0), Truecolor RGB (2), Indexed (3), Grayscale+Alpha (4), RGBA (6).
- Deflate compression via native `node:zlib.deflateSync`.
- Injection of arbitrary scanline filter types: None (0), Sub (1), Up (2), Average (3), Paeth (4).

---

## 4. 4-Tier Test Matrix Specification

The suite implements a 4-tier testing hierarchy guaranteeing comprehensive verification across all dimensions:

| Tier | Name | Target Scope | Minimum Requirement | Suite Count |
|---|---|---|---|---|
| **Tier 1** | Feature Coverage | Happy path & interface contracts for R1–R5 | $\ge 5$ tests per feature area ($\ge 25$ total) | 30 tests |
| **Tier 2** | Boundary & Corner Cases | Extreme values, 0-byte buffers, malformed data | $\ge 5$ tests per feature area ($\ge 25$ total) | 27 tests |
| **Tier 3** | Cross-Feature Interactions | Pairwise interactions between R1–R5 components | Inter-module contracts & delivery pipelines | 7 tests |
| **Tier 4** | Real-World Application Scenarios | End-to-end multi-step workflow simulations | Real application pipelines (Blender, Dogtail, CDP) | 4 workflows (26 assertions) |
| **Total** | | | | **90 assertions** |

### Tier 1: Feature Coverage (R1–R5)
- **R1 (`desktop_screenshot`)**: Full desktop capture, targeted scrot window crop, element crop, `feh -F` projection, `allowDelivery: true/false` gating, and `screenshotDelivered` tracking.
- **R2 (PNG Luminance Guard)**: Signature & IHDR parser, 5-filter unfiltering (None, Sub, Up, Average, Paeth), ITU-R BT.601 math, black PNG rejection ($< 5.0$), lit PNG acceptance ($\ge 5.0$), and actionable diagnostic alert generation.
- **R3 (Dogtail AT-SPI)**: a11y environment setup, `desktop_get_tree` dump parsing, `desktop_click` semantic clicking, `desktop_type` accessible text entry, and Dogtail `bounds` bounding box JSON extraction.
- **R4 (Electron CDP Bridge)**: Bridge Host header rewriting regex, Playwright secure WebSocket URL rewriting (`wss://`), `isElectronApp` with `app.asar` and `libffmpeg.so`, and `detectElectronProcesses` on port 9224.
- **R5 (Rules & Finish Gating)**: Section 7 in `rules.md`, system prompt integration, Blender studio lighting rules, and `finish` gating on visual tasks.

### Tier 2: Boundary & Corner Cases
- **R1**: 0-byte buffer capture, 1x1 pixel image capture, non-existent app name, 0x0 bounding box, non-existent `displayFile`, and special shell characters in application names.
- **R2**: 0-byte buffer, non-PNG signature (JPEG/text), 1x1 RGB calculation, extreme threshold boundary (4.0 rejected vs 6.0 passed), corrupted zlib payload, and scanline length mismatch.
- **R3**: Empty accessibility tree (0 apps), widget not found in tree, unicode/emoji character typing, missing AT-SPI D-Bus launcher remediation, and empty string typing.
- **R4**: Non-existent path check, generic binary check, empty process table, standard Chrome process filtering, and malformed process table line handling.
- **R5**: Informational query exclusion from screenshot intent, finish rejection ceiling (stops at 2), segmentation fault detection, out-of-memory crash detection, and caption truncation at 1,000 characters.

### Tier 3: Cross-Feature Interactions
- **R1 + R2**: `desktop_screenshot` capturing pitch-black screen is blocked by luminance guard from Telegram delivery.
- **R1 + R2**: `desktop_screenshot` capturing illuminated screen passes luminance guard and delivers to user.
- **R1 + R3**: `desktop_screenshot` with `appName` queries Dogtail bounds and pipes coordinates to `scrot -a x,y,w,h`.
- **R1 + R5**: `desktop_screenshot` delivery satisfies visual finish gating in agent step.
- **R2 + R5**: Pitch-black render rejected by luminance guard blocks `finish` tool on visual tasks until lit render is produced.
- **R3 + R5**: Dogtail accessibility failure diagnostics adhere to the 4-tier automation fallback hierarchy.
- **R4 + R5**: Electron app inspection through remote CDP bridge satisfies Tier 2 automation requirements.

### Tier 4: Real-World Application Scenarios
- **Scenario 1: Headless Blender 3D Studio Render Pipeline**:
  End-to-end multi-turn simulation where the agent writes a compliant Blender Python script (World daylight Strength 1.2, active camera with `TRACK_TO`, 2500W studio lighting, Cycles CPU 32 samples), renders headlessly, verifies luminance $\bar{Y} \ge 5.0$, delivers via `send_sandbox_image`, and completes via `finish`.
- **Scenario 2: Linux Native App Semantic Automation (Dogtail AT-SPI)**:
  Agent queries XFCE calculator widget tree via `desktop_get_tree`, discovers interactive buttons ("7", "+", "5", "="), triggers semantic clicks via `desktop_click`, crops the calculator window via `desktop_screenshot`, and delivers proof.
- **Scenario 3: Electron Desktop App Remote CDP Inspection**:
  Agent detects an Electron application via `isElectronApp` (`app.asar`), locates the debugging port (`--remote-debugging-port=9224`), configures the public forwarder (`0.0.0.0:9225`), and establishes the CDP WebSocket connection.
- **Scenario 4: Pitch-Black Render Self-Correction Flow**:
  Multi-turn recovery loop where an initial dark render ($\bar{Y} < 5.0$) is blocked by the luminance guard and premature `finish` is rejected, prompting the agent to update scene lighting to 2500W, re-render, pass the luminance guard, deliver the image, and finish.

---

## 5. Verification Commands

Run the full E2E test suite:
```bash
npx tsx test_e2e_tiers.ts
```

Run TypeScript strict compilation check:
```bash
npx tsc --noEmit
```

Run project regression suite:
```bash
npm test
```

---

## 6. Non-Regression Invariant Rules

1. **Zero External Dependencies for RFC 2083**: No external image decoding libraries (`sharp`, `pngjs`, `jimp`) may be added. All PNG decompression and defiltering must use native `node:zlib`.
2. **Backwards Compatibility**: All 101+ unit tests in `test_agent.ts` must pass without regressions.
3. **No Facade Tests**: Test cases must never hardcode dummy return values or bypass real verification logic.
4. **No Implementation Code in Tests**: All implementation logic belongs strictly in `src/`.
