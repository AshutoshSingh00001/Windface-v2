# Dispatch: Survey Explorer 2

## Identity
- Role: R1 & R2 Technical Specification Explorer
- TypeName: teamwork_preview_explorer
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_2`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mission
Investigate technical requirements and existing implementation details for R1 (First-Class `desktop_screenshot` Tool) and R2 (Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard).

## Input References
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (read the 2026-10-13T06:09:29Z section)
- `src/tools/computer_use.ts` (current screenshot handling, `send_sandbox_image`, `desktop_screenshot` if stubbed)
- `src/agent.ts` (`allowDelivery`, `requestsScreenshot`, `screenshotDelivered`)
- `src/telegram_bot.ts` (`safeSendPhoto`, delivery callback)

## Expected Deliverables
Write your handoff report to:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_2/handoff.md`

Cover:
1. R1 Details:
   - Tool schema for `desktop_screenshot`: `appName?: string`, `elementName?: string`, `caption?: string`, `displayFile?: string`.
   - Execution paths: Full desktop capture via `desktop.screenshot('bytes')` (`scrot --pointer`), vs targeted AT-SPI node bounding box `(x, y, w, h)` via Dogtail helper executing `scrot -a x,y,w,h`.
   - `displayFile`: `feh -F` on `DISPLAY=:99`.
   - Delivery gating: `allowDelivery: requestsScreenshot` -> Telegram `safeSendPhoto`, updating `screenshotDelivered = true` in `agent.ts`.
2. R2 Details:
   - `calculatePngLuminance(buf: Buffer): number | null`:
     - RFC 2083 PNG chunk parser: IHDR (width, height, bit depth, color type), IDAT concatenation.
     - `zlib.inflateSync` decompressing raw scanlines.
     - Scanline unfiltering: Type 0 (None), Type 1 (Sub), Type 2 (Up), Type 3 (Average), Type 4 (Paeth). Handling byte-per-pixel (bpp) for RGB/RGBA/Grayscale.
     - Luminance formula: ITU-R BT.601 ($Y = 0.299R + 0.587G + 0.114B$). Average across all pixels.
     - Rejection threshold: $< 5.0 / 255$ ($< 2\%$). Actionable diagnostic alert on reject (World lighting, camera orientation, wattage).
   - Integration in `send_sandbox_image` and `desktop_screenshot`.
3. Edge cases and test strategy for R1 & R2.
