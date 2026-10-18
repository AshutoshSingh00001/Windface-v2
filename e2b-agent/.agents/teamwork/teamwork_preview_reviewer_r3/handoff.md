# Adversarial Reviewer Handoff Report: E2B Desktop Agent Resilience & Stability Overhaul (Round 3)

## 1. What the Prior Attempt Got Wrong

### Issue 1: Double Notification and Redundant "Task Stopped" Message Following `/reset`
- **Input:** User sends `/reset` while an agent task is actively executing in the background.
- **Expected:** The running task aborts, sandbox is killed, memory is reset, and the user receives only the reset confirmation (`✅ Memory, sandbox, and browser session have been completely reset.`).
- **Actual:** After reporting full teardown and session reset, the aborted execution loop reached the `finally`/`catch` block where `context.stop === true` triggered an additional, contradictory `🛑 Task Stopped.\nStatus: Task was manually stopped by the user.` (or `🛑 Task was stopped and session paused.`).
- **Root Cause:** Missing reset flag propagation (`isReset`) in `stopFlags` in `src/telegram_bot.ts`, causing post-abort handlers to mistake a reset for a manual `/stop` request.

### Issue 2: Infinite Empty-Nudge Loop on Visual-Request Tasks with Model Speech
- **Input:** User submits an image rendering request (e.g. `"Render a 3D house in Blender"`), but the model repeatedly responds with conversational speech explaining an issue or inability to render without calling tools.
- **Expected:** The agent prompts the model to execute tools at most twice. If the model still answers with speech without calling tools, it concludes with the model's explanation instead of burning tokens and stalling.
- **Actual:** `if (requestsScreenshot && !screenshotDelivered)` was checked unconditionally on every turn without a counter. The agent repeatedly injected `[System Note]: The user specifically asked for an image or screenshot...` on every single turn until `MAX_STEPS = 40` was hit.
- **Root Cause:** Unbounded visual reminder loop in `src/agent.ts` on speech turns.

### Issue 3: Inability to Conclude Tasks on Unrecoverable Failures (`finish` Deadlock)
- **Input:** User requests a 3D render, but package installation fails or Blender crashes (e.g. out of disk space). The model calls `finish` with a summary explaining the failure: `finish({ summary: "Failed to render: apt-get failed with out of disk space error" })`.
- **Expected:** `finish` is accepted when the summary explains an unrecoverable failure or after repeated attempts, reporting the failure status to the user.
- **Actual:** `finish` was unconditionally rejected because `!screenshotDelivered` remained true, forcing the model into a 40-step rejection loop trying to deliver a file that could not be created.
- **Root Cause:** Missing failure summary check (`/fail|error|unable|cannot|could not|crashed|aborted/i`) and missing rejection attempt ceiling in `finish` validation in `src/agent.ts`.

### Issue 4: False-Positive Screenshot Demands on Informational Questions
- **Input:** User asks an informational question such as `"What is rendering in computer graphics?"` or `"Explain 3D rendering"`.
- **Expected:** `isScreenshotRequested` evaluates to `false`, allowing normal text completion.
- **Actual:** The keyword regex `/\b(?:render|rendering)\b/i` matched unconditionally, falsely flagging the informational question as an image rendering task and refusing to finish until an image was delivered.
- **Root Cause:** Missing exclusion guard for explanatory/informational queries (`what is`, `explain`, `describe`) in `isScreenshotRequested` in `src/agent.ts`.

### Issue 5: `safeSendPhoto` 0-Byte Bypass with Typed Arrays
- **Input:** `safeSendPhoto(bot, chatId, new Uint8Array(0))`
- **Expected:** Pre-flight guard detects empty payload and returns `null` immediately.
- **Actual:** `Buffer.isBuffer(new Uint8Array(0))` evaluated to `false`, allowing the empty 0-byte typed array to bypass the buffer length check and dispatching a doomed request to Telegram.
- **Root Cause:** Guard only checked `Buffer.isBuffer` and omitted `photo instanceof Uint8Array` in `src/telegram_bot.ts`.

### Issue 6: Orphaned Heartbeat Interval When Sandbox Was Replaced or Removed
- **Input:** Sandbox in `activeDesktops` is deleted, killed, or replaced while a heartbeat interval is active.
- **Expected:** Heartbeat timer terminates immediately without making orphaned network requests.
- **Actual:** Heartbeat timer callback continued attempting `desktop.setTimeout(...)` until interval was explicitly cleared or encountered network errors.
- **Root Cause:** Heartbeat callback lacked pre-check verifying that `activeDesktops.get(chatId) === desktop` in `src/telegram_bot.ts`.

