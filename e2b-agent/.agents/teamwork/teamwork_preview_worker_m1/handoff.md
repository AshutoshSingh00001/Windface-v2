# Hard Handoff Report: Milestone 1 (Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard)

**Worker**: Milestone 1 Implementer (`teamwork_preview_worker`)  
**Parent Conversation ID**: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`  
**Working Directory**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1`  
**Date**: 2026-10-13  
**Status**: Completed (Hard Handoff)

---

## 1. Observation

### 1.1 Baseline State & File Ownership
- File ownership designated in `DISPATCH.md`:
  - `src/tools/computer_use.ts` (and `src/png.ts`)
  - `test_png_luminance.ts` (and adding tests into `test_agent.ts`)
- Baseline test status:
  - Command: `npm test` -> `101 passed, 0 failed`
  - Command: `npx tsc --noEmit` -> 0 diagnostic errors
- Existing tool `send_sandbox_image` in `src/tools/computer_use.ts` (lines 84-99) read image bytes and immediately passed buffer to `onSendImage` without checking image luminance or content exposure.

### 1.2 Implemented Components
1. **`src/png.ts`**:
   - Zero-dependency RFC 2083 chunk parser and defiltering engine.
   - Parses PNG signature `[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]`.
   - Parses chunks `IHDR`, `PLTE` (for indexed color), `IDAT` (accumulated and decompressed with `node:zlib.inflateSync`), `IEND`.
   - Defiltering implementation:
     - Calculates $bpp = \max(1, \lceil bitDepth \times channels / 8 \rceil)$ and $rowBytes = \lceil (width \times channels \times bitDepth) / 8 \rceil$.
     - Unfilters all 5 RFC 2083 filter types:
       - Type 0 (None): $Recon(x) = Filt(x)$
       - Type 1 (Sub): $Recon(x) = (Filt(x) + a) \pmod{256}$
       - Type 2 (Up): $Recon(x) = (Filt(x) + b) \pmod{256}$
       - Type 3 (Average): $Recon(x) = (Filt(x) + \lfloor (a + b) / 2 \rfloor) \pmod{256}$
       - Type 4 (Paeth): $Recon(x) = (Filt(x) + \text{PaethPredictor}(a, b, c)) \pmod{256}$
   - Computes ITU-R BT.601 luminance:
     - RGB / RGBA: $Y = 0.299R + 0.587G + 0.114B$
     - Grayscale / Grayscale+Alpha: $Y = \text{Gray}$
     - Indexed: $Y = 0.299 \times \text{PLTE}[idx \times 3] + 0.587 \times \text{PLTE}[idx \times 3 + 1] + 0.114 \times \text{PLTE}[idx \times 3 + 2]$
     - Returns average luminance $\bar{Y} \in [0.0, 255.0]$, or `null` if invalid, non-PNG, or unsupported.
2. **`src/tools/computer_use.ts`**:
   - Re-exports `calculatePngLuminance` from `../png`.
   - Integrated pre-flight check in `send_sandbox_image`:
     ```typescript
     const luminance = calculatePngLuminance(buf);
     if (luminance !== null && luminance < 5.0) {
       return `Error: Rendered image "${filePath}" rejected by luminance pre-flight guard: average luminance is ${luminance.toFixed(2)}/255 (< 2%), indicating an underexposed or pitch-black image. Delivery to Telegram blocked.
Actionable diagnostic fixes required:
1. World Environment Lighting: Add a soft daylight World background node (Color: (0.85, 0.88, 0.92, 1.0), Strength: 1.2).
2. Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint) and set scene.camera = cam_obj.
3. Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage (>= 2000W).
Please fix the Blender script lighting and camera, re-render, and resend.`;
     }
     ```
3. **`test_png_luminance.ts` & `test_agent.ts`**:
   - 30 unit tests validating all filter algorithms, all PNG color types (0, 2, 3, 4, 6), bit depths (8, 16), threshold gating, multi-chunk IDATs, and `send_sandbox_image` tool behavior.
   - Connected into `test_agent.ts` test suite.

---

## 2. Logic Chain

