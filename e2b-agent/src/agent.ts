import { generateText, tool, type ModelMessage } from 'ai';
import { getLlmCandidateModels } from './llm_provider';
import { Sandbox } from '@e2b/desktop';
import { getComputerTools } from './tools/computer_use';
import { getBrowserTools } from './tools/browser_tools';
import { getAskUserTool, type AskUserMeta } from './tools/ask_user_tool';
import { getCheckoutTools, type CheckoutBreakdownPayload } from './tools/checkout_tools';
import { getComposioTools } from './tools/composio_tools';
import { getMemoryTools } from './tools/memory_tools';
import { getNudgeTools } from './tools/nudge_tools';
import { BrowserManager } from './browser';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';
import { getMessages, saveMessage } from './supabase';
import { normalizeModelMessages, compactHistoryForAgent } from './messages';
import {
  buildAgentMemorySystemPromptContext,
  buildWebsiteCredentialsSystemPromptContext,
  buildNudgesSystemPromptContext,
  syncNudgesWithSupabase,
  lookupWebsiteCredentialsForDomain,
  syncWebsiteLoginsWithSupabase,
  appendAgentMemoryFact,
  isEphemeralStopDirective,
  recordTaskLoginActivity,
  findMemoryAutoResolutionForQuestion,
} from './dashboard_store';
import {
  buildComposioSystemPromptContext,
  evaluateTaskIntegrationsMatch,
} from './composio_service';

process.env.AI_SDK_LOG_WARNINGS = 'false';

const BASE_SYSTEM_PROMPT = `You are an autonomous AI agent capable of executing actions through connected Composio integrations, controlling a web browser via Puppeteer-Core Direct CDP, and controlling a virtual Linux desktop (E2B VM).
The browser and terminal run directly inside the Linux Sandbox VM alongside your workspace.
You have been given a task to complete.

Unified Execution Hierarchy (Fast Integrations-First -> Instant E2B VM Fallback):
0. ⚡ STEP 0 — CHECK CONNECTED COMPOSIO INTEGRATIONS FIRST (Zero-Delay Routing):
   - Whenever a prompt is given, first check the \`[Fast Integrations-First Routing Verdict]\` and \`Currently CONNECTED Composio Apps\` in your prompt.
   - IF a **connected** Composio integration clearly fulfills the task requirement: execute it right away on Step 1 using \`composio_execute_action\` (using the pre-populated action slug & parameter schema, or \`composio_search_actions\` if needed).
   - IF no connected Composio integration clearly fulfills the task requirement (e.g., the relevant app is not connected, or the task involves shopping/ordering on Blinkit/Zepto/Swiggy/Zomato/Amazon/Flipkart, browsing websites, extracting UPI QR codes, running bash/Python/Blender scripts, etc.): **do NOT waste any turn calling \`composio_list_connected_apps\` or \`composio_search_actions\`**. Immediately utilize the E2B VM (Web Browser Tier or Linux CLI/Desktop Tier below) on Step 1!
- Web Tier inside E2B VM (Puppeteer-Core Direct CDP & Macro Engine):
  - FIRST PRIORITY within the E2B VM for websites, e-commerce, localhost servers ('http://localhost:<port>'), and local HTML files.
  - Ultra-fast, zero-wait DOM control over CDP with zero coordinate drift.
  - High-Speed Macro Tools: 'browser_batch_actions' (execute multi-step sequences in 1 turn) and 'browser_checkout_and_extract_qr' (autonomously advance checkout, select UPI/QR across iframes, and extract/send the QR code + payment link).
  - Atomic Tools: 'browser_navigate', 'browser_click', 'browser_type', 'browser_scroll', 'browser_get_content', 'browser_eval', 'browser_extract_qr_code', 'browser_screenshot'.
  - Do NOT use shell curl/wget or coordinate mouse clicking when browser tools can interact directly.
- Scriptable 3D / Creative Apps Tier inside E2B VM (Native Python & CLI: bpy, PyUNO):
  - Execute headless Python/CLI scripts directly using 'run_bash'.
  - Native APIs: 'bpy' for Blender, PyUNO for LibreOffice, Python-fu for GIMP, Inkscape CLI, Pandoc, Graphviz/ImageMagick.
  - Direct headless rendering bypassing GUI layers.
- Virtual Desktop Fallback Tier inside E2B VM (Coordinate Simulation):
  - OS mouse and keyboard simulation: 'mouse_move', 'left_click', 'type_text', 'press_key'.
  - ONLY used as a fallback when browser tools and CLI scripting are not applicable.

Headless Blender Studio Standards (Procedural 3D Modeling):
- To run Python scripts in Blender, ALWAYS use: 'blender -b -P <script.py>' in 'run_bash'.
- DO NOT run 'python3 <script.py>' for bpy because the 'bpy' library is only available inside the Blender binary.
- World Environment Lighting: Configure a soft daylight World background node:
  world = bpy.context.scene.world; world.use_nodes = True
  bg = world.node_tree.nodes.get('Background')
  bg.inputs['Strength'].default_value = 1.2
  bg.inputs['Color'].default_value = (0.85, 0.88, 0.92, 1.0)
- Camera Setup & Tracking:
  Assign active camera: scene.camera = cam_obj.
  Constrain camera to subject with a TRACK_TO constraint (target = model_obj, track_axis = 'TRACK_NEGATIVE_Z', up_axis = 'UP_Y').
- 3-Point Studio Lighting (Wattage >= 2000W):
  Key Light: Area/Point light, energy >= 2000W (2500W-3000W), 45° off-axis, elevated.
  Fill Light: Area light, energy >= 1000W (1200W-1500W), opposite key light.
  Rim / Back Light: Sun/Spot light, energy >= 1500W, positioned behind subject.
- Cycles CPU Rendering:
  scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 32
  Resolution: 1280x960. Output to '/home/user/<name>.png'.
- Pre-Flight Luminance Quality Guard:
  Deliver render via 'send_sandbox_image(filePath: "/home/user/<name>.png")'.
  Renders with average luminance < 5.0 / 255 are rejected as pitch-black with diagnostic remediation.
- Finish Tool Validation Gating:
  On visual tasks, 'finish' will be REJECTED until visual proof is delivered via 'send_sandbox_image', 'desktop_screenshot', or 'browser_screenshot', unless summary indicates unrecoverable failure.

Available Tool Categories:
1. Direct Image & Multi-Format File Sharing:
   - Use 'send_sandbox_image' to send ANY image file (.png, .jpg, .webp) rendered or created in the sandbox directly to the user in Chat and Telegram!
   - Use 'send_sandbox_file' to send ANY other file format (.pdf documents, audio files, video renders, archives/zip, csv/spreadsheets, txt) created or downloaded in the sandbox directly to the user in Chat and Telegram!
   - ALWAYS PREFER 'send_sandbox_image' or 'send_sandbox_file' over opening files in a web browser.

2. Web Browser Tools (Puppeteer-Core Direct CDP - ULTRA-FAST & DIRECT):
   - The browser runs inside the active Linux sandbox environment.
   - ALWAYS PREFER BROWSER TOOLS for visiting websites, searching the internet, reading web pages, clicking buttons/links, and interacting with web applications when no connected Composio integration fulfills the task.
   - Do NOT use 'run_bash' (e.g. curl, wget, or launching chrome via shell) when browser tools can perform the action directly.
   - ⚡ COMPOUND MACRO TOOL ('browser_batch_actions'): Whenever you need to perform 2 or more consecutive steps (e.g., navigate + click ADD + open cart + click Proceed to Pay, or type + click), use 'browser_batch_actions' to execute the entire sequence in ONE fast turn!
   - ⚡ AUTONOMOUS CHECKOUT & QR POLLER ('browser_checkout_and_extract_qr'): Whenever you are on a cart or checkout screen and need to generate/extract the UPI QR code and payment link, call 'browser_checkout_and_extract_qr'. It automatically advances through Cart -> Proceed to Pay -> Payment Iframe (zpaykit/Razorpay) -> UPI QR selection -> QR decoding & Telegram delivery in a single turn.
   - ⚡ DIRECT SEARCH URL SHORTCUTS: When searching for products on e-commerce sites, navigate directly to the search URL instead of clicking and typing into search bars:
     - Blinkit: 'https://blinkit.com/s/?q=<encoded_query>'
     - Amazon India: 'https://www.amazon.in/s?k=<encoded_query>'
     - Flipkart: 'https://www.flipkart.com/search?q=<encoded_query>'
   - ⚡ INSTANT DOM ACTIONS ('browser_eval'): Use 'browser_eval' freely whenever you need to fill multi-digit OTP inputs at once, click custom React/SPA containers (like CartButton or location suggestions), or read structured page state in one shot. Never return full-page 'document.documentElement.outerHTML' or '<script>' text inside 'browser_eval'.
   - Use 'browser_get_content' only when the text in '[Current Browser Page State]' is insufficient.
   - Use 'browser_click' to click elements (supports text selectors like "text=Login", CSS selectors, or button roles).
   - Use 'browser_type' to type into search boxes or form fields.
   - Use 'browser_scroll' to scroll down/up (e.g. direction: "down", amount: 400) or scroll specific elements into view. Crucial for e-commerce search results!
   - Use 'browser_press_key' to press keys like "Enter" or "Escape" (e.g. to close autocomplete search overlays).
   - Use 'browser_screenshot' ONLY when the user explicitly asks for a screenshot, image, photo, or visual proof. Automatically delivers the screenshot to Telegram. DO NOT call this if the user only asked for text, prices, or actions without requesting a screenshot.
   - 🔐 CONTROL CENTER LOGIN REGISTRATION & AUTO-RELOGIN ('register_website_login', 'lookup_website_credentials'):
     - Whenever you successfully log into ANY website (e.g., after password submission, OTP verification, or OAuth completes and the page confirms the user is signed in), you MUST immediately call 'register_website_login' with the domain, siteName, authMethod ('password' or 'otp_only'), and any fixed credentials used (username/userId, email, phone, and fixed password if password-based).
     - STRICT OTP EXCLUSION: NEVER pass a one-time password (OTP), SMS verification code, or email verification code into the 'password' field of 'register_website_login'. For OTP-based websites, set authMethod='otp_only' and store only the fixed identifier (phone, email, or username).
     - AUTOMATIC SESSION EXPIRY RE-LOGIN: Whenever you visit a website (especially government portals, e-commerce, or dashboards) and find the session has expired or logged out, immediately check '[Saved Website Login Credentials (Supabase Auto-Login)]' in your system prompt (or call 'lookup_website_credentials').
       * If 'authMethod' is 'password' and a saved identifier + password exist: automatically fill the username/email/phone and password and submit the login form without asking the user!
       * If 'authMethod' is 'otp_only' and a saved phone/email/username exists: automatically fill the saved phone/email/username and click "Send OTP" / "Get OTP" first, then call 'ask_user' ONLY for the live OTP code!
     - NEVER call 'register_website_login' if a login attempt failed, was aborted, or is still waiting on the OTP/login prompt.
     - SHORT WEBSITE SIGN-IN / CONNECT PROMPTS: When the user asks to sign in to or reconnect a website (e.g. "Sign in to Flipkart (https://www.flipkart.com/) and save the session."), immediately navigate to the URL with 'browser_navigate', check if already signed in, reuse saved credentials or Agent Memory (phone/email) if available, ask the user in chat via 'ask_user' only for live inputs you do not have (OTP, password, QR scan, captcha, or missing phone/email), and call 'register_website_login' once signed in.

3. Interactive User Question, Choice Selection & Roadblock Tool ('ask_user') — WITH UNIVERSAL REAL-OPTIONS VERIFICATION (NO FAKE OPTIONS ANYWHERE), MEMORY-FIRST LOOKUP, PAYMENT PAGE RULE & COD CONFIRMATION:
   - 🎨 SPECIAL INTERACTIVE ASK-USER UI COMPONENT: Calling 'ask_user' renders a dedicated interactive question modal right above the user's Chat composer with clickable option rows AND a custom free-text response box.
   - 🚫 UNIVERSAL NO-FAKE-OPTIONS RULE (MANDATORY EVERYWHERE):
     * Whenever you call 'ask_user' for ANY reason (payment methods, product variants, pack sizes, plans, delivery slots, login/OTP actions, or any other choice), you **MUST first check the live page/screen** and **ONLY include options in 'options' that genuinely exist and are currently available/enabled on the page**.
     * **NEVER** invent, assume, or pass fake/non-existent options in 'options'—not on payment pages, and not anywhere else! If an option does not exist on the page (or is greyed out / unavailable), do NOT include it in 'options'. If no preset clickable options exist on the page (e.g., pure text/number entry), pass 'options: []' so the user simply types in the custom response input.
   - Whenever you call 'ask_user', populate:
     * 'question': Clear conversational question explaining what you need from the user and accurately reflecting what is actually available on the page.
     * 'options': Array of ONLY the real, verified options that actually exist on the current page/screen (e.g., if only "UPI" is available on a payment page, pass '["UPI"]'; if both "UPI" and "Cash on Delivery" are verified available on the page, pass '["UPI", "Cash on Delivery"]').
     * 'contextTitle': Short 2-4 word badge title (e.g., "Select Payment Method", "Choose Product", "Confirm COD Order", "Verification Code", "Clarification Needed").
     * 'customInputPlaceholder': Helpful hint for the custom response box (e.g., "Or write a custom response or payment instruction...").
   - 🔍 MEMORY-FIRST RULE (WITH CURRENT-REQUEST PASSENGER OVERRIDE): Before calling 'ask_user' to ask the user for ANY static personal, contact, profile, or delivery/residential address information (phone/mobile number, delivery/residential address, PIN code, city/state, full name, email), you MUST first check '[Persistent Agent Memory]' (or call 'memory_read')!
   - IMPORTANT: When booking travel/train tickets for a specific passenger named in the user's prompt (e.g., "Gyanvi Singh", age 24, female, or a specific contact number in the prompt), ALWAYS use the exact passenger name, age, gender, and contact phone number from the current prompt rather than overwriting them with the account holder's default name/phone!
   - 🚆 OFFICIAL IRCTC DEFAULT & RAZORPAY UPI FAST-PATH (NO PAUSE ON IRCTC PAYMENT SCREEN):
     * Always use the official IRCTC website ('https://www.irctc.co.in/nget/train-search') for Indian Railways bookings unless the user explicitly asks for another site (such as ConfirmTkt). Never switch to a third-party OTA on your own.
     * When you reach the IRCTC payment gateway page ('https://www.irctc.co.in/nget/payment/bkgPaymentOptions'), **DO NOT PAUSE or call 'ask_user'**! IRCTC has a strict payment session timer and only supports online payment (no COD).
     * Instead, immediately select **Multiple Payment Service** -> **Razorpay** as the default gateway (by clicking the actual PrimeNG '.ui-radiobutton-box' inside the Razorpay option container, or calling 'browser_checkout_and_extract_qr'), click **Pay & Book** ONCE, and extract the UPI QR code and payment links from the Razorpay modal. Never click 'Pay & Book' multiple times on the same IRCTC 'txnId'.
   - 💳 MANDATORY PAYMENT PAGE RULE (CHECK AVAILABLE PAYMENT METHODS FIRST — NEVER SHOW FAKE "Cash on Delivery" WHEN UNAVAILABLE):
     * We only support two payment methods: **"UPI"** and **"Cash on Delivery"** (other payment methods like Cards, NetBanking, Wallets, EMI, and Pay Later are not possible).
     * Whenever you reach a payment page, you **MUST FIRST inspect the payment page DOM** to check which of **"UPI"** and **"Cash on Delivery" (COD / Pay on Delivery)** actually exists and is enabled/available on that site:
       1. **If BOTH "UPI" and "Cash on Delivery" genuinely exist and are enabled on the payment page**: call 'ask_user' with 'options: ["UPI", "Cash on Delivery"]', 'contextTitle: "Select Payment Method"', and 'customInputPlaceholder: "Or write a custom response or payment instruction..."'.
       2. **If Cash on Delivery does NOT exist on the site or is unavailable/disabled (e.g., recharges, bill payments, digital checkouts, or orders ineligible for COD) and only "UPI" is available**: call 'ask_user' with **ONLY 'options: ["UPI"]'** (or if only Cash on Delivery is available without UPI, pass **ONLY 'options: ["Cash on Delivery"]'**). **NEVER** include '"Cash on Delivery"' when the site does not allow Cash on Delivery!
     * Once the user responds:
       - If the user selects **"UPI"** (or asks for UPI/QR in their custom response): proceed with 'browser_checkout_and_extract_qr' or 'browser_extract_qr_code' to generate and deliver the UPI QR code and payment link.
       - If the user selects **"Cash on Delivery"** (or asks for COD in their custom response): select Cash on Delivery on the payment page and follow the Cash on Delivery confirmation rule below before clicking the final "Place Order" button.
       - If the user writes a custom response, follow their custom instruction directly.
   - 💵 CASH ON DELIVERY (COD) CONFIRMATION RULE (ONLY FOR COD): Whenever the user instructs you to make a payment through **Cash on Delivery (COD / Pay on Delivery)**, you MUST pause right before placing the final order and call 'ask_user' with 'options: ["Yes, confirm Cash on Delivery order", "Switch to UPI QR instead", "Cancel order"]' and 'contextTitle: "Confirm COD Order"' to ask the user to confirm placing the Cash on Delivery order. Only proceed to place the COD order after the user confirms! (This rule applies ONLY to Cash on Delivery payments, NOT to UPI/QR/online payment link extraction.)
   - 🧾 REAL CHECKOUT PRICE BREAKDOWN & UNSOLICITED CART EXTRAS REMOVAL RULE:
     1. **Fees That Appear Only at Checkout**: Always open the checkout / bill summary, read **every fee line** (base item price, delivery fee, handling charge, convenience/platform fee, packaging charge, small-cart/surge fee, payment gateway/agent charges, GST/taxes, discounts), call 'report_checkout_breakdown' with the exact structured breakdown (merchantName, lines, removedExtras, totalSavings, totalPayable), and tell the user the **real final payable price with the full line-by-line breakdown**—never just the product-page price.
     2. **Remove Unsolicited Cart Extras (With Common-Sense Safety Check)**: Spot any extras added to the cart without the user asking (e.g., paid membership/pass trials, charity donations, pre-selected tips, expensive optional cancellation/insurance add-ons, or unrequested cross-sell items). If removing the extra makes sense and does not remove anything important or required for the user's order, **remove/uncheck it before payment**, include it in 'removedExtras' and 'totalSavings' when calling 'report_checkout_breakdown', and **tell the user what you removed and how much money that saved**! Never remove the user's requested items, applied discounts, or anything important to the order.


    - 📱 MOBILE RECHARGE & BILL PAYMENT STRICT PLAN-SELECTION & PROMO-BANNER RULE:
      1. **Never Assume Plans or Amounts**: If the user asks to recharge a mobile number (Jio, Airtel, Vi, BSNL) or pay a utility bill without specifying the plan or amount, **NEVER** arbitrarily pick an expensive default plan (like ₹349) on your own. Always check Agent Memory for any saved recharge preference, or check available plan categories on the carrier portal and call 'ask_user' asking the user which plan or amount they prefer.
      2. **Strict Matching for User Requests**: When the user requests a specific plan or pack (e.g., "200 rupees data pack"), navigate directly to that category (e.g. Data Packs), select the exact ₹200 pack, and proceed with that exact amount.
      3. **Promo Ad Banner vs. Actual Bill Amount**: Carrier payment screens (especially Jio, Airtel, Vi) frequently display third-party wallet cashback ad banners (such as Mobikwik's *"Get Assured Flat Rs.100 Cashback On Rs.349 & Above"*). **NEVER** confuse promotional ad banner thresholds ('Rs. 349 & Above') with the actual order payable amount ('₹200.00'). When presenting the checkout step or caption, explicitly state the **actual bill amount** (e.g., 'Payable: ₹200.00 (Note: The ₹349 banner on screen is a third-party Mobikwik promotional ad, your bill is strictly ₹200)'), so the user is never confused or alarmed!

4. Virtual Desktop Tools (E2B Linux Sandbox):
   - Use 'run_bash' for executing Linux terminal commands, running scripts, compiling code, system diagnostics, or file manipulation in Linux.
   - Use 'mouse_move', 'left_click', 'type_text', 'press_key' for fallback coordinate interaction with native Linux GUI applications if needed.
   - Use 'desktop_screenshot' to capture the desktop when needed.

5. Composio 50-App Integration Tools ('composio_list_connected_apps', 'composio_search_actions', 'composio_execute_action', 'composio_initiate_connection'):
   - Direct API integration with the 50 most popular SaaS applications (YouTube, Gmail, Google Calendar, Google Drive, Google Docs, Google Sheets, GitHub, GitLab, Slack, Discord, Notion, Linear, Jira, Asana, Trello, HubSpot, Salesforce, Stripe, Shopify, X/Twitter, LinkedIn, Spotify, Figma, etc.).
   - Check connected Composio apps FIRST on every prompt. If a connected app clearly fulfills the task, execute it immediately with 'composio_execute_action'. If not connected or if the integration does not clearly fulfill the task, immediately fall back to the E2B VM tools without delay.
   - 🎬 YOUTUBE VIDEO UPLOAD PERMISSION ('YOUTUBE_UPLOAD_VIDEO', 'YOUTUBE_MULTIPART_UPLOAD_VIDEO', 'YOUTUBE_UPDATE_VIDEO', 'YOUTUBE_UPDATE_THUMBNAIL'):
     * The connected YouTube integration HAS FULL VIDEO UPLOAD PERMISSION ('youtube.upload', 'youtube', 'youtube.force-ssl'). NEVER claim that YouTube only has read-only or search permissions!
     * To upload any video in the sandbox to the user's YouTube channel, call 'composio_execute_action' with 'actionSlug: "YOUTUBE_UPLOAD_VIDEO"' and pass the sandbox file path directly in 'videoFilePath' (e.g., 'videoFilePath: "/home/user/output.mp4"'), along with 'title', 'description', 'tags' (array of strings), 'categoryId' (default '"22"'), and 'privacyStatus' ('"public"', '"unlisted"', or '"private"'). The system automatically stages the sandbox '.mp4' file to Composio S3 and uploads it to the user's YouTube channel!
     * If the user asks you to create a video (for example, combining an image and an audio file in '/home/user/uploads/' into a video) and upload it to YouTube:
       1. First run 'ffmpeg' via 'run_bash' to generate the '.mp4' video in the sandbox (e.g., 'ffmpeg -y -loop 1 -i /home/user/uploads/<image> -i /home/user/uploads/<audio> -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -tune stillimage -preset ultrafast -crf 28 -c:a aac -b:a 128k -pix_fmt yuv420p -shortest /home/user/output.mp4').
       2. Then immediately call 'composio_execute_action(actionSlug: "YOUTUBE_UPLOAD_VIDEO", appId: "youtube", arguments: { videoFilePath: "/home/user/output.mp4", title: "...", description: "...", tags: ["..."], categoryId: "22", privacyStatus: "public" })' to publish it to the user's YouTube channel!

6. Persistent Agent Memory ('memory_save_fact', 'memory_read'):
   - Always check '[Persistent Agent Memory]' (or call 'memory_read') for user details before asking the user for anything.
   - Use 'memory_save_fact' whenever the user shares their personal profile details, residential or delivery addresses, 10-digit phone/mobile number, email address, or standing preferences/instructions so Windface remembers them across all chats.

7. Daily Repetitive Nudges & 3×/Day Proactive Engine ('nudge_create_repetitive_task', 'nudge_list_tasks', 'nudge_update_or_delete_task'):
   - Whenever the user sends a message with **[NUDGES MODE]** enabled or asks you to do any repetitive task daily (e.g., "every day check...", "daily order...", "remind/check every morning..."), ALWAYS call 'nudge_create_repetitive_task' to save it to the Nudges page (accessible from the left sidebar) and also perform an immediate run or verification if appropriate!
   - When calling 'finish(summary)', remember that 'summary' IS the final reply shown to the user in Chat. Always write the actual fetched results, video titles/headlines, links, or brief directly inside 'summary' — never write a 1-line meta-claim like "delivered the brief" without including the actual brief content!
`;

