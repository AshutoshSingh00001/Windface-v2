# Handoff Report: Milestone 3 — First-Class `desktop_screenshot` Tool Implementation (R1)

**Agent**: Milestone 3 Implementer (`teamwork_preview_worker`)  
**Parent Conversation ID**: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`  
**Working Directory**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3`  
**Date**: 2026-10-13  
**Status**: Completed (Hard Handoff)

---

## 1. Observation

### 1.1 Initial State Observations
- **`src/tools/computer_use.ts`**:
  - `getComputerTools` exported `mouse_move`, `left_click`, `type_text`, `press_key`, `run_bash`, `send_sandbox_image`, `finish`, `desktop_get_tree`, `desktop_click`, and `desktop_type`.
  - `desktop_screenshot` was missing from the exported tools dictionary.
- **`src/agent.ts`**:
  - Line 121: `const computerTools = getComputerTools(desktop, onSendImage);` invoked `getComputerTools` without passing `{ allowDelivery: requestsScreenshot }`.
  - Lines 379–390: Tool result tracking only listened to `browser_screenshot` and `send_sandbox_image` for updating `screenshotDelivered = true`.
  - Line 397: Rejection prompt in `finish` only mentioned `send_sandbox_image` and `browser_screenshot`.
- **Baseline Test Results**:
  - `npm test` (`tsx test_agent.ts`): Passed with 181 passed, 0 failed.
  - `npx tsc --noEmit`: 0 diagnostics, exit code 0.
  - `npx tsx test_e2e_tiers.ts`: Passed with 90 passed, 0 failed.
- **File Ownership & Boundaries**:
  - Permitted files edited: `src/tools/computer_use.ts`, `src/agent.ts`, `test_agent.ts`, and new test file `test_desktop_screenshot.ts`.
  - Untouched files verified: `src/png.ts` (0 diff), `src/dogtail.ts` (0 diff), `test_e2e_tiers.ts` (0 diff).

### 1.2 Implemented Logic in `src/tools/computer_use.ts`
- Added `desktop_screenshot` tool to `getComputerTools` with Zod input schema:
  - `appName`: optional string
  - `elementName`: optional string
  - `caption`: optional string
  - `displayFile`: optional string
- Execution branches:
  1. `displayFile` check: If passed, verifies existence via `desktop.files.existsSync` if available, and runs `DISPLAY=:99 feh -F "${displayFile}" & sleep 0.2` via `desktop.commands.run`.
  2. Targeted window / element crop: If `appName` or `elementName` provided:
     - Queries AT-SPI node bounding box via `python3 /tmp/dogtail_helper.py bounds --app "${safeApp}" --element "${safeElem}"`.
     - Validates JSON parse and non-empty, non-zero bounding box (`width > 0 && height > 0`).
     - Executes `DISPLAY=:99 scrot -a ${box.x},${box.y},${box.width},${box.height} ${cropPath}`.
     - Reads cropped PNG bytes via `desktop.files.read(cropPath, { format: 'bytes' })`.
     - Deletes temporary crop file asynchronously.
  3. Full desktop capture: If neither `appName` nor `elementName`, executes `desktop.screenshot('bytes')`.
  4. Luminance guard: Pre-flight evaluates buffer with `calculatePngLuminance(buf)`. If `luminance !== null && luminance < 5.0`, rejects Telegram delivery and returns actionable diagnostic remediation alert with World lighting, Camera orientation, and wattage fixes.
  5. Delivery gating: If `options?.allowDelivery !== false` and not suppressed:
     - Calls `await onSendImage(buf, caption || '📸 Desktop Screenshot')`.
     - Returns `"Screenshot captured and delivered to the user successfully (${buf.length} bytes)."`.
     - Otherwise returns `"Screenshot captured internally (${buf.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images."`.

### 1.3 Implemented Logic in `src/agent.ts`
- Line 121: Updated to `const computerTools = getComputerTools(desktop, onSendImage, { allowDelivery: requestsScreenshot });`.
- Line 337: Added humanAction formatting for `desktop_screenshot`.
- Lines 389–394: Added tool result handler for `desktop_screenshot`:
  ```typescript
  } else if (call.toolName === 'desktop_screenshot') {
    if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
      screenshotDelivered = true;
    }
    forceVisualInspection = true;
  }
  ```
- Lines 402 and 520: Updated `finish` rejection message and visual nudge prompt to include `desktop_screenshot`.

