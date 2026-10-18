# Dispatch: Milestone 5 Worker (4-Tier Rules, Blender Standard & Finish Gating R5)

## Identity
- Role: Milestone 5 Implementer
- TypeName: teamwork_preview_worker
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m5`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 3 findings at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_3/handoff.md`

## Exclusive File Ownership
You exclusively own and may edit:
- `rules.md` (Section 7)
- `src/agent.ts` (system prompt & finish validation)
- `test_rules_matrix.ts` (or adding tests into `test_agent.ts`)
DO NOT touch `src/png.ts` or `src/dogtail.ts` or `src/electron.ts` or `test_e2e_tiers.ts`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Milestone 5 Requirements (R5)
1. **`rules.md` Update**:
   - Add Section 7: "4-Tier Automation Architecture & Headless Blender Studio Standard"
   - Codify the 4-tier (5-level) matrix:
     - Tier 0: Web (Playwright CDP)
     - Tier 1: Native Desktop Apps (Dogtail AT-SPI + scrot -a)
     - Tier 2: Electron Desktop Apps (Playwright CDP via Remote Bridge on 9225->9224)
     - Tier 3: Scriptable 3D / Creative Apps (Native Python & CLI: bpy, PyUNO)
     - Tier 4: Fallback / Raw Canvas (Coordinate mouse/keyboard simulation)
   - Codify Headless Blender Studio Standards:
     - Soft daylight World background node (Strength: 1.2, Color: (0.85, 0.88, 0.92, 1.0))
     - Camera `TRACK_TO` constraint
     - Active camera assignment (`scene.camera = cam_obj`)
     - 3-point studio lighting ($\ge 2000\text{W}$)
     - Cycles CPU rendering (32 samples)
   - Preserve all existing sections 1-6 in `rules.md` without breaking `test_rules_scope.ts` and `test_smarter_agent.ts`.
2. **`src/agent.ts` Updates**:
   - Update `BASE_SYSTEM_PROMPT` to incorporate the 4-tier automation matrix and headless Blender studio standards.
   - Verify `finish` tool validation gating:
     - Reject completion on visual tasks when `requestsScreenshot && !screenshotDelivered && !isErrorSummary && finishVisualRejections < 2`.
     - Accept completion immediately if summary indicates failure (`/fail|error|unable|cannot|could not|crashed|aborted/i`).
3. **Verification**:
   - Write unit tests in `test_rules_matrix.ts` (or in `test_agent.ts`) verifying:
     - Section 7 exists in `rules.md` and contains the 4 tiers and Blender studio specifications.
     - `getSystemPrompt()` dynamically loads Section 7.
     - `finish` tool visual gating rejects completion on visual tasks until visual proof is delivered, and accepts failure summaries.
     - Pre-existing rule tests (`test_rules_scope.ts`, `test_smarter_agent.ts`, `test_screenshot_guard.ts`) all continue to pass.
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm test` (all tests pass with 0 regressions).
   - Run `npx tsx test_e2e_tiers.ts` (all 90 E2E tests pass).

Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m5/handoff.md`.


## 2026-10-13T07:31:20Z
You are the Milestone 5 Implementer (teamwork_preview_worker).
Your dedicated coordination working directory is:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m5

Read your task instructions in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m5/DISPATCH.md
and the authoritative user request in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md (specifically 2026-10-13T06:09:29Z).

Implement Milestone 5: 4-Tier Behavioral Rules & Headless Blender Studio Standard + Finish Gating in rules.md and src/agent.ts.
MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run `npx tsc --noEmit`, `npm test`, and `npx tsx test_e2e_tiers.ts`.
Write your handoff report to:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m5/handoff.md
When done, notify the orchestrator via send_message.