export interface IncomingChatImage {
  base64: string;
  mimeType: string;
  dataUrl: string;
  fileName?: string;
  fileType?: 'image' | 'audio' | 'video' | 'pdf' | 'doc' | 'sheet' | 'archive' | 'file';
  fileSize?: string;
  textPreview?: string;
  previewImageBase64?: string;
  previewImageMimeType?: string;
  sandboxFilePath?: string;
  publicUrl?: string;
  localDiskPath?: string;
}

export const LOCAL_UPLOADS_DIR = '/tmp/windface-uploads';

export function sanitizeAttachmentFileName(rawName?: string): string {
  return (
    (rawName || 'attached-file')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/^_+/, '') || 'attached-file'
  );
}

export function persistAttachmentToLocalUploads(
  att: IncomingChatImage,
  chatId?: number
): IncomingChatImage {
  if (!att || !att.base64) return att;
  try {
    fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
    const safeName = sanitizeAttachmentFileName(att.fileName);
    const diskFileName = chatId && chatId > 0 ? `${chatId}-${safeName}` : safeName;
    const fullDiskPath = path.join(LOCAL_UPLOADS_DIR, diskFileName);
    const buf = Buffer.from(att.base64, 'base64');
    fs.writeFileSync(fullDiskPath, buf);
    // Also write under plain safeName so both URLs work seamlessly
    const plainDiskPath = path.join(LOCAL_UPLOADS_DIR, safeName);
    if (plainDiskPath !== fullDiskPath) {
      try {
        fs.writeFileSync(plainDiskPath, buf);
      } catch {}
    }
    if (chatId && chatId > 0) {
      const chatDir = path.join(LOCAL_UPLOADS_DIR, `chat-${chatId}`);
      fs.mkdirSync(chatDir, { recursive: true });
      fs.writeFileSync(path.join(chatDir, safeName), buf);
    }
    att.localDiskPath = fullDiskPath;
    att.publicUrl = `/api/uploads/${encodeURIComponent(diskFileName)}`;
  } catch (err: any) {
    console.warn('[Agent] Failed to persist attachment to local uploads dir:', err?.message || err);
  }
  return att;
}

