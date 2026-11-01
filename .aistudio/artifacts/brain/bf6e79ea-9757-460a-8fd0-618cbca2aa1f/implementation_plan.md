# Implementation Plan: IRCTC Booking & Browser Agent Reliability Fixes

## 1. Root Cause Summary & Objectives
Based on the Telegram bot log analysis (`telegram_messages` for chat `8871070243` on `2026-10-29`) and your preferences, we will resolve all five root causes that disrupted the IRCTC train booking flow:

1. **IRCTC Payment Gateway Session Timeout & PrimeNG Gateway Selection (`browser.ts`, `rules.md`, `agent.ts`)**:
   - **No Extra Pause on IRCTC Payment Screen**: Once the user has requested a train ticket booking or UPI payment, do not pause with `ask_user` on `https://www.irctc.co.in/nget/payment/bkgPaymentOptions` (since IRCTC's `nget` Angular app drops the transaction if the payment screen sits idle).
   - **Default to Razorpay (under Multiple Payment Service) for UPI QR**: On IRCTC's payment page, check `Multiple Payment Service` first and select **Razorpay** (clicking the actual PrimeNG `.ui-radiobutton-box` / `input[type="radio"]` inside the Razorpay option container and verifying `.ui-state-active` before clicking `Pay & Book` once). If Razorpay is unavailable, fall back to **Paytm** or **BHIM/UPI**.
   - **Single-Submission Guard on `Pay & Book`**: Never click `Pay & Book` repeatedly on the same IRCTC `txnId` once payment initiation has started, preventing `"Invalid Request. Transaction Dropped"`.

2. **Prevent `1,048,576` Input Token Limit Crash (`browser.ts`, `messages.ts`, `supabase.ts`)**:
   - **Cap `browser_eval` Return Payloads**: In `BrowserManager.evaluate()` (`/e2b-agent/src/browser.ts`), cap serialized return strings at `12,000` characters so accidental `outerHTML` / `innerText` dumps on SSR pages (like Juspay's 2.18 MB `window.ssr_payload`) never enter the conversation history.
   - **Historical Tool-Result Truncation Guard**: In `normalizeModelMessages()` (`/e2b-agent/src/messages.ts`) and `saveMessage()` (`/e2b-agent/src/supabase.ts`), automatically truncate any `tool-result` text/JSON value exceeding `15,000` characters.
   - **Clean Up Existing 2.1 MB Rows in `telegram_messages`**: Sanitize the two oversized `browser_eval` tool-result rows in Supabase for chat `8871070243` so historical queries never trigger HTTP 400 token overflows.

3. **Support `:has-text(...)` & `:contains(...)` Inside `browser_eval` (`browser.ts`)**:
   - Inject an idempotent `Document.prototype.querySelector` / `Element.prototype.querySelector` / `querySelectorAll` wrapper inside `BrowserManager.evaluate()` that intercepts `:has-text("...")` and `:contains("...")` pseudo-selectors and resolves them via text matching instead of throwing `SyntaxError: '...:has-text(...)' is not a valid selector`.

4. **Purge Stale `"Stop all actions on IRCTC"` Memory Directive & Harden Memory Extraction (`dashboard_store.ts`, `telegram_bot.ts`, `soul.md`)**:
   - Remove the poisoned directive `"- Immediately stop all actions on IRCTC and halt the current booking task."` from `agentMemory` in `.windface-dashboard-store.json`, Supabase (`chat_id = 999998`), and `soul.md`.
   - Add a filter in `appendAgentMemoryFact()` / `updateSoulLiveDirective()` and the mid-task steering classifier so temporary task-cancellation commands (*"stop"*, *"ruk jao"*, *"mat karo"*, *"cancel"*, *"halt"*) only stop the active task and are **never** saved as permanent cross-task rules.

5. **Official IRCTC Default & Strict Current-Request Passenger Details (`rules.md`, `agent.ts`)**:
   - Always use the official IRCTC portal (`https://www.irctc.co.in/nget/train-search`) for Indian Railways bookings unless the user explicitly asks for another site (like ConfirmTkt), avoiding unexpected third-party OTA convenience fees (`₹419` vs `₹305.85`).
   - Strictly bind passenger name, age, gender, and contact phone number from the **current booking prompt** (e.g., `Gyanvi Singh`, `8507979032`) rather than overwriting them with the account holder's default profile name/phone.

---

## 2. Planned File & Database Changes

### A. `/e2b-agent/src/browser.ts`
- **`BrowserManager.evaluate(script)`**:
  - Inject a lightweight helper before evaluating `script` that patches `querySelector` and `querySelectorAll` when a selector contains `:has-text(` or `:contains(`, matching visible/DOM elements whose normalized text includes the target string.
  - Truncate the returned string result to a maximum of `12,000` characters with a clear suffix `...[truncated browser_eval output from N chars]`.
- **`BrowserManager.checkoutAndExtractQr(timeoutMs)`**:
  - Add first-class support for IRCTC (`irctc.co.in/nget/payment/bkgPaymentOptions`) and Razorpay modal/redirect frames:
    - If on IRCTC's payment options screen, automatically select `Multiple Payment Service`, click the PrimeNG radio button (`.ui-radiobutton-box`) for **Razorpay** (or Paytm/BHIM UPI if Razorpay is not present), wait `400ms` for `.ui-state-active`, and click the enabled `Pay & Book` button **once**.
    - Once inside the Razorpay checkout modal/page, select **UPI / QR** (`Show QR` / `UPI QR`) and extract the standalone UPI QR code and deep links.

### B. `/e2b-agent/src/messages.ts` & `/e2b-agent/src/supabase.ts`
- **`normalizeModelMessages()` & `saveMessage()`**:
  - Enforce a `MAX_TOOL_RESULT_CHARS = 15000` cap on `tool-result` outputs both when saving to Supabase and when normalizing loaded messages for the LLM.

### C. `/e2b-agent/src/dashboard_store.ts`, `/e2b-agent/src/agent.ts`, & `/e2b-agent/soul.md`
- **`appendAgentMemoryFact()` & `updateSoulLiveDirective()`**:
  - Reject ephemeral stop/halt/abort directives (e.g. matching `/\b(?:stop\s+all\s+actions|halt\s+the\s+current|immediately\s+stop|ruk\s+jao|mat\s+karo|cancel\s+current)\b/i`) from being persisted into permanent `agentMemory` or `soul.md`.
  - Automatically strip any existing lines matching that stale IRCTC stop directive from stored memory on load/sync.

### D. `/e2b-agent/rules.md` & `/e2b-agent/src/agent.ts`
- Add **Section 11: Indian Railways (IRCTC) Booking & Razorpay UPI Fast-Path Rules**:
  - Always use official `irctc.co.in` unless another platform is explicitly requested by the user.
  - Always use the exact passenger name(s), age, gender, berth preference, and mobile number specified in the current booking request.
  - Do **not** pause with `ask_user` on the IRCTC payment gateway screen (`bkgPaymentOptions`)—immediately select `Multiple Payment Service` -> **Razorpay** (via its `.ui-radiobutton-box`), click `Pay & Book` once, and extract the UPI QR code & payment links before IRCTC's transaction timer expires.

### E. Supabase Data Cleanup (`telegram_messages` & `agent_memory`)
- Truncate the two `>2.1 MB` `browser_eval` tool-result rows in `telegram_messages` for `chat_id = 8871070243`.
- Clean the stale `"Immediately stop all actions on IRCTC"` line from `agent_memory` in Supabase (`chat_id = 999998`) and `.windface-dashboard-store.json`.

---

## 3. Verification Plan
1. Run a one-shot cleanup script to sanitize the two 2.1 MB rows in `telegram_messages` and remove the stale IRCTC halt rule from `agentMemory` in Supabase and `.windface-dashboard-store.json`.
2. Verify TypeScript compilation (`compile_applet`) and restart the service on port 3000.
3. Send a summary notification of the completed IRCTC and browser agent fixes to Telegram chat `8871070243`.