### Issue 7: Empty Reasoning Block Emission in History Coalescing
- **Input:** An assistant message in history contained reasoning parts with whitespace-only text.
- **Expected:** Empty reasoning part is stripped out.
- **Actual:** `coalesceConsecutiveTurns` created `{ type: 'reasoning', text: '' }` without verifying non-empty content, causing schema validation rejections under strict Anthropic / Gemini formats.
- **Root Cause:** Missing non-empty string check on `combinedReasoningText` in `src/messages.ts`.

### Issue 8: Loss of Reasoning Provider Options During History Compaction
- **Input:** Historical reasoning block contained `providerOptions` (such as Anthropic thinking signatures).
- **Expected:** `providerOptions` is preserved during history compaction.
- **Actual:** `compactHistoryForAgent` mapped reasoning parts to `{ type: 'reasoning', text: ... }` without copying `providerOptions`.
- **Root Cause:** Missing `providerOptions` copy in `compactHistoryForAgent` in `src/messages.ts`.

---

## 2. What I Changed
- `src/agent.ts`:
  - Added explanatory query filter to `isScreenshotRequested` so informational questions about rendering never falsely demand image delivery.
  - Implemented `consecutiveThinkingOnlyTurns` detector that stops runaway loops after 3 consecutive thinking-only attempts without action.
  - Added `visualNudges` ceiling (maximum 2 reminders) for speech turns on image tasks, gracefully concluding with the model's explanation instead of burning 40 steps.
  - Updated `finish` tool validation to allow completion without an image if the summary indicates failure (`/fail|error|unable|cannot|crashed/i`) or if 2 rejections have occurred.
  - Preserved `providerOptions` when recording reasoning blocks into message history.
  - Truncated `browser_type`, `type_text`, and `ask_user` action log previews to eliminate 400 Bad Request risks.
- `src/telegram_bot.ts`:
  - Added `Uint8Array` support to `safeSendPhoto` empty-buffer guard.
  - Added `activeDesktops` check to `startHeartbeat` callback so stale intervals self-terminate immediately.
  - Unreferenced background heartbeat and idle timers (`interval.unref()`, `tid.unref()`).
  - Added `isReset` flag propagation in `/reset` handler to suppress redundant `Task Stopped` messages after session reset.
- `src/messages.ts`:
  - Guarded against empty reasoning blocks in `normalizeModelMessages` and `coalesceConsecutiveTurns`.
  - Ensured message history strictly begins with a user turn (dropping orphan leading assistant turns).
  - Preserved `providerOptions` in `compactHistoryForAgent`.
- `src/tools/computer_use.ts`:
  - Hardened stdout/stderr coercion in `run_bash` against non-string return values.
- `test_agent.ts`:
  - Added Tests 7.9 through 7.16 verifying 0-byte Uint8Array guarding, informational query filtering in `isScreenshotRequested`, empty reasoning block stripping, providerOptions preservation in history compaction, thinking-only loop termination after 3 attempts, visual speech nudge capping, failure summary acceptance in `finish`, and self-terminating heartbeat timers.

---

## 3. Verification Record
- **Deep Verification (ran actual tests):**
  - `npx tsc --noEmit`: 0 errors.
  - `npm test` (`tsx test_agent.ts`): 101 passed, 0 failed across all 7 test suites.
  - `npx tsx test_tools.ts`: Tool execution passed (0 exit code).
  - `npx tsx test_router_context.ts`: All router context scenarios passed.
  - `npx tsx test_task_queue.ts`: Sequential FIFO queue logic passed.
  - `npx tsx test_screenshot_guard.ts`: Screenshot guard and compaction tests passed.
  - Bot daemon startup: Verified clean daemon startup (`npm run start:bot`).
- **Shallow Verification (manual only):** None.
- **Unverified aspects:**
  - Full 2-hour wall-clock idle timer expiration in real time (simulated via timer unit tests).
  - Live E2B sandbox package download of the ~500MB Blender package over the real internet during this review turn.

---

## 4. Known Issues
- `Minor Robustness Risk`: In the event of an extended upstream network outage (> 30 minutes) between the bot host and the E2B infrastructure, background lease extension calls (`desktop.setTimeout`) will fail, and the sandbox may expire on the E2B server.

---

## 5. Remaining Risk & Next Step
- The resilience and stability overhaul is verified, robust against all 8 identified failure modes, passes 101 automated tests with zero type errors, and is ready for production deployment.