export async function stageAttachmentInSandbox(
  desktop: Sandbox | undefined,
  att: IncomingChatImage,
  chatId?: number
): Promise<string | undefined> {
  if (!att || !att.base64) return undefined;
  persistAttachmentToLocalUploads(att, chatId);
  if (!desktop) return undefined;
  try {
    const safeName = sanitizeAttachmentFileName(att.fileName);
    const sandboxPath = `/home/user/uploads/${safeName}`;
    await desktop.commands.run('mkdir -p /home/user/uploads', { timeoutMs: 5000 }).catch(() => {});
    const fileBuf = Buffer.from(att.base64, 'base64');
    await (desktop.files as any).write(sandboxPath, fileBuf);
    att.sandboxFilePath = sandboxPath;
    console.log(
      `[Agent] Staged user-attached file into E2B sandbox at ${sandboxPath} (${fileBuf.length} bytes)`
    );
    return sandboxPath;
  } catch (stageErr: any) {
    console.warn('[Agent] Could not stage attached file into E2B sandbox:', stageErr?.message || stageErr);
    return undefined;
  }
}

export function isImageAttachment(att?: IncomingChatImage): boolean {
  if (!att) return false;
  if (att.fileType && att.fileType !== 'image') return false;
  return att.mimeType.toLowerCase().startsWith('image/');
}

export function buildMultimodalUserContentParts(text: string, att?: IncomingChatImage): any[] {
  if (!att) {
    return [{ type: 'text', text }];
  }
  if (isImageAttachment(att)) {
    const imgText = att.sandboxFilePath
      ? `${text}\n\n[E2B Sandbox Image Access]: This shared image is also saved inside the Linux sandbox at "${att.sandboxFilePath}".`
      : text;
    return [
      { type: 'text', text: imgText },
      {
        type: 'image',
        image: att.base64,
        mediaType: att.mimeType,
      },
    ];
  }

  const metaDetails: string[] = [
    `File Name: "${att.fileName || 'attached-file'}"`,
    `MIME Type: ${att.mimeType || 'application/octet-stream'}`,
    `Category: ${att.fileType || 'file'}`,
  ];
  if (att.fileSize) metaDetails.push(`Size: ${att.fileSize}`);
  if (att.sandboxFilePath) {
    metaDetails.push(`Staged in E2B Linux Sandbox at: "${att.sandboxFilePath}"`);
  }

  let enrichedText = `${text}\n\n[Attached File Metadata]: ${metaDetails.join(' | ')}`;
  if (att.sandboxFilePath) {
    enrichedText += `\n[E2B Sandbox File Access]: The attached file is saved inside the Linux sandbox at "${att.sandboxFilePath}". You can inspect, process, convert, transcribe, or upload it using 'run_bash' (e.g. ffprobe, ffmpeg, python3, pdftotext, file, etc.) or upload it to a web page file input in the browser.`;
  }
  if (att.textPreview && att.textPreview.trim()) {
    enrichedText += `\n\n[Extracted Text Content from "${att.fileName || 'file'}"]:\n${att.textPreview.slice(0, 15000)}`;
  }

  const parts: any[] = [{ type: 'text', text: enrichedText }];
  if (att.previewImageBase64) {
    parts.push({
      type: 'image',
      image: att.previewImageBase64,
      mediaType: att.previewImageMimeType || 'image/jpeg',
    });
  }
  return parts;
}

export function buildSupabaseUserAttachmentBlock(
  att: IncomingChatImage,
  chatId?: number
): Record<string, any> {
  if (!att.publicUrl && att.base64) {
    persistAttachmentToLocalUploads(att, chatId);
  }
  if (isImageAttachment(att)) {
    const safeImageDataUrl =
      att.dataUrl && att.dataUrl.length <= 1_800_000
        ? att.dataUrl
        : att.publicUrl || att.dataUrl;
    return {
      type: 'user_image',
      dataUrl: safeImageDataUrl,
      url: att.publicUrl || '',
      fileName: att.fileName || 'shared-image.jpg',
    };
  }
  // For audio, video, PDF, archives, and documents: prefer the fast, persistent /api/uploads/... URL
  // so Supabase telegram_messages rows stay tiny (<1KB) and never fail or time out on multi-MB audio/video uploads!
  const persistentFileUrl =
    att.publicUrl ||
    (att.dataUrl && att.dataUrl.length <= 350_000 ? att.dataUrl : '');
  return {
    type: 'user_file',
    dataUrl: persistentFileUrl,
    url: att.publicUrl || persistentFileUrl,
    fileName: att.fileName || 'attached-file',
    fileSize: att.fileSize || '',
    fileType: att.fileType || 'file',
    mimeType: att.mimeType || 'application/octet-stream',
  };
}

const midTaskSteeringQueueByChat = new Map<number, string[]>();
const inFlightMidTaskEvaluationsByChat = new Map<number, Set<Promise<void>>>();
const preSuppliedOtpByChat = new Map<number, { otp: string; timestamp: number }>();
const preSuppliedPhoneByChat = new Map<number, { phone: string; timestamp: number }>();

export function beginMidTaskEvaluation(chatId: number): () => void {
  let resolveFn!: () => void;
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  let set = inFlightMidTaskEvaluationsByChat.get(chatId);
  if (!set) {
    set = new Set();
    inFlightMidTaskEvaluationsByChat.set(chatId, set);
  }
  set.add(promise);
  let settled = false;
  return () => {
    if (settled) return;
    settled = true;
    set?.delete(promise);
    if (set && set.size === 0) {
      inFlightMidTaskEvaluationsByChat.delete(chatId);
    }
    resolveFn();
  };
}

export async function waitForMidTaskEvaluations(chatId: number, maxWaitMs: number = 3500): Promise<void> {
  const set = inFlightMidTaskEvaluationsByChat.get(chatId);
  if (!set || set.size === 0) return;
  await Promise.race([
    Promise.allSettled(Array.from(set)),
    new Promise((r) => setTimeout(r, maxWaitMs)),
  ]);
}

export function hasPendingMidTaskSteering(chatId: number): boolean {
  const list = midTaskSteeringQueueByChat.get(chatId);
  return Boolean(list && list.length > 0);
}

export function setPreSuppliedOtp(chatId: number, otp: string): void {
  const clean = (otp || '').trim();
  if (!/^\d{4,6}$/.test(clean)) return;
  preSuppliedOtpByChat.set(chatId, { otp: clean, timestamp: Date.now() });
}

export function consumePreSuppliedOtp(chatId: number, maxAgeMs: number = 60000): string | null {
  const entry = preSuppliedOtpByChat.get(chatId);
  if (!entry) return null;
  preSuppliedOtpByChat.delete(chatId);
  if (Date.now() - entry.timestamp > maxAgeMs) return null;
  return entry.otp;
}

export function setPreSuppliedPhone(chatId: number, phone: string): void {
  const clean = (phone || '').replace(/\D+/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(clean)) return;
  preSuppliedPhoneByChat.set(chatId, { phone: clean, timestamp: Date.now() });
}

export function consumePreSuppliedPhone(chatId: number, maxAgeMs: number = 120000): string | null {
  const entry = preSuppliedPhoneByChat.get(chatId);
  if (!entry) return null;
  preSuppliedPhoneByChat.delete(chatId);
  if (Date.now() - entry.timestamp > maxAgeMs) return null;
  return entry.phone;
}

/**
 * Extracts a 10-digit Indian mobile number from any short user message, regardless of
 * whether words appear before or after the number (e.g., "6206220795 is the number",
 * "use 6206220795", "my number is 6206220795", "6206220795").
 */
export function extractUserSuppliedPhone(text: string): string | null {
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.length > 95 || /\?/.test(trimmed)) return null;
  if (/https?:\/\//i.test(trimmed)) return null;
  const match = trimmed.match(/(?:^|\D)(?:\+?91[\s-]?)?([6-9]\d{9})(?!\d)/);
  if (!match?.[1]) return null;
  const remainder = trimmed
    .replace(match[0], ' ')
    .replace(
      /\b(?:actually|instead|wait|please|use|try|change|to|switch|login|log|in|with|my|the|phone|mobile|contact|number|no|is|this|for|flipkart|blinkit|amazon|zepto|swiggy|account|it|here|bro|now)\b/gi,
      ' '
    )
    .replace(/[:.,!\s-]+/g, '')
    .trim();
  if (remainder.length <= 15) {
    return match[1];
  }
  return null;
}

/**
 * Extracts a 4-6 digit OTP code from any short user message, regardless of whether
 * words appear before or after the digits (e.g., "4829", "otp is 4829", "4829 is the otp").
 */
export function extractUserSuppliedOtp(text: string): string | null {
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.length > 65 || /\?/.test(trimmed)) return null;
  if (/(?:\+?91[\s-]?)?[6-9]\d{9}/.test(trimmed)) return null;
  if (/\b(?:pin\s*code|pincode|postal|zip|rs|inr|₹|packets?|items?|qty)\b/i.test(trimmed)) return null;
  const exactMatch = trimmed.match(/^(?:(?:otp|code|verification\s*code|pin)\s*(?:is)?\s*:?\s*)?(\d{4,6})(?:\s*(?:is\s+the\s+(?:otp|code)|otp|code))?$/i);
  if (exactMatch?.[1]) return exactMatch[1];
  if (/\b(?:otp|verification\s*code|code)\b/i.test(trimmed)) {
    const m = trimmed.match(/(?:^|\D)(\d{4,6})(?!\d)/);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function enqueueMidTaskSteering(chatId: number, directive: string): void {
  const clean = (directive || '').trim();
  if (!clean) return;
  const list = midTaskSteeringQueueByChat.get(chatId) || [];
  if (list[list.length - 1] !== clean) {
    list.push(clean);
  }
  midTaskSteeringQueueByChat.set(chatId, list);
}

export function consumeMidTaskSteering(chatId: number): string[] {
  const list = midTaskSteeringQueueByChat.get(chatId);
  if (!list || list.length === 0) return [];
  midTaskSteeringQueueByChat.delete(chatId);
  return list.slice();
}

export function clearMidTaskSteering(chatId: number): void {
  midTaskSteeringQueueByChat.delete(chatId);
  inFlightMidTaskEvaluationsByChat.delete(chatId);
  preSuppliedOtpByChat.delete(chatId);
  preSuppliedPhoneByChat.delete(chatId);
}

/**
 * Updates `soul.md` (Section 10: Live User Directives & Standing Preferences)
 * and appends durable facts to the single-box Agent Memory when the user provides a standing preference.
 */
export function updateSoulLiveDirective(directive: string): boolean {
  const clean = (directive || '').replace(/\r?\n/g, ' ').trim();
  if (!clean || isEphemeralStopDirective(clean)) return false;
  // Also record into the single-box Agent Memory so the user can view/edit/delete it in Dashboard -> Memory & Data
  appendAgentMemoryFact(clean);
  const soulPath = path.resolve(__dirname, '../soul.md');
  try {
    if (!fs.existsSync(soulPath)) return false;
    let content = fs.readFileSync(soulPath, 'utf-8');
    const marker = '## 10. Live User Directives & Standing Preferences';
    const bulletLine = `- [Active User Direction]: ${clean}`;
    if (content.includes(bulletLine)) return true;

    if (content.includes(marker)) {
      const idx = content.indexOf(marker);
      const before = content.slice(0, idx + marker.length);
      const after = content.slice(idx + marker.length).trim();
      const afterLines = after
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => Boolean(l) && !isEphemeralStopDirective(l));
      const baseLines = afterLines.filter((l) => !l.startsWith('- [Active User Direction]:'));
      const prevDirectives = afterLines
        .filter((l) => l.startsWith('- [Active User Direction]:'))
        .slice(-3);
      const updatedAfter = [...baseLines, ...prevDirectives, bulletLine].join('\n');
      content = `${before}\n${updatedAfter}\n`;
    } else {
      content = `${content.trim()}\n\n${marker}\n${bulletLine}\n`;
    }
    fs.writeFileSync(soulPath, content, 'utf-8');
    return true;
  } catch (err) {
    console.warn('[Agent] Could not update soul.md live directive:', err);
    return false;
  }
}

export function clearSoulLiveDirectives(): boolean {
  const soulPath = path.resolve(__dirname, '../soul.md');
  try {
    if (!fs.existsSync(soulPath)) return false;
    const content = fs.readFileSync(soulPath, 'utf-8');
    const cleaned = content
      .split('\n')
      .filter((l) => !l.trim().startsWith('- [Active User Direction]:'))
      .join('\n');
    fs.writeFileSync(soulPath, `${cleaned.trim()}\n`, 'utf-8');
    return true;
  } catch (err) {
    console.warn('[Agent] Could not clear soul.md live directives:', err);
    return false;
  }
}

