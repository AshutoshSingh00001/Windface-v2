# Dispatch: Milestone 1 Sub-Orchestrator

## Identity
- Role: Milestone 1 Sub-Orchestrator (PNG Luminance Guard R2)
- TypeName: teamwork_preview_orchestrator
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_orchestrator_m1`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mission
Orchestrate Milestone 1: Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard (Requirement R2).
Implement `calculatePngLuminance(buf: Buffer): number | null` and integrate it into `send_sandbox_image` in `src/tools/computer_use.ts`.

## Input References
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (read 2026-10-13T06:09:29Z section)
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 2 findings in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_2/handoff.md`

## Milestone 1 Detailed Requirements
1. Implement `calculatePngLuminance(buf: Buffer): number | null`:
   - RFC 2083 chunk parser: validate signature `[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]`, parse IHDR chunk (width, height, bitDepth, colorType, compressionMethod, filterMethod, interlaceMethod), accumulate IDAT chunks.
   - Decompress scanlines via native `node:zlib.inflateSync`. ZERO external dependencies (no pngjs, no sharp).
   - Defilter rows across all 5 RFC 2083 filter types: None (0), Sub (1), Up (2), Average (3), Paeth (4). Correctly handle byte-per-pixel (bpp) offset.
   - Calculate ITU-R BT.601 luminance ($Y = 0.299R + 0.587G + 0.114B$ for RGB/RGBA, or $Y = \text{Gray}$ for grayscale) averaged across all pixels.
   - Return average luminance $[0.0, 255.0]$ or `null` if invalid/unsupported/non-PNG.
2. In `send_sandbox_image` in `src/tools/computer_use.ts`:
   - If `calculatePngLuminance(buf)` returns $< 5.0 / 255$ (< 2%), reject Telegram delivery (do not call `onSendImage`), and return the actionable diagnostic alert specifying World environment lighting, camera orientation (`TRACK_TO`), and lighting wattage ($\ge 2000\text{W}$).
3. Verification:
   - Add unit tests validating:
     - Pitch-black PNG (< 5.0) rejected.
     - Lit PNG (>= 5.0) accepted.
     - Filter reconstruction for Sub, Up, Average, Paeth.
     - Non-PNG or mock buffers return `null` and do not trigger false rejection.
   - `npx tsc --noEmit` must pass with 0 errors.
   - All 101 existing tests plus new tests must pass with 0 regressions (`npm test`).

Follow the standard iteration loop: Explorer -> Worker -> Reviewer -> Challenger -> Forensic Auditor -> Gate.
MANDATORY INTEGRITY WARNING for Worker:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work.

When complete, write your handoff report and notify the Project Orchestrator via `send_message`.