1. **Step 1 (Zero-Dependency Requirement)**:
   - DISPATCH.md and ORIGINAL_REQUEST.md require zero external npm dependencies (e.g. no `pngjs`, `sharp`, `jimp`).
   - Using native Node.js `node:zlib.inflateSync` achieves standard-compliant deflate stream decompression with zero external packages.
2. **Step 2 (RFC 2083 Compliance)**:
   - To accurately measure luminance on PNG images, scanlines must be unfiltered before inspecting pixel RGB values.
   - The unfiltering engine maintains `prevRow` and `currRow` state across scanlines and evaluates $a, b, c$ using $bpp$ byte offsets, correctly handling edge boundaries ($i < bpp$).
   - Exact mathematical testing verified that Sub, Up, Average, and Paeth scanlines produce the exact expected pixel values.
3. **Step 3 (Pre-Flight Delivery Gating & Diagnostic Feedback)**:
   - In `send_sandbox_image`, reading a pitch-black render ($\bar{Y} < 5.0$) blocks execution before calling `onSendImage(buf, caption)`.
   - The returned diagnostic string contains the three exact remediation steps (World Environment Lighting, Camera Orientation, Lighting Wattage) enabling the autonomous agent to adjust Blender script parameters and re-render.
4. **Step 4 (Backward Compatibility & Non-PNG Safety)**:
   - For non-PNG formats (e.g., JPEG, mock test byte arrays like `[1, 2, 3, 4]`), `calculatePngLuminance` returns `null`.
   - The guard check `luminance !== null && luminance < 5.0` ensures non-PNG files pass through to delivery without false rejections, preserving 100% compatibility with existing test mocks.

---

## 3. Caveats

- **Adam7 Interlace**: Headless Linux renders and scrot desktop screenshots generate non-interlaced PNGs (`interlaceMethod === 0`). Adam7 interlacing returns `null` and bypasses luminance gating.
- **Display Output**: Physical rendering depends on E2B sandbox X11 environment `DISPLAY=:99`.
- No caveats regarding mathematical accuracy or test coverage.

---

## 4. Conclusion

Milestone 1 is complete:
- `calculatePngLuminance` is fully implemented and exported from `src/tools/computer_use.ts` and `src/png.ts`.
- Pitch-black and underexposed renders ($\bar{Y} < 5.0 / 255$) are blocked from Telegram delivery with actionable diagnostic guidance.
- Illuminated images ($\bar{Y} \ge 5.0$) and non-PNG files pass safely.
- All 101 existing regression tests continue to pass with 0 regressions, plus 30 new unit tests pass (131 total passed).
- TypeScript typecheck (`npx tsc --noEmit`) passes with 0 errors.

---

## 5. Verification Method

### 5.1 Verification Commands
1. **TypeScript Typecheck**:
   ```bash
   npx tsc --noEmit
   ```
   *Result*: Exits with code 0 (0 diagnostic errors).

2. **Standalone PNG Luminance Unit Tests**:
   ```bash
   npx tsx test_png_luminance.ts
   ```
   *Result*: Exits with code 0 (`Results: 30 passed, 0 failed`).

3. **Full Regression Suite**:
   ```bash
   npm test
   ```
   *Result*: Exits with code 0 (`Results: 131 passed, 0 failed`).

4. **Image Tool Integration Verification**:
   ```bash
   npx tsx test_image_tool.ts
   ```
   *Result*: Exits with code 0 (`All Image Tool tests passed!`).

### 5.2 Files to Inspect
- `src/png.ts`: Implementation of `calculatePngLuminance` (RFC 2083 parser, zlib decompression, 5 filter algorithms, BT.601 luminance).
- `src/tools/computer_use.ts`: Lines 4, 6 (re-export) and lines 94-106 (luminance guard in `send_sandbox_image`).
- `test_png_luminance.ts`: 30 unit tests.
- `test_agent.ts`: Integration of test runner.

### 5.3 Invalidation Conditions
- Any external npm dependency added for PNG decoding.
- Return of `null` on valid non-interlaced PNG buffers.
- Failure to reject pitch-black PNGs ($\bar{Y} < 5.0$) or invocation of `onSendImage` on pitch-black renders.
- Any regression in the 101 baseline unit tests.