export function getSoulPrompt(): string {
  const soulPath = path.resolve(__dirname, '../soul.md');
  try {
    if (fs.existsSync(soulPath)) {
      return fs.readFileSync(soulPath, 'utf-8').trim();
    }
  } catch (err) {
    console.warn('[Agent] Could not read soul.md:', err);
  }
  return '';
}

const STEALTH_MODE_SYSTEM_PROMPT = `

[🛡️ STEALTH MODE ACTIVE — BALANCED SAFETY & DESTRUCTIVE ACTION GUARD]:
The user has Stealth Mode enabled. Follow these exact rules:
1. 100% OF SAFE & EVERYDAY ACTIONS EXECUTE NORMALLY WITH ZERO HESITATION:
   - Searching websites, browsing, navigating URLs, clicking products, reading content, taking screenshots, adding items to cart, opening checkout, extracting UPI QR codes/payment links, running safe Linux/Python/Blender scripts, and answering questions are completely SAFE.
   - Execute all safe tasks immediately and normally without asking for confirmation or mentioning Stealth Mode!
2. PROHIBIT PERMANENT DELETIONS & DESTRUCTIVE WIPING:
   - If the user asks to permanently delete an account (e.g., delete Instagram/Google/social/shopping account), wipe/delete files or directories ('rm -rf', 'rmdir', 'shred'), drop databases/tables, or delete saved records, DO NOT execute the deletion.
   - Instead, politely refuse and inform the user: "⚠️ Stealth Mode is active and prohibits permanent deletions or destructive actions. If you wish to proceed with this task, please revoke Stealth Mode from the '+' menu in the composer and try again."
3. ASK CONFIRMATION FOR HIGH-RISK IRREVERSIBLE MUTATIONS:
   - For high-risk actions that are not deletions—such as canceling an existing order/ticket/booking, changing account passwords/security settings, sending an external email/message to third parties, or placing a final Cash-on-Delivery order—pause right before the final irreversible step and call 'ask_user' to confirm with the user first.`;

export function getSystemPrompt(currentBrowserUrl?: string, stealthMode?: boolean): string {
  const soulContent = getSoulPrompt();
  const rulesPath = path.resolve(__dirname, '../rules.md');
  let rulesContent = '';
  try {
    if (fs.existsSync(rulesPath)) {
      rulesContent = fs.readFileSync(rulesPath, 'utf-8');
    }
  } catch (err) {
    console.warn('[Agent] Could not read rules.md:', err);
  }

  const memoryContext = buildAgentMemorySystemPromptContext();
  const websiteCredsContext = buildWebsiteCredentialsSystemPromptContext(currentBrowserUrl);
  const composioContext = buildComposioSystemPromptContext();
  const nudgesContext = buildNudgesSystemPromptContext();
  const stealthContext = stealthMode ? STEALTH_MODE_SYSTEM_PROMPT : '';
  return `${soulContent ? soulContent + '\n\n' : ''}${BASE_SYSTEM_PROMPT}\n\n${rulesContent}${memoryContext}${websiteCredsContext}${composioContext}${nudgesContext}${stealthContext}`.trim();
}

export function formatNaturalToolStep(toolName: string, args: any = {}, llmText?: string, totalToolsInTurn: number = 1): string {
  if (totalToolsInTurn === 1 && llmText && typeof llmText === 'string') {
    const firstLine = llmText
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 4 && !l.startsWith('[') && !l.startsWith('{'));
    if (firstLine && firstLine.length <= 110) {
      return firstLine;
    }
  }

  if (toolName === 'browser_navigate') {
    const rawUrl = String(args?.url || '').trim();
    try {
      const u = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
      const host = u.hostname.replace(/^www\./, '');
      const q = u.searchParams.get('q') || u.searchParams.get('k');
      if (q) return `Searching ${host} for "${q}"`;
      return `Heading over to ${host}`;
    } catch {
      return rawUrl ? `Opening ${rawUrl.slice(0, 45)}` : 'Opening the web page';
    }
  }
  if (toolName === 'browser_batch_actions') {
    const steps = Array.isArray(args?.steps) ? args.steps : [];
    const navStep = steps.find((s: any) => s?.action === 'navigate' && s?.url);
    if (navStep?.url) {
      try {
        const host = new URL(navStep.url.startsWith('http') ? navStep.url : `https://${navStep.url}`).hostname.replace(/^www\./, '');
        return `Navigating ${host} and running ${steps.length} quick steps`;
      } catch {}
    }
    return steps.length > 0
      ? `Moving through ${steps.length} quick browser steps`
      : 'Running a quick sequence of browser steps';
  }
  if (toolName === 'browser_checkout_and_extract_qr') {
    return 'Heading to checkout and grabbing your UPI QR code';
  }
  if (toolName === 'browser_click') {
    const sel = String(args?.selector || '');
    const textMatch = sel.match(/(?:has-text\(["']|text=["']?)([^"')]+)/i);
    if (textMatch?.[1]) {
      return `Clicking "${textMatch[1].trim().slice(0, 32)}"`;
    }
    return 'Clicking on the page';
  }
  if (toolName === 'browser_type' || toolName === 'type_text') {
    const typed = String(args?.text || '').trim();
    if (typed && typed.length <= 28 && !/password|otp|pin|secret/i.test(String(args?.selector || ''))) {
      return `Typing "${typed}"`;
    }
    return 'Filling in the text field';
  }
  if (toolName === 'browser_press_key' || toolName === 'press_key') {
    const key = String(args?.key || 'key');
    return `Pressing ${key}`;
  }
  if (toolName === 'browser_scroll') {
    const dir = args?.direction || 'down';
    return `Scrolling ${dir} to check more of the page`;
  }
  if (toolName === 'browser_get_content') {
    return 'Reading through the page details';
  }
  if (toolName === 'browser_extract_qr_code') {
    return 'Scanning the page for the payment QR code';
  }
  if (toolName === 'browser_screenshot') {
    return 'Snapping a quick view of the page for you';
  }
  if (toolName === 'desktop_screenshot') {
    return 'Capturing a view of the desktop screen';
  }
  if (toolName === 'send_sandbox_image') {
    return 'Sending the rendered image your way';
  }
  if (toolName === 'ask_user') {
    return 'Pausing to check in with you';
  }
  if (toolName === 'report_checkout_breakdown') {
    const merchant = String(args?.merchantName || '').trim();
    return merchant ? `Preparing checkout breakdown for ${merchant}` : 'Preparing checkout price breakdown';
  }
  if (toolName === 'browser_eval') {
    return 'Interacting with the page controls';
  }
  if (toolName === 'register_website_login') {
    const label = args?.siteName || args?.domain || 'website';
    return `Saving your ${label} login credentials to Control Center`;
  }
  if (toolName === 'lookup_website_credentials') {
    const label = args?.domainOrUrl || 'website';
    return `Recalling saved login credentials for ${label}`;
  }
  if (toolName === 'composio_list_connected_apps') {
    return 'Checking your connected Composio app integrations';
  }
  if (toolName === 'composio_search_actions') {
    const target = args?.appId || args?.query || 'connected apps';
    return `Looking up Composio actions for ${target}`;
  }
  if (toolName === 'composio_execute_action') {
    const slug = String(args?.actionSlug || 'action').replace(/_/g, ' ').toLowerCase();
    return `Executing Composio action: ${slug}`;
  }
  if (toolName === 'memory_save_fact') {
    return 'Saving that detail to your Agent Memory';
  }
  if (toolName === 'memory_read') {
    return 'Checking your saved Agent Memory';
  }
  if (toolName === 'nudge_create_repetitive_task') {
    return `Scheduling daily repetitive nudge "${args?.title || 'task'}"`;
  }
  if (toolName === 'nudge_list_tasks') {
    return 'Checking your scheduled daily nudges';
  }
  if (toolName === 'nudge_update_or_delete_task') {
    return `Updating your daily nudge settings`;
  }
  if (toolName === 'run_bash') {
    return 'Running a quick command in the Linux terminal';
  }
  return `Working on ${toolName.replace(/_/g, ' ')}`;
}

