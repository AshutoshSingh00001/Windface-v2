# Dispatch: Milestone 1 Worker (PNG Luminance Guard R2)

## Identity
- Role: Milestone 1 Implementer
- TypeName: teamwork_preview_worker
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 2 findings at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_2/handoff.md`

## Exclusive File Ownership
You exclusively own and may edit:
- `src/tools/computer_use.ts` (and optionally `src/png.ts` if modularized)
- `test_png_luminance.ts` (or adding tests into `test_agent.ts`)
DO NOT touch any other source or test files.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Milestone 1 Implementation Requirements
1. Implement and export `calculatePngLuminance(buf: Buffer): number | null`:
   - Validates PNG header `[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]`. Returns `null` if invalid, truncated, or non-PNG.
   - Parses `IHDR` chunk: width, height, bitDepth, colorType (0=Gray, 2=RGB, 3=Indexed, 4=Gray+Alpha, 6=RGBA), compressionMethod (0), filterMethod (0), interlaceMethod (0).
   - If indexed (colorType 3), parse `PLTE` chunk.
   - Accumulates `IDAT` chunks and decompresses scanlines using `node:zlib.inflateSync`. ZERO external dependencies (no external npm libraries).
   - Unfilters scanlines according to RFC 2083 for all 5 filter types:
     - Type 0: None ($Filt(x)$)
     - Type 1: Sub ($(Filt(x) + a) \pmod{256}$)
     - Type 2: Up ($(Filt(x) + b) \pmod{256}$)
     - Type 3: Average ($(Filt(x) + \lfloor (a + b) / 2 \rfloor) \pmod{256}$)
     - Type 4: Paeth ($(Filt(x) + \text{PaethPredictor}(a, b, c)) \pmod{256}$)
     Properly accounts for bytes-per-pixel (`bpp = Math.max(1, Math.ceil(bitDepth * channels / 8))`).
   - Calculates ITU-R BT.601 luminance ($Y = 0.299R + 0.587G + 0.114B$ for RGB/RGBA, or $Y = \text{Gray}$ for grayscale) averaged across all pixels.
   - Returns average luminance $\bar{Y} \in [0.0, 255.0]$.
2. Integrate in `send_sandbox_image` in `src/tools/computer_use.ts`:
   - After reading buffer, compute `calculatePngLuminance(buf)`.
   - If `luminance !== null && luminance < 5.0`:
     - DO NOT invoke `onSendImage`.
     - Return actionable diagnostic alert:
       ```
       Error: Rendered image "${filePath}" rejected by luminance pre-flight guard: average luminance is ${luminance.toFixed(2)}/255 (< 2%), indicating an underexposed or pitch-black image. Delivery to Telegram blocked.
       Actionable diagnostic fixes required:
       1. World Environment Lighting: Add a soft daylight World background node (Color: (0.85, 0.88, 0.92, 1.0), Strength: 1.2).
       2. Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint) and set scene.camera = cam_obj.
       3. Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage (>= 2000W).
       Please fix the Blender script lighting and camera, re-render, and resend.
       ```
3. Verification:
   - Add unit tests verifying:
     - Pitch-black PNG (< 5.0) detected and rejected.
     - Illuminated PNG (>= 5.0) passes.
     - Correct reconstruction across None, Sub, Up, Average, Paeth filters.
     - Mock buffers and invalid buffers return `null` and do not break existing tests.
   - Run `npx tsc --noEmit` -> must pass with 0 errors.
   - Run `npm test` -> all 101 existing tests plus new tests must pass with 0 failures.

Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1/handoff.md`.

## 2026-10-13T06:21:54Z
You are the Milestone 1 Implementer (teamwork_preview_worker).
Your dedicated coordination working directory is:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1

Read your task instructions in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1/DISPATCH.md
and the authoritative user request in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md (specifically 2026-10-13T06:09:29Z).

Implement Milestone 1: Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard (R2).
File ownership: src/tools/computer_use.ts (or src/png.ts), and test_png_luminance.ts.
MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run `npx tsc --noEmit` and `npm test`. Ensure all 101 existing tests plus new unit tests pass with 0 regressions.
Write your handoff report to:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1/handoff.md
When done, notify the orchestrator via send_message.

