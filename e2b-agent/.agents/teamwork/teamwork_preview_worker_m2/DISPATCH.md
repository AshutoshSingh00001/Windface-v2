# Dispatch: Milestone 2 Worker (Dogtail AT-SPI Desktop Helper R3)

## Identity
- Role: Milestone 2 Implementer
- TypeName: teamwork_preview_worker
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m2`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 3 report at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_3/handoff.md`

## Exclusive File Ownership
You exclusively own and may edit:
- `src/dogtail.ts` (Dogtail helper script template, initialization, and tool implementations)
- `src/tools/computer_use.ts` (exporting `desktop_get_tree`, `desktop_click`, `desktop_type` in `getComputerTools`)
- `test_dogtail.ts` (unit tests hooked into `test_agent.ts`)
DO NOT touch `src/png.ts` or other unrelated files.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Milestone 2 Requirements
1. **Dogtail Helper Script (`/tmp/dogtail_helper.py`)**:
   - Provide an automated deployment helper in `src/dogtail.ts` (or `src/tools/computer_use.ts`) that writes `/tmp/dogtail_helper.py` to the sandbox if not already present.
   - Script commands:
     - `tree`: Dumps active applications, windows, and interactive widgets as formatted JSON or text hierarchy.
     - `bounds`: Takes `--app <appName>` and/or `--element <elementName>` and outputs `{ "x": x, "y": y, "width": w, "height": h }` (needed for scrot cropping in M3).
     - `click`: Locates widget by accessible name/role/app and clicks it via AT-SPI or center coordinates.
     - `type`: Focuses target widget, optionally clears (`--clear`), types text, and optionally presses enter (`--enter`).
2. **XFCE Accessibility Initialization**:
   - Helper function `ensureAccessibility(desktop: Sandbox)` executing:
     - `/usr/lib/at-spi2-core/at-spi-bus-launcher --launch-immediately &`
     - Setting environment: `GTK_MODULES=gail:atk-bridge`, `NO_AT_BRIDGE=0`, `QT_ACCESSIBILITY=1`, `DISPLAY=:99`.
3. **Desktop Tools in `getComputerTools`**:
   - `desktop_get_tree`: Input `{ appName?: string, maxDepth?: number }` -> returns semantic accessibility tree string.
   - `desktop_click`: Input `{ name: string, appName?: string, role?: string }` -> executes click via Dogtail helper.
   - `desktop_type`: Input `{ text: string, appName?: string, name?: string, role?: string, pressEnter?: boolean, clearFirst?: boolean }` -> types text via Dogtail helper.
4. **Verification**:
   - Create unit tests in `test_dogtail.ts` verifying helper script syntax/logic, tree parsing, click invocation, type invocation, bounds calculation, and tool registration.
   - Hook into `test_agent.ts`.
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm test` (all 131 existing tests + new dogtail tests pass).
   - Run `npx tsx test_e2e_tiers.ts` (all 90 E2E tests pass).

Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m2/handoff.md`.


## 2026-10-13T06:56:55Z
You are the Milestone 2 Implementer (teamwork_preview_worker).
Your dedicated coordination working directory is:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m2

Read your task instructions in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m2/DISPATCH.md
and the authoritative user request in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md (specifically 2026-10-13T06:09:29Z).

Implement Milestone 2: Sandboxed Dogtail (AT-SPI) Desktop Helper & XFCE a11y Initialization + desktop_get_tree, desktop_click, desktop_type tools.
File ownership: src/dogtail.ts, src/tools/computer_use.ts, test_dogtail.ts.
MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run `npx tsc --noEmit`, `npm test`, and `npx tsx test_e2e_tiers.ts`.
Write your handoff report to:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m2/handoff.md
When done, notify the orchestrator via send_message.
