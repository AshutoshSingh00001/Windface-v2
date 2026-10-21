# Universal Login Persistence & High-Speed Agent Architecture Plan

## Part 1: Universal E2B VM Login Persistence (Every Website, Every Task & Pause)

### Why Login Was Lost Again
1. **Checkpoint Only Ran on the 10-Minute Timer**: When you logged in at `02:42 UTC`, the session was active in Chrome, but because the server stopped/restarted before the 10-minute idle timer fired, `checkpointSessionBeforePause()` never ran to save the new login.
2. **Stale Checkpoint Overwrote Live Cookies**: Because `windface-storage-state.json` still contained the earlier logged-out snapshot (`17:58 UTC`), when the next task started and called `hydrateSessionFromCheckpoint()`, `context.addCookies(checkpoint.cookies)` overwrote Chrome's live cookies with the old logged-out cookies.

### Solution
- **Checkpoint After Every Task Turn AND Before Every Pause**:
  - Call `await browser.checkpointSessionBeforePause()` automatically inside the `finally` block of every task in `telegram_bot.ts` as well as in `startIdleTimeout` and `/stop`. As soon as you log into **any website** (Blinkit, Amazon, Flipkart, Zepto, Gmail, etc.), its cookies, `localStorage`, and `sessionStorage` are immediately persisted to `/home/user/.config/chrome-profile/windface-storage-state.json` on the E2B VM disk.
- **Non-Clobbering Smart Hydration & Auth Protection**:
  - In `hydrateSessionFromCheckpoint()`, inspect `this.context.cookies()` first and **only add cookies that are missing or expired** in the live browser context—never overwrite live session cookies from a running Chrome instance with older checkpoint data.
  - In `checkpointSessionBeforePause()`, protect authenticated `localStorage` entries (such as non-empty `user`, `authKeyITS`, `access_token`, `address`) so an unauthenticated page reload cannot overwrite previously saved credentials with empty `{}` objects.
  - Purge the stale logged-out checkpoint file currently on the sandbox so your next login is cleanly preserved.

---

## Part 2: 3x Faster Agent Execution (<2 Minutes Instead of 5 Minutes)

### 1. Fast DOM Navigation (`domcontentloaded`) & Tracker Blocking (`e2b-agent/src/browser.ts`)
- **Eliminate 30-Second Navigation Hangs**:
  - In `BrowserManager.navigate()`, logs showed `page.goto(url, { waitUntil: 'load', timeout: 30000 })` hanging for **33 seconds** on every navigation because e-commerce sites keep background tracking requests open over the residential proxy.
  - Switch `navigate()` to `waitUntil: 'domcontentloaded'` (15s timeout) followed by a brief `waitForLoadState('networkidle', { timeout: 1000 }).catch(() => {})` settle so navigation completes in **~1.5–2.5 seconds** instead of 33 seconds.
- **Block Heavy Ad & Analytics Trackers**:
  - Attach a context route handler that aborts third-party tracking/telemetry requests (`google-analytics.com`, `googletagmanager.com`, `doubleclick.net`, `connect.facebook.net`, `clarity.ms`, `hotjar.com`, `clevertap.com`, `moengage.com`, `mixpanel.com`, `branch.io`, `appsflyer.com`) while keeping all site functionality, images, and payment gateways (Razorpay, PayU, Juspay, Cloudflare) intact.
- **Fast Main-Frame-First `click()` and `type()`**:
  - Check `page.mainFrame()` first with tighter locator timeouts (`1800ms`) before scanning secondary iframes, cutting failed selector fallback latency in half.

### 2. Remove `browser_eval` Limit for Instant DOM Actions (`e2b-agent/src/agent.ts` & `e2b-agent/src/tools/browser_tools.ts`)
- **Remove the 1-Call Restriction**:
  - Remove `if (call.toolName === 'browser_eval' && browserEvalCalls >= 1)` in `agent.ts` which was rejecting `browser_eval` (`"Browser script limit reached for this task"`) and forcing the agent into slow multi-step clicking loops.
- **Empower Smart DOM Inspection & Direct Interaction**:
  - Update `browser_eval` so the agent can inspect complex SPA widgets, fill multi-box OTP inputs in a single call, or click deeply nested elements (like custom React cart/location items) instantaneously.

### 3. Multi-Action Tool Batching & Zero Redundant Overhead (`e2b-agent/src/agent.ts`, `e2b-agent/src/telegram_bot.ts`, `e2b-agent/rules.md`)
- **Multi-Tool Batching per AI Turn**:
  - Update `BASE_SYSTEM_PROMPT` and `rules.md` to instruct the model to emit **multiple sequential tool calls in a single response** when actions are deterministic (e.g., typing into a search/location input + clicking the matching result, or filling all OTP digits at once, or navigating directly to search URLs like `https://blinkit.com/s/?q=<query>` instead of clicking the search bar first).
- **Remove Duplicate CDP DOM Scans & Blocking Router Overhead**:
  - Reuse the step's initial `stateSummary` for `lastBrowserDomSignature` instead of calling `browser.getStateSummary()` a second time over CDP on every step.
  - Add a fast regex router shortcut in `telegram_bot.ts` for clear action commands (`go to`, `open`, `add`, `search`, `login`, `click`, `buy`, `checkout`, `payment`, `screenshot`) to skip the extra 3–4 second pre-task LLM router call.
