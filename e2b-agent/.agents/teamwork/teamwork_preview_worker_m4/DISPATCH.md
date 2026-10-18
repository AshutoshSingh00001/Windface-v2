# Dispatch: Milestone 4 Worker (Remote Electron CDP Bridge R4)

## Identity
- Role: Milestone 4 Implementer
- TypeName: teamwork_preview_worker
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m4`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Survey Explorer 3 findings at `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_explorer_survey_3/handoff.md`
- Existing CDP bridge implementation in `src/browser.ts`

## Exclusive File Ownership
You exclusively own and may edit:
- `src/electron.ts`
- `test_electron.ts` (hooked into `test_agent.ts`)
DO NOT touch `src/png.ts` or `src/dogtail.ts` or `test_e2e_tiers.ts`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Milestone 4 Requirements (R4)
1. **Remote Electron CDP Bridge in `src/electron.ts`**:
   - Python bridge script deployed to sandbox (e.g., `/tmp/e2b_electron_bridge.py`):
     - Listens on `0.0.0.0:9225`, forwards to `127.0.0.1:9224`.
     - Rewrites incoming external HTTP Host header to `Host: 127.0.0.1:9224` via regex.
   - Helper `ensureElectronCdpBridge(desktop: Sandbox)` to launch bridge forwarder in background if not running.
   - Helper `connectElectronCdp(desktop: Sandbox)`:
     - Connects via `desktop.getHost(9225)`.
     - Fetches `/json/version`.
     - Rewrites `webSocketDebuggerUrl`: replaces `127.0.0.1:9224` with external host, replaces `ws://` with `wss://`.
     - Connects via `playwright.chromium.connectOverCDP(wsDebuggerUrl)` and returns Browser instance.
2. **Automated Detection Heuristics**:
   - `isElectronApp(appPath: string, desktop: Sandbox): Promise<boolean>`:
     - Checks if `<appPath>/resources/app.asar` or `<appDir>/libffmpeg.so` or `resources/app.asar` exists.
   - `detectElectronProcesses(desktop: Sandbox): Promise<Array<{ pid: number; name: string; port?: number }>>`:
     - Inspects `ps -eo pid,cmd` for Chromium process flags (`--type=renderer`, `--type=gpu-process`, `--remote-debugging-port`) on non-Chrome processes.
3. **Verification**:
   - Write comprehensive unit tests in `test_electron.ts` covering detection heuristics (`app.asar`, `libffmpeg.so`, process inspection), port forwarder script syntax/Host header rewriting, and Playwright CDP WebSocket URL construction.
   - Hook into `test_agent.ts`.
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm test` (all tests pass with 0 regressions).
   - Run `npx tsx test_e2e_tiers.ts` (all 90 E2E tests pass).

Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m4/handoff.md`.

## 2026-10-13T07:23:46Z
You are the Milestone 4 Implementer (teamwork_preview_worker).
Your dedicated coordination working directory is:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m4

Read your task instructions in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m4/DISPATCH.md
and the authoritative user request in:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md (specifically 2026-10-13T06:09:29Z).

Implement Milestone 4: Remote Electron CDP Bridge & Detection Heuristics in src/electron.ts.
MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A forensic auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run `npx tsc --noEmit`, `npm test`, and `npx tsx test_e2e_tiers.ts`.
Write your handoff report to:
/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m4/handoff.md
When done, notify the orchestrator via send_message.