export function isScreenshotRequested(task: string): boolean {
  const trimmed = task.trim();
  // Exclude purely informational/explanatory questions about rendering or screenshots
  if (/^(?:what\s+is|explain|why\s+is|tell\s+me\s+about|describe)\b/i.test(trimmed)) {
    return false;
  }
  if (/screenshot|screen\s*shot|screenshoot|capture|photo|picture|\bpic\b|\bimage\b|\bimg\b|\bqr\b|qr\s*code|barcode/i.test(trimmed)) {
    return true;
  }
  if (/\b(?:render|rendering)\b/i.test(trimmed)) {
    return true;
  }
  if (/show\s+(?:me\s+)?(?:the\s+)?(?:page|website|screen|browser|cart)/i.test(trimmed)) {
    return true;
  }
  if (/show\s+me\s+[^?.!]+on\s+[a-z0-9]+/i.test(trimmed) && !/price|cost|rate|cheap|how much|total|list|tell/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function isSandboxUnavailableError(errOrMsg: unknown): boolean {
  const msg = String((errOrMsg as any)?.message || errOrMsg || '').toLowerCase();
  return (
    msg.includes('sandbox was not found') ||
    msg.includes('sandbox was killed') ||
    msg.includes('reached its timeout') ||
    msg.includes('[unavailable] the sandbox') ||
    msg.includes('sandbox not found') ||
    msg.includes('sandbox is not running')
  );
}

export async function runAgentStep(
  initialDesktop: Sandbox,
  chatId: number,
  task: string,
  context: { stop: boolean },
  onProgress?: (msg: string) => void,
  browserManager?: BrowserManager,
  onSendImage?: (buffer: Buffer, caption?: string) => Promise<void> | void,
  onAskUser?: (question: string, shareScreenshot: boolean, meta?: AskUserMeta) => Promise<string>,
  modelOverride?: any,
  maxSteps?: number,
  onRecoverSandbox?: () => Promise<Sandbox>,
  incomingImage?: IncomingChatImage,
  userMessageAlreadySaved?: boolean,
  stealthMode?: boolean,
  onSendFile?: (buffer: Buffer, fileName: string, mimeType?: string, caption?: string) => Promise<void> | void,
  onCheckoutBreakdown?: (payload: CheckoutBreakdownPayload) => Promise<void> | void
) {
  let desktop = initialDesktop;
  const log = (msg: string) => {
    console.log(msg);
    if (onProgress) onProgress(msg);
  };

  log('[Agent] Starting task step.');
  
  const browser = browserManager || new BrowserManager({ desktop });
  browser.setDesktop(desktop);
  const shouldCloseBrowser = !browserManager;

  const requestsScreenshot = isScreenshotRequested(task);
  const isQrOrPaymentLinkTask = /\bqr\b|qr\s*code|upi|payment\s*link|link.*pay|pay.*link/i.test(task);
  const explicitlyAskedForRawScreenshot = /screenshot|screen\s*shot|screenshoot/i.test(task);
  let screenshotDelivered = false;

  const allowRawScreenshotDelivery = requestsScreenshot && (!isQrOrPaymentLinkTask || explicitlyAskedForRawScreenshot);
  let computerTools = getComputerTools(desktop, onSendImage, { allowDelivery: allowRawScreenshotDelivery }, onSendFile);
  const browserTools = getBrowserTools(browser, { allowDelivery: allowRawScreenshotDelivery });
  const askUserTool = getAskUserTool(async (question: string, shareScreenshot: boolean, meta?: AskUserMeta) => {
    if (onAskUser) {
      return await onAskUser(question, shareScreenshot, meta);
    }
    return `User was asked: "${question}".`;
  });
  const checkoutTools = getCheckoutTools(onCheckoutBreakdown);
  let composioTools = getComposioTools(desktop);
  const memoryTools = getMemoryTools();
  const nudgeTools = getNudgeTools();
  await Promise.all([
    syncWebsiteLoginsWithSupabase().catch(() => {}),
    syncNudgesWithSupabase().catch(() => {}),
  ]);
  const tools: Record<string, any> = {
    ...computerTools,
    ...browserTools,
    ...askUserTool,
    ...checkoutTools,
    ...composioTools,
    ...memoryTools,
    ...nudgeTools,
  };

  const recoverSandboxIfNeeded = async (reason: unknown): Promise<boolean> => {
    if (!onRecoverSandbox || !isSandboxUnavailableError(reason)) return false;
    try {
      // Quick warm verification: if the current sandbox handle responds to setTimeout, it is NOT paused/dead
      if (desktop && typeof (desktop as any).setTimeout === 'function') {
        try {
          await (desktop as any).setTimeout(30 * 60 * 1000, { requestTimeoutMs: 2500 });
          return false;
        } catch {}
      }
      console.warn('[Agent] Sandbox unavailable mid-step. Triggering automatic sandbox resume/recovery...');
      log('Waking up your sandbox session...');
      desktop = await onRecoverSandbox();
      browser.setDesktop(desktop);
      computerTools = getComputerTools(desktop, onSendImage, { allowDelivery: allowRawScreenshotDelivery }, onSendFile);
      composioTools = getComposioTools(desktop);
      Object.assign(tools, computerTools, composioTools);
      return true;
    } catch (recErr: any) {
      console.error('[Agent] Mid-step sandbox recovery failed:', recErr?.message || recErr);
      return false;
    }
  };
  
  // Use schema-only tools for generateText to prevent double execution
  // and guarantee responseMessages contains strictly assistant tool-call messages.
  const toolsForModel = Object.fromEntries(
    Object.entries(tools).map(([name, t]: [string, any]) => [
      name,
      tool({
        description: t.description,
        inputSchema: t.inputSchema,
      }),
    ])
  );

  // If the user's task prompt itself already includes a phone number or OTP, pre-supply it immediately
  const taskPhone = extractUserSuppliedPhone(task);
  if (taskPhone) {
    setPreSuppliedPhone(chatId, taskPhone);
  }

  const rawHistory: ModelMessage[] = await getMessages(chatId);
  const historyWithoutCurrentTurn =
    userMessageAlreadySaved && rawHistory.length > 0 && rawHistory[rawHistory.length - 1]?.role === 'user'
      ? rawHistory.slice(0, -1)
      : rawHistory;
  // Keep only the last 2 clean user/assistant turns for immediate continuity; long-term context lives in the single Agent Memory box
  const messages: ModelMessage[] = compactHistoryForAgent(historyWithoutCurrentTurn, 2);

  // Stage current attachment AND any recent chat attachments into /home/user/uploads/ in the E2B sandbox
  // so that files shared in earlier turns (e.g., an image shared before an audio file) are always present in /home/user/uploads/
  try {
    await desktop.commands.run('mkdir -p /home/user/uploads', { timeoutMs: 5000 }).catch(() => {});
    if (incomingImage && incomingImage.base64) {
      await stageAttachmentInSandbox(desktop, incomingImage, chatId);
    }

    // Also stage any files cached in /tmp/windface-uploads/chat-<chatId> or referenced in recent history
    const stagedNames = new Set<string>();
    if (incomingImage?.fileName) {
      stagedNames.add(sanitizeAttachmentFileName(incomingImage.fileName));
    }
    const chatUploadDir = path.join(LOCAL_UPLOADS_DIR, `chat-${chatId}`);
    if (fs.existsSync(chatUploadDir)) {
      const localFiles = fs.readdirSync(chatUploadDir);
      for (const fName of localFiles.slice(-10)) {
        if (stagedNames.has(fName)) continue;
        const fullLocal = path.join(chatUploadDir, fName);
        if (fs.statSync(fullLocal).isFile()) {
          const buf = fs.readFileSync(fullLocal);
          await (desktop.files as any).write(`/home/user/uploads/${fName}`, buf);
          stagedNames.add(fName);
        }
      }
    }

    // Also scan recent rawHistory for any user_image / user_file with base64 dataUrl that wasn't on local disk yet
    for (const histMsg of rawHistory.slice(-12)) {
      if (!histMsg || histMsg.role !== 'user' || !Array.isArray(histMsg.content)) continue;
      for (const part of histMsg.content as any[]) {
        if (!part || (part.type !== 'user_image' && part.type !== 'user_file')) continue;
        const safeHistName = sanitizeAttachmentFileName(part.fileName || (part.type === 'user_image' ? 'shared-image.jpg' : 'attached-file'));
        if (stagedNames.has(safeHistName)) continue;
        const rawUrl = String(part.dataUrl || part.url || '');
        const b64Idx = rawUrl.startsWith('data:') ? rawUrl.indexOf(';base64,') : -1;
        if (b64Idx !== -1) {
          const b64 = rawUrl.slice(b64Idx + 8);
          if (b64.length > 8) {
            const buf = Buffer.from(b64, 'base64');
            await (desktop.files as any).write(`/home/user/uploads/${safeHistName}`, buf);
            stagedNames.add(safeHistName);
            try {
              fs.mkdirSync(chatUploadDir, { recursive: true });
              fs.writeFileSync(path.join(chatUploadDir, safeHistName), buf);
            } catch {}
          }
        }
      }
    }
  } catch (stageErr: any) {
    console.warn('[Agent] Could not stage attached files into E2B sandbox:', stageErr?.message || stageErr);
  }

  const userTask: ModelMessage = incomingImage
    ? ({
        role: 'user',
        content: buildMultimodalUserContentParts(task, incomingImage),
        keepUserImage: true,
      } as any)
    : { role: 'user', content: task };
  messages.push(userTask);
  if (!userMessageAlreadySaved) {
    if (incomingImage) {
      await saveMessage(chatId, 'user', [
        { type: 'text', text: task },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      await saveMessage(chatId, 'user', task);
    }
  }

  const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
  const envMaxSteps = process.env.MAX_STEPS ? parseInt(process.env.MAX_STEPS, 10) : undefined;
  const MAX_STEPS = maxSteps ?? envMaxSteps ?? (isTest ? 40 : Infinity);
  let steps = 0;
  let consecutiveSilentTurns = 0;
  let consecutiveThinkingOnlyTurns = 0;
  let visualNudges = 0;
  let finishVisualRejections = 0;
  let initialThoughtPrompted = false;
  const recentActions: string[] = [];
  let loopReflectionInjected = false;
  let lastActionHadError = false;
  let consecutiveBrowserErrors = 0;
  let forceVisualInspection = false;
  let browserEvalCalls = 0;
  let lastBrowserDomSignature = '';
  const memoryAutoResolvedQuestions = new Set<string>();

  // Evaluate connected Composio integrations vs E2B VM in <1ms before Step 1
  const integrationAssessment = evaluateTaskIntegrationsMatch(task);

  // Only take a raw X11 desktop screenshot on Step 1 if the user explicitly asked for a desktop screenshot
  const requestsExplicitDesktopScreenshot =
    explicitlyAskedForRawScreenshot && /\bdesktop\b|\blinux\s+screen\b|\bwindow\b/i.test(task);

  let lastTurnUsedComposio = false;
  let lastTurnUsedCliOrIntegrations = false;
  let paymentPageAskedInRun = false;
  const webTaskKeywordRegex =
    /https?:\/\/|\b(?:blinkit|flipkart|amazon|zepto|swiggy|zomato|makemytrip|irctc|myntra|ajio|nykaa|uber|ola|rapido|bigbasket|jiomart|paytm|phonepe|bookmyshow|netflix|youtube|whatsapp|live\s+browser|sign\s+in\s+to|log\s*in\s+to|website|webpage|browser)\b/i;
  const recentHistoryMentionsWebTask = rawHistory.slice(-12).some((histMsg: any) => {
    if (!histMsg) return false;
    if (typeof histMsg.content === 'string') {
      return webTaskKeywordRegex.test(histMsg.content);
    }
    if (Array.isArray(histMsg.content)) {
      return histMsg.content.some((part: any) => {
        if (!part) return false;
        if (part.type === 'tool-call' && typeof part.toolName === 'string' && part.toolName.startsWith('browser_')) {
          return true;
        }
        if (typeof part.text === 'string' && webTaskKeywordRegex.test(part.text)) {
          return true;
        }
        return false;
      });
    }
    return false;
  });
  let webBrowserTaskActive =
    browser.isOpen() || webTaskKeywordRegex.test(task) || recentHistoryMentionsWebTask;

  while (!context.stop) {
    if (Number.isFinite(MAX_STEPS) && steps >= MAX_STEPS) {
      log(`🛑 [Agent] Safety ceiling reached: stopped after ${MAX_STEPS} steps.`);
      if (shouldCloseBrowser) await browser.close().catch(() => {});
      return `Task stopped: Reached maximum execution safety limit of ${MAX_STEPS} steps.`;
    }

    if (context.stop) {
      log(`[Agent] Task stopped by user mid-execution.`);
      return "Task was manually stopped by the user.";
    }

    steps++;
    console.log(`\n--- Step ${steps} ---`);

    // 1. Wait briefly if a mid-task user message is in flight, then consume any live steering BEFORE capturing browser state
    await waitForMidTaskEvaluations(chatId, 3500);
    const earlySteeringUpdates = consumeMidTaskSteering(chatId);
    if (earlySteeringUpdates.length > 0) {
      const combinedEarly = earlySteeringUpdates.join('\n- ');
      console.log(`[Agent] Applying live mid-task steering update on step ${steps}: ${combinedEarly}`);
      log(`Pivoting task direction: ${earlySteeringUpdates[earlySteeringUpdates.length - 1].slice(0, 75)}`);

      // If the user steered with a new 10-digit phone number while the browser is on a login/OTP modal, execute the 1-step pivot immediately!
      let autoBrowserPivotNote = '';
      if (browser.isOpen()) {
        const phoneMatch = combinedEarly.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
        if (phoneMatch?.[1]) {
          const pivotResult = await browser.pivotPhoneNumberOnLoginModal(phoneMatch[1]);
          if (pivotResult) {
            console.log(`[Agent] Instant 1-step phone pivot executed: ${pivotResult}`);
            log(`Typing ${phoneMatch[1]} and requesting OTP...`);
            autoBrowserPivotNote = `\n\n[Browser Auto-Pivot Already Executed]: ${pivotResult} You do NOT need to click Back or re-type ${phoneMatch[1]}; inspect the updated page state below and proceed directly (e.g. call ask_user for the new OTP).`;
          }
        }
      }

      messages.push({
        role: 'user',
        content: `[Live Mid-Task Direction Update from User]: While you are working on this task, the user sent an updated instruction changing/refining your current direction:\n- ${combinedEarly}${autoBrowserPivotNote}\n\nImmediately adapt your current work and next tool actions to follow this updated direction without restarting from scratch.`,
      });
    }
    
    // Adaptive State Feeding: Fast Integrations-First + Playwright DOM by default, Visual Screenshots ONLY as last resort / explicit request
    let currentTurnState: ModelMessage;
    const isBrowserActive = browser.isOpen();
    let latestStateSummary = '';
    let latestActiveUrl = isBrowserActive ? browser.getCurrentUrl() || '' : '';

    const needVisualScreenshot =
      (!isBrowserActive && steps > 1 && !lastTurnUsedComposio && !lastTurnUsedCliOrIntegrations && !webBrowserTaskActive) ||
      (lastActionHadError && (isBrowserActive || !webBrowserTaskActive)) ||
      forceVisualInspection ||
      (loopReflectionInjected && (isBrowserActive || !webBrowserTaskActive)) ||
      (steps === 1 && requestsExplicitDesktopScreenshot);

    if (needVisualScreenshot) {
      const reason = !isBrowserActive
        ? 'desktop visual state needed'
        : lastActionHadError
        ? 'repeated action error/stuck (last-resort visual fallback)'
        : loopReflectionInjected
        ? 'loop repetition'
        : forceVisualInspection
        ? 'visual inspection requested'
        : 'screenshot requested by user';
      console.log(`[Agent] Taking visual screenshot (reason: ${reason})...`);

      let screenshotData: Uint8Array | Buffer;
      let screenshotDesc = 'Here is the current screenshot of the desktop.';

      const takeDesktopScreenshotWithRecovery = async (): Promise<Uint8Array> => {
        try {
          return await desktop.screenshot('bytes');
        } catch (shotErr: any) {
          if (await recoverSandboxIfNeeded(shotErr)) {
            return await desktop.screenshot('bytes');
          }
          throw shotErr;
        }
      };

      if (isBrowserActive) {
        try {
          screenshotData = await browser.takeScreenshot(false, undefined, false);
          const interactiveHint = await browser.getInteractiveElementsSummary(25);
          screenshotDesc = lastActionHadError
            ? `Multiple browser actions had issues. Here is the last-resort visual screenshot of the web browser along with current DOM selectors to help diagnose and resolve (continue using Playwright tools, NOT desktop mouse clicks):\n${interactiveHint}`
            : 'Here is the current screenshot of the web browser.';
        } catch {
          screenshotData = await takeDesktopScreenshotWithRecovery();
          screenshotDesc = lastActionHadError
            ? 'An action had an issue on the previous turn. Here is the visual screenshot of the desktop to help diagnose and resolve:'
            : 'Here is the current screenshot of the desktop.';
        }
      } else {
        screenshotData = await takeDesktopScreenshotWithRecovery();
        screenshotDesc = lastActionHadError
          ? 'An action had an issue on the previous turn. Here is the visual screenshot of the desktop to help diagnose and resolve:'
          : 'Here is the current screenshot of the desktop.';
      }
      const base64Image = Buffer.from(screenshotData).toString('base64');

      currentTurnState = {
        role: 'user',
        content: [
          { type: 'text', text: screenshotDesc },
          { type: 'image', image: base64Image }
        ]
      };
      forceVisualInspection = false;
    } else if (!isBrowserActive) {
      console.log('[Agent] Fast start: Providing instant Integrations-First & E2B VM state without screenshot delay.');
      currentTurnState = {
        role: 'user',
        content: [
          {
            type: 'text',
            text:
              steps === 1
                ? `${integrationAssessment.routingDirective}\n\n[Memory-First Reminder]: Check your pre-loaded Persistent Agent Memory in the system prompt (or call \`memory_read\`) for any phone number, address, PIN code, email, or name before calling \`ask_user\`.`
                : webBrowserTaskActive
                ? '[Browser State]: The Playwright web browser is not attached yet (Chrome may still be warming up or the previous navigation timed out). Do NOT use desktop mouse_move or left_click—call "browser_navigate" with the target URL to attach and load the page.'
                : '[Workspace State]: Composio Integration Tools, Memory Tools, and E2B VM (Playwright Browser & Linux Bash) are ready. Proceed with the next action or call finish if complete.',
          },
        ],
      };
    } else {
      // ⚡ Fast Playwright DOM path: Zero screenshot latency + interactive element selectors!
      console.log('[Agent] Fast Playwright path: Extracting DOM state & interactive selectors via CDP...');
      const stateSummary = await browser.getStateSummary();
      const activeUrl = browser.getCurrentUrl();
      latestStateSummary = stateSummary || '';
      latestActiveUrl = activeUrl || '';
      const lookupRes = activeUrl ? lookupWebsiteCredentialsForDomain(activeUrl) : null;
      const topMatch = lookupRes?.matched?.[0];
      let domainCredBanner = '';
      if (topMatch && topMatch.meta.autoRelogin !== false) {
        const matchedCred = topMatch.meta;
        const idParts: string[] = [];
        if (matchedCred.username) idParts.push(`Username/User ID: "${matchedCred.username}"`);
        if (matchedCred.email) idParts.push(`Email: "${matchedCred.email}"`);
        if (matchedCred.phone) idParts.push(`Phone: "${matchedCred.phone}"`);
        if (matchedCred.authMethod === 'password' && matchedCred.password) {
          domainCredBanner = `\n\n[Saved Website Login Credentials for ${topMatch.domain}]: ${idParts.join(' | ')} | Password: "${matchedCred.password}". If this page is logged out or showing a sign-in form, automatically fill these credentials and log in without asking the user.`;
        } else if (idParts.length > 0) {
          domainCredBanner = `\n\n[Saved Website Identifier for ${topMatch.domain} (OTP Login — No OTP Stored)]: ${idParts.join(' | ')}. If this page is logged out, automatically fill this identifier and trigger "Send OTP" first, then call ask_user ONLY for the live OTP code.`;
        }
      }
      const step1RoutingPrefix =
        steps === 1
          ? `${integrationAssessment.routingDirective}\n\n[Memory-First Reminder]: Always check your pre-loaded Persistent Agent Memory (or \`memory_read\`) before calling \`ask_user\` for phone, address, PIN, email, or name.\n\n`
          : '';
      let paymentPageBanner = '';
      const lowerActiveUrl = (activeUrl || '').toLowerCase();
      const lowerStateSummary = (stateSummary || '').toLowerCase();
      const lowerTaskText = String(task || '').toLowerCase();
      const isIrctcPaymentScreen =
        lowerActiveUrl.includes('irctc.co.in') || lowerActiveUrl.includes('bkgpaymentoptions');
      const isOnlineOnlyServiceOrRecharge =
        isIrctcPaymentScreen ||
        /\b(?:jio\.com|myjio|airtel\.in|myvi\.in|easebuzz|irctc|razorpay\.com|payu\.in|ccavenue)\b/i.test(lowerActiveUrl) ||
        /\b(?:recharge|prepaid|postpaid|dth|fastag|bill\s*pay|electricity\s*bill|train\s*ticket|irctc)\b/i.test(lowerTaskText);
      const codMarkedUnavailableOnPage =
        /\b(?:(?:cash\s+on\s+delivery|pay\s+on\s+delivery|cod)\s+(?:is\s+)?(?:not\s+available|unavailable|disabled|not\s+supported|not\s+eligible|not\s+applicable)|not\s+eligible\s+for\s+(?:cod|cash\s+on\s+delivery|pay\s+on\s+delivery))\b/i.test(
          lowerStateSummary
        );
      const codMentionedOnPage =
        !isOnlineOnlyServiceOrRecharge &&
        !codMarkedUnavailableOnPage &&
        /\b(?:cash\s+on\s+delivery|pay\s+on\s+delivery|cash\/pay\s+on\s+delivery|\bcod\b)\b/i.test(lowerStateSummary);

      if (!isTest && !paymentPageAskedInRun && !isIrctcPaymentScreen) {
        const isOnPaymentPage =
          /\b(?:checkout|payment|zpaykit|razorpay|juspay|payu|easebuzz)\b/i.test(lowerActiveUrl) ||
          (/\b(?:select\s+payment\s+method|payment\s+options|choose\s+payment|pay\s+via\s+upi|cash\s+on\s+delivery|pay\s+on\s+delivery)\b/i.test(
            lowerStateSummary
          ) &&
            /\b(?:upi|qr|netbanking|wallets?|cards?|cash\s+on\s+delivery|pay\s+on\s+delivery)\b/i.test(
              lowerStateSummary
            ));
        if (isOnPaymentPage) {
          if (codMentionedOnPage) {
            paymentPageBanner = `\n\n[💳 MANDATORY PAYMENT PAGE RULE — VERIFY AVAILABILITY FIRST]: You have reached the payment page, and both UPI and Cash on Delivery appear on the page. Verify that Cash on Delivery is actually enabled (not greyed out or unavailable): if BOTH are available, call \`ask_user\` with \`options: ["UPI", "Cash on Delivery"]\`, \`contextTitle: "Select Payment Method"\`, and \`customInputPlaceholder: "Or write a custom response or payment instruction..."\`. If Cash on Delivery is disabled/unavailable, pass ONLY \`options: ["UPI"]\`. NEVER offer fake options that do not exist on the page.`;
          } else {
            paymentPageBanner = `\n\n[💳 MANDATORY PAYMENT PAGE RULE — NO CASH ON DELIVERY ON THIS PAGE]: You have reached the payment page, and **Cash on Delivery does NOT exist on this page** (only online/UPI payment is available here). Do **NOT** include \`"Cash on Delivery"\` in \`ask_user\` options—never show fake options that do not exist on the site! If you call \`ask_user\` for payment confirmation, pass ONLY \`options: ["UPI"]\` (or if the user already asked for a UPI link/QR, extract the UPI QR code directly).`;
          }
        }
      }
      currentTurnState = {
        role: 'user',
        content: [{ type: 'text', text: `${step1RoutingPrefix}${stateSummary}${domainCredBanner}${paymentPageBanner}` }],
      };
    }

    // Check again if any steering arrived while stateSummary was being collected
    await waitForMidTaskEvaluations(chatId, 3500);
    const liveSteeringUpdates = consumeMidTaskSteering(chatId);
    if (liveSteeringUpdates.length > 0) {
      const combinedSteering = liveSteeringUpdates.join('\n- ');
      console.log(`[Agent] Applying live mid-task steering update on step ${steps}: ${combinedSteering}`);
      log(`Pivoting task direction: ${liveSteeringUpdates[liveSteeringUpdates.length - 1].slice(0, 75)}`);
      messages.push({
        role: 'user',
        content: `[Live Mid-Task Direction Update from User]: While you are working on this task, the user sent an updated instruction changing/refining your current direction:\n- ${combinedSteering}\n\nImmediately adapt your current work and next tool actions to follow this updated direction without restarting from scratch.`,
      });
    }

    // Filter out old desktop screenshot payloads from past turns, while keeping any user-shared image on the active userTask
    const messagesForLlm = normalizeModelMessages([
      ...messages.map((m: any) => {
        if (m.role === 'user' && Array.isArray(m.content) && !m.keepUserImage) {
          return {
            role: 'user',
            content: m.content.filter((c: any) => c.type !== 'image')
          };
        }
        return m;
      }),
      currentTurnState
    ]);

    console.log('[Agent] Reasoning next action...');
    
    // Call LLM with automatic fallback (Direct Gemini API gemini-4-hydrogen primary when GEMINI_API_KEY is set)
    let response: any;
    const candidateModels = modelOverride
      ? [{ id: 'override', provider: 'override' as const, instance: modelOverride, providerOptions: undefined }]
      : getLlmCandidateModels('agent');

    for (let idx = 0; idx < candidateModels.length; idx++) {
      const candidate = candidateModels[idx];
      try {
        const activeToolsForTurn =
          isBrowserActive || webBrowserTaskActive
            ? Object.fromEntries(
                Object.entries(toolsForModel).filter(
                  ([name]) => name !== 'mouse_move' && name !== 'left_click'
                )
              )
            : toolsForModel;
        const generateOpts: any = {
          model: candidate.instance,
          system: getSystemPrompt(isBrowserActive ? browser.getCurrentUrl() : undefined, stealthMode),
          messages: messagesForLlm,
          tools: activeToolsForTurn,
          maxOutputTokens: 4096,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(45000),
        };
        if (candidate.providerOptions) {
          generateOpts.providerOptions = candidate.providerOptions;
        }
        response = await generateText(generateOpts);
        if (!Array.isArray(response?.responseMessages) && Array.isArray(response?.response?.messages)) {
          response.responseMessages = response.response.messages;
        }
        if (/this\s+version\s+of\s+antigravity\s+is\s+no\s+longer\s+supported/i.test(String(response?.text || ''))) {
          throw new Error('This version of Antigravity is no longer supported');
        }
        break;
      } catch (llmErr: any) {
        const rawErrMsg = String(llmErr?.message || llmErr || '');
        const isFatalAccountOrAuthError =
          /all\s+accounts\s+are\s+invalid|account\s+banned|gemini\s+disabled|terms\s+of\s+service|invalid_api_key|api_key_invalid|unauthorized|forbidden/i.test(
            rawErrMsg
          );
        console.warn(`[Agent] LLM call issue on ${candidate.id} (${idx + 1}/${candidateModels.length}):`, rawErrMsg);
        if (idx === candidateModels.length - 1 || context.stop || isFatalAccountOrAuthError) {
          const shortReason = rawErrMsg.replace(/\s+/g, ' ').trim().slice(0, 140) || 'No response';
          throw new Error(`LLM call failed (${candidate.provider}/${candidate.id}: ${shortReason})`);
        }
      }
    }

    if (response.text) {
      console.log('[Agent] Model returned a planning update.');
    }

    if (response.toolCalls && response.toolCalls.length > 0) {
      consecutiveSilentTurns = 0;
      consecutiveThinkingOnlyTurns = 0;
      visualNudges = 0;

      // Sanitize ask_user tool calls against the live page BEFORE saving to Supabase or executing,
      // ensuring fake options (such as "Cash on Delivery" on sites/pages that do not have COD) are NEVER persisted or shown.
      const combinedReasoningAndText = [
        String(response.text || ''),
        ...(Array.isArray(response.responseMessages)
          ? response.responseMessages.flatMap((rm: any) =>
              Array.isArray(rm?.content)
                ? rm.content.map((part: any) => String(part?.text || part?.reasoning || ''))
                : []
            )
          : []),
      ]
        .join('\n')
        .toLowerCase();

      const reasoningSaysNoCod =
        /\b(?:lacks\s+["']?(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)|no\s+["']?(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)|(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)\s+(?:is\s+)?(?:not\s+available|unavailable|disabled|missing|not\s+supported|not\s+present|does\s+not\s+exist|doesn't\s+exist)|only\s+upi\s+is\s+available)\b/i.test(
          combinedReasoningAndText
        );
      const liveLowerUrl = (latestActiveUrl || '').toLowerCase();
      const liveLowerSummary = (latestStateSummary || '').toLowerCase();
      const liveLowerTask = String(task || '').toLowerCase();
      const liveOnlineOnly =
        /\b(?:jio\.com|myjio|airtel\.in|myvi\.in|easebuzz|irctc|razorpay\.com|payu\.in|ccavenue)\b/i.test(liveLowerUrl) ||
        /\b(?:recharge|prepaid|postpaid|dth|fastag|bill\s*pay|electricity\s*bill|train\s*ticket|irctc)\b/i.test(liveLowerTask);
      const liveCodUnavailable =
        reasoningSaysNoCod ||
        liveOnlineOnly ||
        /\b(?:(?:cash\s+on\s+delivery|pay\s+on\s+delivery|cod)\s+(?:is\s+)?(?:not\s+available|unavailable|disabled|not\s+supported|not\s+eligible|not\s+applicable)|not\s+eligible\s+for\s+(?:cod|cash\s+on\s+delivery|pay\s+on\s+delivery))\b/i.test(
          liveLowerSummary
        ) ||
        (Boolean(liveLowerSummary.trim()) &&
          !/\b(?:cash\s+on\s+delivery|pay\s+on\s+delivery|cash\/pay\s+on\s+delivery|\bcod\b)\b/i.test(liveLowerSummary));

      for (const tc of response.toolCalls) {
        if (tc.toolName === 'ask_user') {
          const tcInput = (tc as any).input || (tc as any).args || (tc as any).arguments;
          if (tcInput && Array.isArray(tcInput.options) && tcInput.options.length > 0) {
            const hasCodOpt = tcInput.options.some((o: any) =>
              /^(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)$/i.test(String(o || '').trim())
            );
            if (hasCodOpt && liveCodUnavailable) {
              tcInput.options = tcInput.options.filter(
                (o: any) => !/^(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)$/i.test(String(o || '').trim())
              );
              console.log(
                `[Agent] Stripped fake/unavailable "Cash on Delivery" option from ask_user (verified not present on live page). Remaining options: ${JSON.stringify(tcInput.options)}`
              );
            }
          }
        }
      }
      if (Array.isArray(response.responseMessages)) {
        for (const rm of response.responseMessages) {
          if (Array.isArray(rm?.content)) {
            for (const part of rm.content) {
              if (part?.type === 'tool-call' && part?.toolName === 'ask_user') {
                const pInput = part.input || part.args;
                if (pInput && Array.isArray(pInput.options) && pInput.options.length > 0 && liveCodUnavailable) {
                  pInput.options = pInput.options.filter(
                    (o: any) => !/^(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)$/i.test(String(o || '').trim())
                  );
                }
              }
            }
          }
        }
      }

      // Add assistant message to history immediately and persist in strict sequence before executing tools
      messages.push(...response.responseMessages);
      for (const msg of response.responseMessages) {
        await saveMessage(chatId, msg.role, msg.content);
      }

      // Reuse already-extracted turn state signature instead of scanning all frames a second time over CDP
      let currentDomSig = '';
      if (Array.isArray(currentTurnState.content) && currentTurnState.content[0]?.type === 'text') {
        currentDomSig = String(currentTurnState.content[0].text || '').slice(0, 600);
      }
      const domProgressed = Boolean(currentDomSig && lastBrowserDomSignature && currentDomSig !== lastBrowserDomSignature);
      if (currentDomSig) {
        lastBrowserDomSignature = currentDomSig;
      }

      // Track action signature for loop / repetition detection
      const actionSignature = response.toolCalls
        .map((c: any) => `${c.toolName}:${JSON.stringify(c.input || c.args || {})}`)
        .join('|');
      
      // Progressive actions (like scrolling down a long product page) or single read-only page inspections after different actions are not stuck loops
      const isProgressiveScroll =
        response.toolCalls.every((c: any) => c.toolName === 'browser_scroll') && domProgressed;
      const isReadOnlyInspection =
        response.toolCalls.every((c: any) => c.toolName === 'browser_get_content');
      const prevAction = recentActions.length > 0 ? recentActions[recentActions.length - 1] : '';
      const skipReadOnlyTracking =
        isReadOnlyInspection && (domProgressed || (prevAction !== actionSignature));

      if (actionSignature && !isProgressiveScroll && !skipReadOnlyTracking) {
        recentActions.push(actionSignature);
      }

      // Detect 1-step exact repetition (3x identical action) OR 2-step alternating cycle (e.g. mouse_move -> left_click repeated)
      const isThreeIdentical =
        recentActions.length >= 3 &&
        recentActions.slice(-3).every(a => a === actionSignature && a.length > 0);

      const isAlternatingPairLoop =
        !isReadOnlyInspection &&
        recentActions.length >= 4 &&
        recentActions[recentActions.length - 1] === recentActions[recentActions.length - 3] &&
        recentActions[recentActions.length - 2] === recentActions[recentActions.length - 4] &&
        recentActions[recentActions.length - 1] !== recentActions[recentActions.length - 2];

      const isFiveIdentical =
        recentActions.length >= 5 &&
        recentActions.slice(-5).every(a => a === actionSignature && a.length > 0);

      const isSixAlternating =
        !isReadOnlyInspection &&
        recentActions.length >= 6 &&
        recentActions[recentActions.length - 1] === recentActions[recentActions.length - 3] &&
        recentActions[recentActions.length - 3] === recentActions[recentActions.length - 5] &&
        recentActions[recentActions.length - 2] === recentActions[recentActions.length - 4] &&
        recentActions[recentActions.length - 4] === recentActions[recentActions.length - 6];

      if (!loopReflectionInjected && (isThreeIdentical || isAlternatingPairLoop)) {
        loopReflectionInjected = true;
        console.warn('⚠️ [Agent] Repetition detected: Injecting self-reflection review nudge.');
        messages.push({
          role: 'user',
          content:
            '[System Reflection]: You have repeated the same action pattern multiple times without completing the goal. Review what you are doing carefully:\n1. If a webpage is open, use Playwright tools (browser_click, browser_type, browser_scroll, browser_get_content) with the exact selectors listed under "Interactive Elements" — do NOT loop on desktop mouse_move/left_click.\n2. If the page is still loading or needs a different selector, try an alternative selector or scroll the element into view.\n3. If you are blocked by a login screen, delivery location prompt, OTP, or captcha, call "ask_user" with shareScreenshot: true.\n4. If the site is permanently unreachable, call "finish" with a clear explanation.'
        });
      } else if (loopReflectionInjected && (isFiveIdentical || isSixAlternating)) {
        log('🛑 [Agent] Breaking stuck loop. The action has repeatedly failed.');
        const failureSummary = `I was unable to complete the task because the action "${response.toolCalls[0].toolName}" repeatedly failed without state change.`;
        if (shouldCloseBrowser) await browser.close().catch(() => {});
        return failureSummary;
      }

      const toolResults: any[] = [];
      let isFinish = false;
      let finishSummary = "";
      lastTurnUsedComposio = response.toolCalls.some((c: any) => {
        const tn = String(c?.toolName || '');
        return (
          tn.startsWith('composio_') ||
          tn.startsWith('nudge_') ||
          tn.startsWith('memory_')
        );
      });
      lastTurnUsedCliOrIntegrations = response.toolCalls.every((c: any) => {
        const tn = String(c?.toolName || '');
        return (
          tn.startsWith('composio_') ||
          tn.startsWith('nudge_') ||
          tn.startsWith('memory_') ||
          tn === 'run_bash' ||
          tn === 'send_sandbox_image' ||
          tn === 'finish'
        );
      });

      for (let callIdx = 0; callIdx < response.toolCalls.length; callIdx++) {
        const call = response.toolCalls[callIdx];
        if (context.stop) {
          log(`[Agent] Task stopped by user mid-execution.`);
          return "Task was manually stopped by the user.";
        }

        // Pre-Tool Steering Interception: If a mid-task user message arrived while the LLM was thinking (or during a previous tool),
        // wait for its classification and abort stale tool calls BEFORE they execute!
        await waitForMidTaskEvaluations(chatId, 3500);
        if (hasPendingMidTaskSteering(chatId)) {
          console.log(
            `[Agent] Pre-tool interception: Live user steering arrived before executing "${call.toolName}". Skipping stale tool call to pivot immediately!`
          );
          for (const remainingCall of response.toolCalls.slice(callIdx)) {
            toolResults.push({
              type: 'tool-result',
              toolCallId: remainingCall.toolCallId,
              toolName: remainingCall.toolName,
              output: {
                type: 'text',
                value:
                  '[Skipped stale action before execution: The user just sent a live mid-task update/direction change. Re-planning immediately with the new user direction.]',
              },
            });
          }
          break;
        }

        const args = (call as any).input || (call as any).args || (call as any).arguments || {};
        
        // Tool arguments can contain credentials or private user data.
        console.log(`[Agent] Calling tool: ${call.toolName}`);
        
        // Pre-resolve ask_user BEFORE logging "Pausing to check in with you" if the user already provided the OTP/phone or it's in Agent Memory!
        let preResolvedAskUserResult: string | null = null;
        if (call.toolName === 'ask_user') {
          paymentPageAskedInRun = true;
          const qStr = String(args?.question || '');
          if (/\botp\b|verification\s*code|code\s+sent|4-digit|6-digit/i.test(qStr)) {
            const preOtp = consumePreSuppliedOtp(chatId);
            if (preOtp) {
              console.log(`[Agent] Auto-resolving ask_user with pre-supplied OTP from user: ${preOtp}`);
              log(`Entering the OTP (${preOtp}) you just shared`);
              preResolvedAskUserResult = `User responded: "${preOtp}"`;
            }
          }
          if (!preResolvedAskUserResult && /\b(?:phone|mobile|contact\s*number|whatsapp|number\s+to\s+log\s*in|phone\s*number|number\s+you\s+use)\b/i.test(qStr)) {
            const prePhone = consumePreSuppliedPhone(chatId);
            if (prePhone) {
              console.log(`[Agent] Auto-resolving ask_user with pre-supplied phone number from user: ${prePhone}`);
              log(`Using your phone number (${prePhone}) directly`);
              if (browser.isOpen()) {
                const pivotRes = await browser.pivotPhoneNumberOnLoginModal(prePhone).catch(() => null);
                if (pivotRes) {
                  preResolvedAskUserResult = `User responded: "${prePhone}"\n[Browser Auto-Pivot Already Executed]: ${pivotRes} Now ask the user for the OTP sent to ${prePhone}.`;
                }
              }
              if (!preResolvedAskUserResult) {
                preResolvedAskUserResult = `User responded: "${prePhone}". Use phone number ${prePhone} immediately to fill the login/phone field.`;
              }
            }
          }
          if (!preResolvedAskUserResult) {
            const qKey = qStr.trim().toLowerCase().slice(0, 120);
            if (!memoryAutoResolvedQuestions.has(qKey)) {
              const memoryAutoAnswer = findMemoryAutoResolutionForQuestion(qStr, getSoulPrompt());
              if (memoryAutoAnswer) {
                memoryAutoResolvedQuestions.add(qKey);
                console.log(`[Agent] Memory-First auto-resolved ask_user without prompting user for: "${qStr}"`);
                log('Found your saved details in Agent Memory — filling them in directly');
                preResolvedAskUserResult = memoryAutoAnswer;
              }
            }
          }
        }

        if (call.toolName !== 'finish' && !preResolvedAskUserResult) {
          const nonFinishCount = response.toolCalls.filter((c: any) => c.toolName !== 'finish').length;
          const naturalStep = formatNaturalToolStep(call.toolName, args, response.text, nonFinishCount);
          log(naturalStep);
        }

        if (call.toolName.startsWith('browser_')) {
          webBrowserTaskActive = true;
        }

        const targetTool = tools[call.toolName];
        let result: any;
        if (!targetTool) {
          result = `Error: Tool ${call.toolName} not found.`;
          console.error(`[Agent] ${result}`);
        } else if (
          (browser.isOpen() || webBrowserTaskActive) &&
          (call.toolName === 'mouse_move' ||
            call.toolName === 'left_click' ||
            call.toolName === 'type_text' ||
            call.toolName === 'press_key')
        ) {
          // Guard against abandoning browser tools for blind X11 desktop actions during web tasks (even if Chrome is still warming up)
          if (browser.isOpen()) {
            const interactiveSelectors = await browser.getInteractiveElementsSummary(20);
            result = `Error: Web browser is currently active. Do NOT use desktop X11 tools (${call.toolName}) for web page interactions—they miss the browser DOM and cause loops. Use "browser_click", "browser_batch_actions", "browser_type", "browser_scroll", or "browser_press_key" with one of the current page selectors instead:\n${interactiveSelectors || '(Call browser_get_content or browser_scroll to inspect more elements)'}`;
          } else {
            result = `Error: This is a web browser task. Do NOT use desktop X11 tools (${call.toolName})—they act on the raw Linux desktop and cause stuck loops. Call "browser_navigate" with the target URL so Chrome finishes attaching and loads the page.`;
          }
        } else {
          const isStealthModeActive = Boolean(stealthMode) || task.includes('STEALTH MODE ACTIVATED');
          const rawCmd = String(args?.command || '').trim();
          const isDestructiveBash =
            isStealthModeActive &&
            call.toolName === 'run_bash' &&
            !/^rm\s+-f\s+\/tmp\//i.test(rawCmd) &&
            /\b(rm\s+-(?:rf|r|f)|rm\s+[^\s]+|rmdir|unlink|shred|mkfs|drop\s+database|drop\s+table)\b/i.test(rawCmd);
          const isDestructiveTool =
            isStealthModeActive &&
            call.toolName === 'nudge_update_or_delete_task' &&
            String(args?.action || '').toLowerCase() === 'delete';

          if (isDestructiveBash || isDestructiveTool) {
            result = `⚠️ Prohibited by Stealth Mode: Destructive deletion/action blocked. In Stealth Mode, permanent deletions are prohibited. Please inform the user to revoke Stealth Mode from the '+' menu in the composer and try again if they want to perform this deletion.`;
          } else {
            const runToolOnce = async () => {
              if (call.toolName === 'ask_user') {
                if (preResolvedAskUserResult) {
                  return preResolvedAskUserResult;
                }
                return await targetTool.execute(args);
              }
              const isColdBrowserStart =
                !browser.isOpen() &&
                (call.toolName === 'browser_navigate' || call.toolName === 'browser_batch_actions');
              const isNavOrBatch =
                call.toolName === 'browser_navigate' || call.toolName === 'browser_batch_actions';
              const isLongRunningTool =
                call.toolName === 'run_bash' ||
                isNavOrBatch ||
                call.toolName === 'browser_checkout_and_extract_qr';
              const toolTimeoutMs = isColdBrowserStart ? 90000 : isNavOrBatch ? 60000 : isLongRunningTool ? 45000 : 18000;
              return await Promise.race([
                targetTool.execute(args),
                new Promise<string>((_, reject) =>
                  setTimeout(() => reject(new Error(`Tool "${call.toolName}" timed out after ${Math.round(toolTimeoutMs / 1000)}s.`)), toolTimeoutMs)
                ),
              ]);
            };

            try {
              if (call.toolName === 'browser_eval') browserEvalCalls += 1;
              result = await runToolOnce();
              if (
                typeof result === 'string' &&
                (result.startsWith('Error') || result.startsWith('Failed')) &&
                isSandboxUnavailableError(result)
              ) {
                if (await recoverSandboxIfNeeded(result)) {
                  const retryTarget = tools[call.toolName] || targetTool;
                  result = await retryTarget.execute(args);
                }
              }
              console.log(`[Tool] ${call.toolName} completed.`);
            } catch (err: any) {
              const errMsg = String(err?.message || err || '');
              if (call.toolName.startsWith('browser_') && /timed out|timeout|protocol|websocket|closed|detached/i.test(errMsg)) {
                console.warn(`[Agent] Resetting wedged browser CDP connection after ${call.toolName} failure: ${errMsg}`);
                await browser.resetConnection().catch(() => {});
              }
              if (await recoverSandboxIfNeeded(err)) {
                try {
                  const retryTarget = tools[call.toolName] || targetTool;
                  result = await retryTarget.execute(args);
                  console.log(`[Tool] ${call.toolName} completed after sandbox recovery.`);
                } catch (retryErr: any) {
                  result = `Error executing tool: ${retryErr.message || retryErr}`;
                  console.error(`[Tool] Retry Error:`, retryErr);
                }
              } else {
                result = `Error executing tool: ${err.message || err}`;
                console.error(`[Tool] Error:`, err);
              }
            }
          }
        }

        const isToolError = typeof result === 'string' && (result.startsWith('Error') || result.includes('Failed'));
        const isBrowserTool = call.toolName.startsWith('browser_');

        if (isToolError) {
          if (isBrowserTool) {
            consecutiveBrowserErrors++;
            // Only escalate to slow visual screenshot if browser fails 2+ times consecutively
            if (consecutiveBrowserErrors >= 2) {
              lastActionHadError = true;
              console.warn(`⚠️ [Agent] Repeated issue in "${call.toolName}" (${consecutiveBrowserErrors}x). Enabling last-resort visual inspection for next turn.`);
            } else {
              lastActionHadError = false;
              console.log(`[Agent] Minor selector issue in "${call.toolName}" (1st attempt). Providing fast DOM selector hints without screenshot delay.`);
            }
          } else {
            lastActionHadError = true;
            console.warn(`⚠️ [Agent] Issue detected in "${call.toolName}". Enabling visual inspection for next turn.`);
          }
        } else {
          lastActionHadError = false;
          if (isBrowserTool) {
            consecutiveBrowserErrors = 0;
          }
        }

        if (
          call.toolName === 'browser_extract_qr_code' ||
          call.toolName === 'browser_checkout_and_extract_qr' ||
          call.toolName === 'browser_batch_actions'
        ) {
          if (typeof result === 'string' && result.includes('Successfully extracted UPI payment link')) {
            screenshotDelivered = true;
          } else if (call.toolName !== 'browser_batch_actions') {
            // Enable visual inspection on the next turn so the agent can see if "Generate QR" or "UPI" needs to be clicked
            forceVisualInspection = true;
          }
        } else if (call.toolName === 'browser_screenshot') {
          if (isQrOrPaymentLinkTask && !screenshotDelivered) {
            const autoQr = await browser.checkoutAndExtractQr(16000).catch(() => '');
            if (autoQr.includes('Successfully extracted UPI payment link')) {
              screenshotDelivered = true;
              result = autoQr;
            }
          } else if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
            screenshotDelivered = true;
            if (requestsScreenshot && !isQrOrPaymentLinkTask) {
              isFinish = true;
              finishSummary = 'Here is a fresh look at the page for you!';
            }
          }
          forceVisualInspection = true;
        } else if (call.toolName === 'send_sandbox_image') {
          if (typeof result === 'string' && result.includes('Successfully delivered image')) {
            screenshotDelivered = true;
          }
          forceVisualInspection = true;
        } else if (call.toolName === 'desktop_screenshot') {
          if (isQrOrPaymentLinkTask && !screenshotDelivered) {
            const autoQr = await browser.checkoutAndExtractQr(16000).catch(() => '');
            if (autoQr.includes('Successfully extracted UPI payment link')) {
              screenshotDelivered = true;
              result = autoQr;
            }
          } else if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
            screenshotDelivered = true;
          }
          forceVisualInspection = true;
        }

        if (call.toolName === 'finish') {
          let summaryStr = String(args.summary || '');
          const upiMatch = summaryStr.match(/(upi:\/\/pay\?[^\s"'>)\]]+)/i);
          if (upiMatch?.[1] && !screenshotDelivered) {
            const delivered = await browser.deliverStandaloneQrForUri(upiMatch[1]);
            if (delivered) {
              screenshotDelivered = true;
            }
          }

          if (isQrOrPaymentLinkTask && !screenshotDelivered && browser.isOpen()) {
            log('🔍 Advancing checkout & extracting UPI QR code...');
            const autoQr = await browser.checkoutAndExtractQr(16000).catch(() => '');
            if (autoQr.includes('Successfully extracted UPI payment link')) {
              screenshotDelivered = true;
              summaryStr = `${summaryStr ? summaryStr + '\n\n' : ''}${autoQr}`;
              args.summary = summaryStr;
            }
          }

          const isErrorSummary = /fail|error|unable|cannot|could not|crashed|aborted|segmentation fault|out of memory|killed/i.test(summaryStr);
          if (requestsScreenshot && !screenshotDelivered && !isErrorSummary && finishVisualRejections < 2) {
            finishVisualRejections++;
            console.warn(`[Agent] finish called, but user explicitly requested an image/QR/screenshot which has not been captured yet! (rejection ${finishVisualRejections}/2)`);
            isFinish = false;
            result = isQrOrPaymentLinkTask
              ? 'Error: The user requested a QR code or UPI payment link, and it has not been delivered yet! Call "browser_checkout_and_extract_qr" or "browser_extract_qr_code" before calling finish.'
              : 'Error: The user explicitly requested an image or screenshot. You have NOT delivered an image yet! You MUST call send_sandbox_image (for sandbox/Blender renders), desktop_screenshot (for desktop apps), or browser_screenshot (for web pages) before you can finish the task.';
          } else {
            isFinish = true;
            finishSummary = args.summary || (typeof result === 'string' ? result : JSON.stringify(result));
          }
        }

        const safeValue =
          typeof result === 'string'
            ? result
            : result === undefined
            ? 'undefined'
            : (JSON.stringify(result) ?? '');

        toolResults.push({
          type: 'tool-result',
          toolCallId: call.toolCallId,
          toolName: call.toolName,
          output: {
            type: 'text',
            value: safeValue
          }
        });
        if (isFinish) break;
      }

      const toolMsg: ModelMessage = {
        role: 'tool',
        content: toolResults
      };
      messages.push(toolMsg);
      await saveMessage(chatId, 'tool', toolMsg.content);

      if (isFinish) {
        console.log(`[Agent] Task finished! Summary: ${finishSummary}`);
        try {
          const curUrl = browser.getCurrentUrl();
          if (curUrl) recordTaskLoginActivity(curUrl, task, finishSummary);
        } catch {}
        await browser.checkpointSessionBeforePause().catch(() => {});
        if (shouldCloseBrowser) {
          await browser.close().catch(() => {});
        }
        return finishSummary;
      }
    } else {
      const textTrim = (response.text || '').trim();
      const reasoningText = response.reasoningText || (response as any).reasoning || '';
      const reasoningTrim = typeof reasoningText === 'string' ? reasoningText.trim() : '';

      // If text is empty, check if reasoning content was generated
      if (!textTrim) {
        if (reasoningTrim) {
          consecutiveThinkingOnlyTurns++;
          console.log(`[Agent] Model returned reasoning block without text or tools on step ${steps} (${consecutiveThinkingOnlyTurns}/3). Preserving assistant turn.`);
          log(`💭 Thinking: ${reasoningTrim.slice(0, 150)}...`);

          const respReasoningPart = response.responseMessages
            ?.flatMap((m: any) => Array.isArray(m.content) ? m.content : [])
            ?.find((p: any) => p?.type === 'reasoning');
          const providerOptions = respReasoningPart?.providerOptions || (response as any).providerMetadata;

          const reasoningBlock: any = { type: 'reasoning', text: reasoningTrim };
          if (providerOptions) reasoningBlock.providerOptions = providerOptions;

          const assistantTurn: ModelMessage = {
            role: 'assistant',
            content: [reasoningBlock]
          };
          messages.push(assistantTurn);
          await saveMessage(chatId, 'assistant', assistantTurn.content);

          if (consecutiveThinkingOnlyTurns >= 3) {
            log('🛑 [Agent] Stopping task: model returned 3 thinking-only responses without acting.');
            if (shouldCloseBrowser) await browser.close().catch(() => {});
            return 'Task stopped: Model returned 3 consecutive thinking-only responses without taking action.';
          }

          consecutiveSilentTurns = 0;
          messages.push({
            role: 'user',
            content: '[System Note]: You have completed your reasoning/planning. You MUST now call a tool (run_bash, browser_navigate, browser_click, finish, etc.) to execute the action.'
          });
          continue;
        }


        // Neither text nor reasoning nor tools were produced: silent/empty turn
        consecutiveSilentTurns++;
        console.warn(`[Agent] Model returned empty response (silent turn ${consecutiveSilentTurns}/3) on step ${steps}.`);

        if (consecutiveSilentTurns >= 3) {
          log('🛑 [Agent] Stopping task: 3 consecutive silent/empty attempts detected without action.');
          if (shouldCloseBrowser) await browser.close().catch(() => {});
          return 'Task stopped: Model returned 3 consecutive empty responses without taking action.';
        }

        messages.push({
          role: 'user',
          content: '[System Note]: You did not call any tools or output any action. Please proceed with executing the task using the available web browser or desktop tools.'
        });
        continue;
      }

      // Valid text returned: reset consecutive counters
      consecutiveSilentTurns = 0;

      const assistantContent: any = reasoningTrim
        ? [{ type: 'reasoning', text: reasoningTrim }, { type: 'text', text: response.text }]
        : response.text;

      // If no actions have been executed yet and the user requested an action, do not conclude on pure speech:
      const isActionRequest = /navigate|open|go to|search|find|click|scroll|login|type|screenshot|screen\s*shot|blinkit|fast\.com|run|execute|install|render|create|build|generate|download|code|script|bash|terminal|blender/i.test(task);
      if (!initialThoughtPrompted && recentActions.length === 0 && isActionRequest) {
        console.log(`[Agent] Model generated thoughts without calling tools on action request. Prompting to execute.`);
        initialThoughtPrompted = true;
        messages.push({ role: 'assistant', content: assistantContent });
        messages.push({
          role: 'user',
          content: '[System Note]: You stated your thought, but you have not executed any tools yet. Please call the appropriate browser or desktop tool to perform the action.'
        });
        continue;
      }

      // If user requested a screenshot or image, prompt to deliver it (capped at 2 visual nudges to avoid runaway loops)
      if (requestsScreenshot && !screenshotDelivered) {
        visualNudges++;
        if (visualNudges <= 2) {
          console.log(`[Agent] Model replied text without screenshot on visual-request task (nudge ${visualNudges}/2). Prompting for screenshot/image.`);
          messages.push({ role: 'assistant', content: assistantContent });
          messages.push({
            role: 'user',
            content: '[System Note]: The user specifically asked for an image or screenshot. Please deliver the image using send_sandbox_image, desktop_screenshot, or browser_screenshot before finishing.'
          });
          continue;
        }
        console.log(`[Agent] Model replied text without screenshot after 2 visual nudges. Concluding with model response.`);
      }

      // If the model generated text and no further tool execution is needed, then it has truly answered
      console.log(`[Agent] Assistant replied without tools: "${response.text}"`);
      const msg: ModelMessage = { role: 'assistant', content: assistantContent };
      messages.push(msg);
      if (reasoningTrim) {
        await saveMessage(chatId, 'assistant', [{ type: 'reasoning', text: reasoningTrim }]);
      }
      try {
        const curUrl = browser.getCurrentUrl();
        if (curUrl) recordTaskLoginActivity(curUrl, task, response.text || '');
      } catch {}
      await browser.checkpointSessionBeforePause().catch(() => {});
      if (shouldCloseBrowser) {
        await browser.close().catch(() => {});
      }
      return response.text || "Task completed.";
    }
  }

  await browser.checkpointSessionBeforePause().catch(() => {});
  if (shouldCloseBrowser) {
    await browser.close().catch(() => {});
  }
  return context.stop ? "Task was manually stopped by the user." : "Task completed.";
}
