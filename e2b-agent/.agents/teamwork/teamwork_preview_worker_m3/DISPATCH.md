# Dispatch: Milestone 3 Worker (First-Class desktop_screenshot Tool R1)

## Identity
- Role: Milestone 3 Implementer
- TypeName: teamwork_preview_worker
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 2 findings at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_2/handoff.md`

## Exclusive File Ownership
You exclusively own and may edit:
- `src/tools/computer_use.ts`
- `src/agent.ts`
- `test_desktop_screenshot.ts` (hooked into `test_agent.ts`)
DO NOT touch `src/png.ts` or `src/dogtail.ts` or `test_e2e_tiers.ts`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Milestone 3 Requirements (R1)
1. **Tool Definition in `src/tools/computer_use.ts`**:
   - Register `desktop_screenshot` in `getComputerTools`:
     - Schema:
       ```typescript
       appName: z.string().optional().describe('Optional name of the target application or window to crop and capture.')
       elementName: z.string().optional().describe('Optional accessible name or role of the specific UI element to crop.')
       caption: z.string().optional().describe('Optional caption for the screenshot photo sent to Telegram.')
       displayFile: z.string().optional().describe('Optional path to an image file in sandbox to display fullscreen on DISPLAY=:99 via feh -F before capturing.')
       ```
2. **Execution Logic**:
   - If `displayFile` is provided: execute `DISPLAY=:99 feh -F "${displayFile}" &` before capture (with small sleep, e.g. 200ms).
   - If `appName` or `elementName` is provided:
     - Query AT-SPI node bounding box `(x, y, w, h)` via `desktopGetBounds(desktop, { appName, elementName })` (from `src/dogtail.ts`).
     - Execute `DISPLAY=:99 scrot -a ${x},${y},${w},${h} /tmp/screenshot_crop_....png` (target $< 15\text{ms}$).
     - Read cropped PNG buffer from sandbox via `desktop.files.read(..., { format: 'bytes' })`.
   - If neither `appName` nor `elementName`:
     - Invoke `desktop.screenshot('bytes')`.
   - Luminance pre-flight check:
     - Run `calculatePngLuminance(buf)`. If `luminance !== null && luminance < 5.0`, reject delivery and return the exact actionable diagnostic alert string (same as `send_sandbox_image`).
   - Delivery gating:
     - Check `options?.allowDelivery !== false`.
     - If true: call `await onSendImage(buf, caption || '📸 Desktop Screenshot')` and return:
       `Screenshot captured and delivered to the user successfully (${buf.length} bytes).`
     - If false: do not call `onSendImage`, and return:
       `Screenshot captured internally (${buf.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images.`
3. **Integration in `src/agent.ts`**:
   - Pass `{ allowDelivery: requestsScreenshot }` to `getComputerTools`:
     ```typescript
     const computerTools = getComputerTools(desktop, onSendImage, { allowDelivery: requestsScreenshot });
     ```
   - In tool result handler (lines ~379-390):
     ```typescript
     } else if (call.toolName === 'desktop_screenshot') {
       if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
         screenshotDelivered = true;
       }
       forceVisualInspection = true;
     }
     ```
   - Update `finish` error message prompt to include `desktop_screenshot`.
4. **Verification**:
   - Write comprehensive unit tests in `test_desktop_screenshot.ts` covering full desktop capture, targeted crop with dogtail bounds, `displayFile` feh invocation, luminance rejection on dark renders, and delivery gating (`allowDelivery: true` vs `allowDelivery: false`).
   - Hook into `test_agent.ts`.
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm test` (all tests pass with 0 regressions).
   - Run `npx tsx test_e2e_tiers.ts` (all 90 E2E tests pass).

Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3/handoff.md`.


## 2026-10-13T07:08:25Z
You are the Milestone 3 Implementer (teamwork_preview_worker).
Your dedicated coordination working directory is:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3

Read your task instructions in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3/DISPATCH.md
and the authoritative user request in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md (specifically 2026-10-13T06:09:29Z).

Implement Milestone 3: First-Class desktop_screenshot Tool with Window/Element Cropping, feh -F displayFile, luminance guard, and delivery gating in src/tools/computer_use.ts and src/agent.ts.
MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run `npx tsc --noEmit`, `npm test`, and `npx tsx test_e2e_tiers.ts`.
Write your handoff report to:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m3/handoff.md
When done, notify the orchestrator via send_message.