### 1.4 Unit Test Suite in `test_desktop_screenshot.ts`
- Implemented 49 unit tests covering:
  - Tool registration and schema conformance.
  - Full desktop capture via `desktop.screenshot('bytes')` and default/custom captioning.
  - Targeted window cropping (`appName`) and element cropping (`appName` + `elementName`) with AT-SPI bounds parsing and scrot command execution.
  - Fullscreen `feh -F` projection of `displayFile` and non-existent file error handling.
  - Zero-dependency luminance pre-flight guard rejection on pitch-black renders (< 5.0) and passage on illuminated renders (>= 5.0).
  - Delivery gating with callback suppression when `allowDelivery: false`.
  - Boundary and edge case handling (0-byte screenshot, unknown appName, 0x0 and negative bounding boxes, special quote escaping, and runtime errors).
  - Agent multi-turn turn execution with `runAgentStep` verifying `screenshotDelivered = true` tracking and `finish` acceptance.
- Hooked `runDesktopScreenshotTests(assert)` into `test_agent.ts`.

---

## 2. Logic Chain

1. **Contract Adherence**:
   - `DISPATCH.md` and `PROJECT.md` defined the contract for `desktop_screenshot`: full desktop capture via `desktop.screenshot('bytes')`, window/element cropping via AT-SPI bounds and `scrot -a`, pre-projection via `feh -F`, luminance guard rejection, and delivery gating.
   - The implementation directly maps each requirement into distinct, verifiable code paths within `src/tools/computer_use.ts`.

2. **Delivery Gating & Safety Integration**:
   - `src/agent.ts` tracks `screenshotDelivered` by matching the string token `"delivered to the user successfully"`.
   - When user prompts request screenshots (`requestsScreenshot === true`), `allowDelivery: true` triggers Telegram delivery via `onSendImage` and returns the expected token, setting `screenshotDelivered = true`.
   - When `allowDelivery: false`, the tool returns the internal capture message without triggering `onSendImage`, preventing unwanted photo deliveries on text-only tasks.

3. **Luminance Quality Guard Interlock**:
   - Both `send_sandbox_image` and `desktop_screenshot` now enforce RFC 2083 / BT.601 luminance evaluation before invoking delivery.
   - Pitch-black screenshots ($\bar{Y} < 5.0$) return the required 3-point diagnostic remediation alert (World lighting, Camera orientation, Lighting wattage) and block callback delivery, ensuring the agent self-corrects prior to completion.

4. **Zero Regressions & Compatibility**:
   - All 181 existing tests in `test_agent.ts` plus 49 new unit tests in `test_desktop_screenshot.ts` pass cleanly (230 passed, 0 failed).
   - All 90 multi-tier E2E tests in `test_e2e_tiers.ts` pass cleanly (90 passed, 0 failed).
   - TypeScript compilation reports 0 diagnostic errors (`npx tsc --noEmit`).

---

## 3. Caveats

- **Feh Display**: `feh -F` and `scrot -a` target display `:99` in virtual X11 Xvfb environments inside the E2B sandbox.
- **Dogtail Helper Availability**: Application and element bounding box cropping relies on the presence of `/tmp/dogtail_helper.py` in the sandbox (deployed by Milestone 2's `ensureDogtailHelper`).
- No other caveats.

---

## 4. Conclusion

Milestone 3 is completely implemented, verified, and ready for integration. `desktop_screenshot` is fully operational as a first-class tool supporting full-screen and targeted cropping, luminance quality gating, feh projection, and delivery gating in both standalone tool invocations and full agent turn cycles.

---

## 5. Verification Method

To independently verify the implementation, execute the following commands in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent`:

1. **TypeScript Typecheck**:
   ```bash
   npx tsc --noEmit
   ```
   *Expected result*: Exits with code 0 (0 diagnostic errors).

2. **Full Regression Test Suite (including new M3 tests)**:
   ```bash
   npm test
   ```
   *Expected result*: 230 passed, 0 failed.

3. **Standalone Desktop Screenshot Unit Test Suite**:
   ```bash
   npx tsx test_desktop_screenshot.ts
   ```
   *Expected result*: 49 passed, 0 failed.

4. **Multi-Tier Opaque-Box E2E Test Suite**:
   ```bash
   npx tsx test_e2e_tiers.ts
   ```
   *Expected result*: 90 passed, 0 failed across all tiers.

5. **Untouched Invariant Files Verification**:
   ```bash
   git diff src/png.ts src/dogtail.ts test_e2e_tiers.ts
   ```
   *Expected result*: Completely empty (0 diff).
