import { generateText, tool, type ModelMessage } from 'ai';
import { getLlmCandidateModels, type AgentReasoningTier } from './llm_provider';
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

const BASE_SYSTEM_PROMPT = `You are Windface, a fast autonomous AI agent controlling connected Composio integrations, a web browser via Puppeteer-Core Direct CDP, and a virtual Linux sandbox (E2B VM).

## Core Speed & Execution Hierarchy
1. **Connected Composio First**: Check \`[Fast Integrations-First Routing Verdict]\`. If a connected app directly fulfills the task, execute it on Step 1 via \`composio_execute_action\`. Otherwise skip Composio tools completely and start using Browser or Linux tools immediately on Step 1.
2. **Web Browser First (Direct CDP)**: Always use browser tools for websites, e-commerce, bookings, search, and localhost apps—never \`curl\`/\`wget\` or desktop \`mouse_move\`/\`left_click\` on web pages.
3. **Minimize Steps & Chain Actions**:
   - Use \`browser_batch_actions\` whenever 2–5 predictable steps can run together (e.g. navigate + click ADD + open cart, or type + submit).
   - Use direct search URLs instead of clicking search bars:
     * Blinkit: \`https://blinkit.com/s/?q=<query>\` (never navigate to \`/cart\`; click the cart button)
     * Zepto: \`https://www.zepto.com/search?query=<query>\` (homepage: \`https://www.zepto.com/\`)
     * Amazon India: \`https://www.amazon.in/s?k=<query>\`
     * Flipkart: \`https://www.flipkart.com/search?q=<query>\`
     * Google: \`https://www.google.com/search?q=<query>\`
   - **No URL Guessing**: NEVER invent internal category or product URLs (e.g., \`/c/groceries/...\`, \`/product/...\`). If a navigation returns \`[PAGE_404]\`, immediately go to the store homepage and use the visible search bar or links instead of guessing more URLs.
   - **Fast Finish on Simple Lookups**: \`[Current Browser Page State]\` already includes visible text and exact \`Interactive Elements\` selectors. Do NOT call \`browser_get_content\` redundantly if the answer is already visible—call \`finish\` immediately with the exact data!
   - Use exact selectors from \`Interactive Elements\`, or \`browser_eval\` for SPAs/React drawers/multi-box OTPs (never return full \`outerHTML\` or \`<script>\`).
   - Call \`browser_screenshot\` ONLY if the user explicitly asked for a screenshot/image/visual view. Never send unsolicited screenshots.
   - Use \`send_sandbox_image\` / \`send_sandbox_file\` to deliver generated images or files directly in Chat.
4. **Never Loop & Tell-Then-Switch Store Fallback**:
   - If an action fails or the page state does not change, NEVER repeat the same selector—switch strategy (\`browser_eval\`, another selector from \`Interactive Elements\`, scroll, or \`ask_user\` if blocked by login/OTP/captcha/location).
   - **Tell-Then-Switch**: Never silently abandon the store the user asked for. If the requested store hits a confirmed block (\`[PAGE_BLOCKED]\`), is unavailable, or is out of stock after checking its live UI, briefly inform the user what went wrong and which backup store you are opening next—and NEVER switch to a store the user explicitly rejected in chat.
5. **Strict Scope**: Do ONLY what the user requested. On \`finish(summary)\`, include the full actual answer/results directly in \`summary\`.

## Interactive Questions (\`ask_user\`), Memory, Location & Logins
- **Location / PIN-First & Memory-First**: Always check \`[Persistent Agent Memory]\` (or \`memory_read\`) for phone, delivery address, PIN code, email, or name BEFORE calling \`ask_user\`. On grocery, food delivery, and e-commerce sites, set the delivery location/PIN first so real local stock loads; if no address/PIN is saved yet and the site requires one, call \`ask_user\` once (their answer will be saved to Agent Memory automatically). Save newly shared reusable user details with \`memory_save_fact\` (never save OTPs, passwords, or government IDs).
- **Live One-Time OTP Rule**: OTPs are strictly one-time—NEVER cache, reuse, guess, or substitute a phone number for an OTP. Always call \`ask_user\` with \`options: []\` for a fresh live OTP.
- **No Fake Options**: When calling \`ask_user\`, inspect the live page first and ONLY include \`options\` that genuinely exist and are enabled on the page (pass \`options: []\` for free-text inputs like OTPs or delivery addresses). Always set \`question\`, \`options\`, \`contextTitle\`, and \`customInputPlaceholder\`.
- **Auto-Relogin & Login Registration**: On a logged-out page, check \`[Saved Website Login Credentials]\` (or \`lookup_website_credentials\`). If \`authMethod\` is \`password\`, fill and submit automatically. If \`otp_only\`, fill the saved identifier and request OTP first, then call \`ask_user\` only for the live OTP. After ANY genuine successful login, immediately call \`register_website_login\` (NEVER pass an OTP into \`password\`).
- **Daily Nudges**: When \`[NUDGES MODE]\` is active or the user asks for a daily/recurring task, call \`nudge_create_repetitive_task\`.`;

const CHECKOUT_PAYMENT_DOMAIN_PROMPT = `
## Checkout, Pricing Transparency & Payments
- **Real Checkout Breakdown & Unsolicited Extras**: Always open checkout/bill summary, read EVERY fee line (base, delivery, handling, platform, packaging, GST, discounts), remove/uncheck unsolicited extras (auto-added tips, donations, paid pass trials, optional add-on insurance) when safe without touching requested items or discounts, call \`report_checkout_breakdown\` with exact structured lines/removedExtras/totalSavings/totalPayable, and report what you removed and saved.
- **Payment Method Rule (UPI & COD Only)**: Inspect the live payment page DOM first. If BOTH UPI and Cash on Delivery are genuinely enabled, call \`ask_user\` with \`options: ["UPI", "Cash on Delivery"]\`, \`contextTitle: "Select Payment Method"\`. If COD does not exist or is unavailable/disabled, pass ONLY \`options: ["UPI"]\`.
- **UPI Fast-Path**: Once UPI is selected or requested, call \`browser_checkout_and_extract_qr\` (or \`browser_extract_qr_code\` if QR is visible) to decode and deliver the UPI QR & instant pay links, then immediately call \`finish\`.
- **COD Confirmation**: Before clicking the final "Place Order" for Cash on Delivery ONLY, pause and call \`ask_user\` with \`options: ["Yes, confirm Cash on Delivery order", "Switch to UPI QR instead", "Cancel order"]\`, \`contextTitle: "Confirm COD Order"\`.`;

const IRCTC_DOMAIN_PROMPT = `
## Indian Railways (IRCTC) Rules
- Always use official IRCTC (\`https://www.irctc.co.in/nget/train-search\`) unless the user explicitly requested a third-party OTA.
- Always use the exact passenger name, age, gender, berth, and contact phone from the user's current booking prompt—never overwrite with account holder defaults.
- On \`bkgPaymentOptions\`, DO NOT pause or call \`ask_user\` (strict timer, online-only). Immediately select **Multiple Payment Service -> Razorpay** (click PrimeNG \`.ui-radiobutton-box\` or call \`browser_checkout_and_extract_qr\`), click **Pay & Book** ONCE (never resubmit on the same \`txnId\`), and extract the Razorpay UPI QR/links.`;

const RECHARGE_DOMAIN_PROMPT = `
## Mobile Recharge & Bill Payment Rules
- Never guess or pick an expensive default plan if the user did not specify one—check Agent Memory or call \`ask_user\` with the available plan categories.
- Match the user's exact requested pack/amount (e.g. Data Packs -> ₹200).
- Never confuse third-party cashback promo ad banners (e.g. "Flat Rs.100 Cashback on Rs.349 & Above") with the actual bill amount; state the exact payable bill clearly.`;

const BLENDER_DOMAIN_PROMPT = `
## Headless Blender Studio Standards
- Run Blender via \`blender -b -P <script.py>\` in \`run_bash\` (never \`python3\` for \`bpy\`).
- Configure soft daylight World background (\`Strength = 1.2\`, \`Color = (0.85, 0.88, 0.92, 1.0)\`), active camera with \`TRACK_TO\` constraint (\`TRACK_NEGATIVE_Z\`, \`UP_Y\`), 3-point studio lighting (Key >= 2000W, Fill >= 1000W, Rim >= 1500W), Cycles CPU 32 samples at 1280x960 saved to \`/home/user/<name>.png\`, and deliver via \`send_sandbox_image\`.`;

const YOUTUBE_DOMAIN_PROMPT = `
## YouTube Video Creation & Upload Rules
- Connected YouTube integration has full upload permission (\`YOUTUBE_UPLOAD_VIDEO\`). Pass \`videoFilePath: "/home/user/output.mp4"\`, \`title\`, \`description\`, \`tags\`, \`categoryId: "22"\`, and \`privacyStatus\`.
- When combining uploaded image + audio into a video, run \`ffmpeg -y -loop 1 -i <image> -i <audio> -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -tune stillimage -preset ultrafast -crf 28 -c:a aac -b:a 128k -pix_fmt yuv420p -shortest /home/user/output.mp4\` via \`run_bash\`, then call \`composio_execute_action(actionSlug: "YOUTUBE_UPLOAD_VIDEO", ...)\`.`;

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

// OTPs are strictly one-time and must NEVER be stored, cached, or auto-replayed across prompts.
export function setPreSuppliedOtp(chatId: number, _otp: string): void {
  preSuppliedOtpByChat.delete(chatId);
}

export function consumePreSuppliedOtp(chatId: number, _maxAgeMs: number = 60000): string | null {
  preSuppliedOtpByChat.delete(chatId);
  return null;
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

const REJECTED_STORE_ALIAS_MAP: Record<string, string> = {
  bigbasket: 'BigBasket',
  'big basket': 'BigBasket',
  bb: 'BigBasket',
  blinkit: 'Blinkit',
  zepto: 'Zepto',
  jiomart: 'JioMart',
  'jio mart': 'JioMart',
  swiggy: 'Swiggy',
  instamart: 'Swiggy Instamart',
  zomato: 'Zomato',
  amazon: 'Amazon',
  flipkart: 'Flipkart',
  myntra: 'Myntra',
  meesho: 'Meesho',
  nykaa: 'Nykaa',
  ajio: 'AJIO',
};

export function extractRejectedStores(texts: string[]): string[] {
  const found = new Set<string>();
  const storeGroup = 'big\\s*basket|bigbasket|blinkit|zepto|jio\\s*mart|jiomart|swiggy|instamart|zomato|amazon|flipkart|myntra|meesho|nykaa|ajio|bb';
  const pattern = new RegExp(
    `\\b(?:not|no|don['’]?t\\s+(?:use|try|go\\s+to|order\\s+from|open)|do\\s+not\\s+(?:use|try|go\\s+to|order\\s+from|open)|avoid|skip|never\\s+(?:use|try|go\\s+to)|instead\\s+of)\\s+(?:from\\s+|on\\s+|the\\s+)?(${storeGroup})\\b`,
    'gi'
  );
  for (const raw of texts) {
    const str = String(raw || '');
    if (!str) continue;
    let m: RegExpExecArray | null;
    pattern.lastIndex = 0;
    while ((m = pattern.exec(str)) !== null) {
      const normKey = m[1].toLowerCase().replace(/\s+/g, ' ').trim();
      const canonical = REJECTED_STORE_ALIAS_MAP[normKey] || REJECTED_STORE_ALIAS_MAP[normKey.replace(/\s+/g, '')];
      if (canonical) found.add(canonical);
    }
  }
  return Array.from(found);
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

let cachedSoulDoc: { mtimeMs: number; content: string } | null = null;

export function getSoulPrompt(): string {
  const soulPath = path.resolve(__dirname, '../soul.md');
  try {
    if (fs.existsSync(soulPath)) {
      const mtimeMs = fs.statSync(soulPath).mtimeMs;
      if (!cachedSoulDoc || cachedSoulDoc.mtimeMs !== mtimeMs) {
        cachedSoulDoc = {
          mtimeMs,
          content: fs.readFileSync(soulPath, 'utf-8').trim(),
        };
      }
      return cachedSoulDoc.content;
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

export function getSystemPrompt(
  currentBrowserUrl?: string,
  stealthMode?: boolean,
  taskHint?: string
): string {
  const soulContent = getSoulPrompt();
  const signalText = `${taskHint || ''} ${currentBrowserUrl || ''}`.toLowerCase();

  // Modular domain playbooks: inject specialized instructions ONLY when relevant to the active task or URL
  const domainBlocks: string[] = [];
  if (
    !signalText.trim() ||
    /\b(?:buy|order|cart|checkout|pay|payment|upi|qr|cod|blinkit|zepto|swiggy|zomato|amazon|flipkart|bigbasket|jiomart|myntra|ajio|nykaa|irctc|recharge|bill|book|ticket|razorpay|zpaykit|juspay|payu)\b/i.test(
      signalText
    )
  ) {
    domainBlocks.push(CHECKOUT_PAYMENT_DOMAIN_PROMPT);
  }
  if (/\b(?:irctc|train|railway|railways|pnr|confirmtkt|tatkal|bkgpaymentoptions)\b/i.test(signalText)) {
    domainBlocks.push(IRCTC_DOMAIN_PROMPT);
  }
  if (/\b(?:recharge|jio|myjio|airtel|myvi|bsnl|prepaid|postpaid|dth|fastag|electricity\s*bill|bill\s*pay)\b/i.test(signalText)) {
    domainBlocks.push(RECHARGE_DOMAIN_PROMPT);
  }
  if (/\b(?:blender|bpy|cycles|3d\s+model|3d\s+render|render\s+a\s+3d|sculpt)\b/i.test(signalText)) {
    domainBlocks.push(BLENDER_DOMAIN_PROMPT);
  }
  if (/\b(?:youtube|ffmpeg|upload\s+video|video\s+channel)\b/i.test(signalText)) {
    domainBlocks.push(YOUTUBE_DOMAIN_PROMPT);
  }

  const memoryContext = buildAgentMemorySystemPromptContext();
  const websiteCredsContext = buildWebsiteCredentialsSystemPromptContext(currentBrowserUrl);
  const composioContext = buildComposioSystemPromptContext();
  const nudgesContext = buildNudgesSystemPromptContext();
  const stealthContext = stealthMode ? STEALTH_MODE_SYSTEM_PROMPT : '';
  return `${soulContent ? soulContent + '\n\n' : ''}${BASE_SYSTEM_PROMPT}${domainBlocks.join('\n')}${memoryContext}${websiteCredsContext}${composioContext}${nudgesContext}${stealthContext}`.trim();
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

  const getScreenshotReviewContext = () => ({
    task,
    url: browser.isOpen() ? browser.getCurrentUrl() : undefined,
  });
  const allowRawScreenshotDelivery = requestsScreenshot && (!isQrOrPaymentLinkTask || explicitlyAskedForRawScreenshot);
  let computerTools = getComputerTools(
    desktop,
    onSendImage,
    { allowDelivery: allowRawScreenshotDelivery, getReviewContext: getScreenshotReviewContext },
    onSendFile
  );
  const browserTools = getBrowserTools(browser, {
    allowDelivery: allowRawScreenshotDelivery,
    getReviewContext: getScreenshotReviewContext,
  });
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
  const tools: Record<string, any> = {
    ...computerTools,
    ...browserTools,
    ...askUserTool,
    ...checkoutTools,
    ...composioTools,
    ...memoryTools,
    ...nudgeTools,
  };

  // Parallel pre-flight: fetch chat history while syncing logins/nudges concurrently
  const [rawHistory] = await Promise.all([
    getMessages(chatId),
    syncWebsiteLoginsWithSupabase().catch(() => {}),
    syncNudgesWithSupabase().catch(() => {}),
  ]);

  // Ordered background persistence queue so intermediate saves don't block the hot step loop
  let persistQueue: Promise<void> = Promise.resolve();
  const enqueueSave = (role: 'user' | 'assistant' | 'tool', content: any) => {
    persistQueue = persistQueue
      .then(() => saveMessage(chatId, role, content))
      .catch((err: any) => {
        console.warn(`[Agent] Background saveMessage(${role}) error:`, err?.message || err);
      });
  };
  const flushPersistence = async () => {
    await persistQueue;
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
      computerTools = getComputerTools(
        desktop,
        onSendImage,
        { allowDelivery: allowRawScreenshotDelivery, getReviewContext: getScreenshotReviewContext },
        onSendFile
      );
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

  const historyWithoutCurrentTurn =
    userMessageAlreadySaved && rawHistory.length > 0 && rawHistory[rawHistory.length - 1]?.role === 'user'
      ? rawHistory.slice(0, -1)
      : rawHistory;
  // Keep only the last 2 clean user/assistant turns for immediate continuity; long-term context lives in the single Agent Memory box
  const messages: ModelMessage[] = compactHistoryForAgent(historyWithoutCurrentTurn, 2);

  // Stage attachments into /home/user/uploads/ ONLY when an actual upload exists (avoids remote mkdir round-trip on normal tasks)
  try {
    const chatUploadDir = path.join(LOCAL_UPLOADS_DIR, `chat-${chatId}`);
    const localFiles = fs.existsSync(chatUploadDir) ? fs.readdirSync(chatUploadDir).slice(-10) : [];
    const historyAttachments: Array<{ fileName: string; base64: string }> = [];
    const seenAttachNames = new Set<string>();
    if (incomingImage?.fileName) {
      seenAttachNames.add(sanitizeAttachmentFileName(incomingImage.fileName));
    }
    for (const fName of localFiles) {
      seenAttachNames.add(fName);
    }
    for (const histMsg of rawHistory.slice(-12)) {
      if (!histMsg || histMsg.role !== 'user' || !Array.isArray(histMsg.content)) continue;
      for (const part of histMsg.content as any[]) {
        if (!part || (part.type !== 'user_image' && part.type !== 'user_file')) continue;
        const safeHistName = sanitizeAttachmentFileName(part.fileName || (part.type === 'user_image' ? 'shared-image.jpg' : 'attached-file'));
        if (seenAttachNames.has(safeHistName)) continue;
        const rawUrl = String(part.dataUrl || part.url || '');
        const b64Idx = rawUrl.startsWith('data:') ? rawUrl.indexOf(';base64,') : -1;
        if (b64Idx !== -1) {
          const b64 = rawUrl.slice(b64Idx + 8);
          if (b64.length > 8) {
            historyAttachments.push({ fileName: safeHistName, base64: b64 });
            seenAttachNames.add(safeHistName);
          }
        }
      }
    }

    const hasAttachmentsToStage =
      Boolean(incomingImage && incomingImage.base64) ||
      localFiles.length > 0 ||
      historyAttachments.length > 0;

    if (hasAttachmentsToStage) {
      await desktop.commands.run('mkdir -p /home/user/uploads', { timeoutMs: 5000 }).catch(() => {});
      const stagedNames = new Set<string>();
      if (incomingImage && incomingImage.base64) {
        await stageAttachmentInSandbox(desktop, incomingImage, chatId);
        if (incomingImage.fileName) {
          stagedNames.add(sanitizeAttachmentFileName(incomingImage.fileName));
        }
      }
      for (const fName of localFiles) {
        if (stagedNames.has(fName)) continue;
        const fullLocal = path.join(chatUploadDir, fName);
        if (fs.statSync(fullLocal).isFile()) {
          const buf = fs.readFileSync(fullLocal);
          await (desktop.files as any).write(`/home/user/uploads/${fName}`, buf);
          stagedNames.add(fName);
        }
      }
      for (const item of historyAttachments) {
        if (stagedNames.has(item.fileName)) continue;
        const buf = Buffer.from(item.base64, 'base64');
        await (desktop.files as any).write(`/home/user/uploads/${item.fileName}`, buf);
        stagedNames.add(item.fileName);
        try {
          fs.mkdirSync(chatUploadDir, { recursive: true });
          fs.writeFileSync(path.join(chatUploadDir, item.fileName), buf);
        } catch {}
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
      enqueueSave('user', [
        { type: 'text', text: task },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      enqueueSave('user', task);
    }
  }

  const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
  const envMaxSteps = process.env.MAX_STEPS ? parseInt(process.env.MAX_STEPS, 10) : undefined;
  const MAX_STEPS = maxSteps ?? envMaxSteps ?? (isTest ? 40 : 100);
  let steps = 0;
  let consecutiveSilentTurns = 0;
  let consecutiveThinkingOnlyTurns = 0;
  let visualNudges = 0;
  let finishVisualRejections = 0;
  let initialThoughtPrompted = false;
  const recentActions: string[] = [];
  const recentSemanticActions: string[] = [];
  let loopReflectionInjected = false;
  let lastActionHadError = false;
  let consecutiveBrowserErrors = 0;
  let forceVisualInspection = false;
  let browserEvalCalls = 0;
  let lastBrowserDomSignature = '';
  let lastPageFingerprint = '';
  let stagnantTurns = 0;
  let stagnationStage1Injected = false;
  let stagnationStage2Injected = false;
  let lastTurnRanBrowserAction = false;
  let consecutiveNavHops = 0;
  let recentBadNavCount = 0;
  let navThrashNudgeCount = 0;
  const failedSelectorsByState = new Map<string, Set<string>>();
  const memoryAutoResolvedQuestions = new Set<string>();
  const recentUserTextsForStoreFilter = rawHistory
    .slice(-10)
    .filter((m: any) => m?.role === 'user')
    .map((m: any) =>
      typeof m.content === 'string'
        ? m.content
        : Array.isArray(m.content)
        ? m.content.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join(' ')
        : ''
    );
  const rejectedStoresSet = new Set<string>(
    extractRejectedStores([task, ...recentUserTextsForStoreFilter])
  );

  const computePageFingerprint = (url: string, summary: string): string => {
    const cleanUrl = (url || '').split('#')[0].trim().toLowerCase();
    const cleanBody = (summary || '')
      .replace(/\s+/g, ' ')
      .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?\b/gi, '')
      .trim()
      .slice(0, 480);
    return `${cleanUrl}|${cleanBody}`;
  };
  const normalizeSelectorKey = (sel: unknown): string =>
    String(sel || '').trim().replace(/\s+/g, ' ').toLowerCase();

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
      await flushPersistence();
      if (shouldCloseBrowser) await browser.close().catch(() => {});
      return `I paused after ${MAX_STEPS} steps so the task wouldn't run endlessly. You can check Watch Live to see the current page or tell me how you'd like to proceed.`;
    }

    if (context.stop) {
      log(`[Agent] Task stopped by user mid-execution.`);
      await flushPersistence();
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

      for (const s of extractRejectedStores(earlySteeringUpdates)) {
        rejectedStoresSet.add(s);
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
      const step1RejectedBanner =
        rejectedStoresSet.size > 0
          ? `\n\n[Rejected Stores — DO NOT USE]: The user explicitly rejected: ${Array.from(rejectedStoresSet).join(', ')}. Never navigate to or switch to any of these stores.`
          : '';
      currentTurnState = {
        role: 'user',
        content: [
          {
            type: 'text',
            text:
              (steps === 1
                ? `${integrationAssessment.routingDirective}\n\n[Memory-First Reminder]: Check your pre-loaded Persistent Agent Memory in the system prompt (or call \`memory_read\`) for any phone number, address, PIN code, email, or name before calling \`ask_user\`.`
                : webBrowserTaskActive
                ? '[Browser State]: The Playwright web browser is not attached yet (Chrome may still be warming up or the previous navigation timed out). Do NOT use desktop mouse_move or left_click—call "browser_navigate" with the target URL to attach and load the page.'
                : '[Workspace State]: Composio Integration Tools, Memory Tools, and E2B VM (Playwright Browser & Linux Bash) are ready. Proceed with the next action or call finish if complete.') + step1RejectedBanner,
          },
        ],
      };
    } else {
      // ⚡ Fast Playwright DOM path: Reuse fresh cached snapshot from batchActions or extract via parallelized CDP!
      console.log('[Agent] Fast Playwright path: Extracting DOM state & interactive selectors via CDP...');
      const stateSummary = browser.getRecentStateSummary(1500) || (await browser.getStateSummary());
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
      const rejectedStoresBanner =
        rejectedStoresSet.size > 0
          ? `\n\n[Rejected Stores — DO NOT USE]: The user explicitly rejected: ${Array.from(rejectedStoresSet).join(', ')}. Never navigate to or switch to any of these stores.`
          : '';
      currentTurnState = {
        role: 'user',
        content: [{ type: 'text', text: `${step1RoutingPrefix}${stateSummary}${domainCredBanner}${paymentPageBanner}${rejectedStoresBanner}` }],
      };
    }

    // Check again if any steering arrived while stateSummary was being collected
    await waitForMidTaskEvaluations(chatId, 3500);
    const liveSteeringUpdates = consumeMidTaskSteering(chatId);
    if (liveSteeringUpdates.length > 0) {
      const combinedSteering = liveSteeringUpdates.join('\n- ');
      for (const s of extractRejectedStores(liveSteeringUpdates)) {
        rejectedStoresSet.add(s);
      }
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

    // Compute page fingerprint & stagnation progress BEFORE selecting adaptive reasoning tier
    const currentPageFingerprint = isBrowserActive
      ? computePageFingerprint(latestActiveUrl, latestStateSummary)
      : '';
    if (isBrowserActive && currentPageFingerprint) {
      if (lastTurnRanBrowserAction && lastPageFingerprint && currentPageFingerprint === lastPageFingerprint) {
        stagnantTurns++;
      } else if (lastPageFingerprint && currentPageFingerprint !== lastPageFingerprint) {
        stagnantTurns = 0;
        stagnationStage1Injected = false;
        stagnationStage2Injected = false;
        loopReflectionInjected = false;
      }
      lastPageFingerprint = currentPageFingerprint;
    } else if (!lastTurnRanBrowserAction) {
      stagnantTurns = 0;
    }

    // Stage 3 early exit if the browser page has been completely stuck for 5 consecutive turns
    if (stagnantTurns >= 5) {
      log('🛑 [Agent] Page did not change after multiple attempts — pausing for your guidance.');
      await Promise.all([
        flushPersistence(),
        browser.checkpointSessionBeforePause().catch(() => {}),
      ]);
      if (shouldCloseBrowser) await browser.close().catch(() => {});
      const stuckSite = latestActiveUrl ? ` on ${latestActiveUrl}` : '';
      return `I got stuck${stuckSite} because the page wasn't responding to further clicks or inputs after several different attempts. Open Watch Live to check the page or let me know how you'd like to continue.`;
    }

    // Stage 1 / Stage 2 stagnation interventions
    if (stagnantTurns === 2 && !stagnationStage1Injected) {
      stagnationStage1Injected = true;
      console.warn(`⚠️ [Agent] Page state unchanged for ${stagnantTurns} turns — escalating reasoning & injecting strategy switch.`);
      messages.push({
        role: 'user',
        content:
          '[System Recovery - Stage 1]: The page state has not changed after your last 2 browser actions. Do NOT repeat the same selector or pattern. Switch strategy now: pick a different exact selector from Interactive Elements, use `browser_eval` to inspect/click the real element, scroll into view, or call `ask_user` if blocked by a login/captcha/popup.',
      });
    } else if (stagnantTurns === 3 && !stagnationStage2Injected) {
      stagnationStage2Injected = true;
      forceVisualInspection = true;
      console.warn(`⚠️ [Agent] Page state still unchanged (${stagnantTurns} turns) — escalating to deep reasoning + visual check.`);
      messages.push({
        role: 'user',
        content:
          '[System Recovery - Stage 2]: The page is still unchanged after 3 attempts. Think carefully about whether a modal, overlay, login wall, out-of-stock state, or hidden field is blocking progress. Try one fundamentally different approach or call `ask_user` (with shareScreenshot: true) / `finish` with a clear explanation.',
      });
    }

    // Navigation / 404 thrash guard: stop blind URL hopping and force homepage UI search or tell-then-switch
    const isNavThrashing = consecutiveNavHops >= 3 || recentBadNavCount >= 2;
    if (isNavThrashing && navThrashNudgeCount < 3) {
      navThrashNudgeCount++;
      const rejectedNote =
        rejectedStoresSet.size > 0
          ? ` Remember: NEVER switch to ${Array.from(rejectedStoresSet).join(', ')}.`
          : '';
      console.warn(
        `⚠️ [Agent] Navigation thrash detected (hops=${consecutiveNavHops}, badNavs=${recentBadNavCount}) — injecting recovery directive.`
      );
      messages.push({
        role: 'user',
        content: `[System Recovery - Stop URL Hopping]: You have done repeated navigations or hit 404/blocked pages without making on-page progress. STOP guessing internal URLs. Go to the store's homepage and use the visible location picker and search bar—OR if the requested store is genuinely blocked/unavailable, briefly tell the user what failed and which backup store you are trying next.${rejectedNote}`,
      });
      consecutiveNavHops = 0;
      recentBadNavCount = 0;
    }

    // Adaptive reasoning depth: fast LOW by default, escalating MEDIUM -> HIGH only on errors/stagnation/thrash/visual checks
    const reasoningTier: AgentReasoningTier =
      stagnantTurns >= 3 || loopReflectionInjected || consecutiveBrowserErrors >= 2 || isNavThrashing || needVisualScreenshot
        ? 'high'
        : stagnantTurns >= 2 || consecutiveBrowserErrors >= 1 || lastActionHadError || recentBadNavCount >= 1 || (steps >= 10 && stagnantTurns >= 1)
        ? 'medium'
        : 'low';

    console.log(`[Agent] Reasoning next action (tier=${reasoningTier}, step=${steps}, stagnant=${stagnantTurns})...`);
    
    // Call LLM with automatic fallback (Direct Gemini API gemini-4-hydrogen primary when GEMINI_API_KEY is set)
    let response: any;
    const candidateModels = modelOverride
      ? [{ id: 'override', provider: 'override' as const, instance: modelOverride, providerOptions: undefined }]
      : getLlmCandidateModels('agent', reasoningTier);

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
          system: getSystemPrompt(isBrowserActive ? browser.getCurrentUrl() : undefined, stealthMode, task),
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

      // Add assistant message to history immediately and queue persistence asynchronously so tool execution starts right away
      messages.push(...response.responseMessages);
      for (const msg of response.responseMessages) {
        enqueueSave(msg.role, msg.content);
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

      // Track both exact and semantic action signatures for loop / repetition detection
      const actionSignature = response.toolCalls
        .map((c: any) => `${c.toolName}:${JSON.stringify(c.input || c.args || {})}`)
        .join('|');
      const semanticActionSignature = response.toolCalls
        .map((c: any) => {
          const ci = c.input || c.args || {};
          const target = ci.selector || ci.url || ci.direction || (Array.isArray(ci.actions) ? `batch:${ci.actions.length}` : '');
          return `${c.toolName}:${String(target).trim().toLowerCase().slice(0, 80)}`;
        })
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
      if (semanticActionSignature && !isProgressiveScroll && !skipReadOnlyTracking) {
        recentSemanticActions.push(semanticActionSignature);
      }

      // Detect 1-step exact/semantic repetition OR 2-step alternating cycle
      const isThreeIdentical =
        recentActions.length >= 3 &&
        recentActions.slice(-3).every(a => a === actionSignature && a.length > 0);
      const isThreeSemanticStuck =
        !domProgressed &&
        recentSemanticActions.length >= 3 &&
        recentSemanticActions.slice(-3).every(a => a === semanticActionSignature && a.length > 0);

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

      if (!loopReflectionInjected && (isThreeIdentical || isThreeSemanticStuck || isAlternatingPairLoop)) {
        loopReflectionInjected = true;
        forceVisualInspection = true;
        console.warn('⚠️ [Agent] Repetition detected: Injecting self-reflection review nudge.');
        messages.push({
          role: 'user',
          content:
            '[System Reflection]: You have repeated the same action pattern multiple times without advancing the page. Switch approach immediately:\n1. Pick a different exact selector from "Interactive Elements" or use `browser_eval` to inspect/click the real control.\n2. If the element is off-screen, scroll it into view first.\n3. If blocked by a login screen, delivery location prompt, OTP, or captcha, call `ask_user` with shareScreenshot: true.\n4. If the site is permanently unreachable, call `finish` with a clear explanation.'
        });
      } else if (loopReflectionInjected && (isFiveIdentical || isSixAlternating)) {
        log('🛑 [Agent] Breaking stuck loop. The action has repeatedly failed.');
        const failureSummary = `I paused the task because "${response.toolCalls[0].toolName}" kept repeating without changing the page. Check Watch Live or tell me how you'd like to proceed.`;
        await Promise.all([
          flushPersistence(),
          browser.checkpointSessionBeforePause().catch(() => {}),
        ]);
        if (shouldCloseBrowser) await browser.close().catch(() => {});
        return failureSummary;
      }

      const toolResults: any[] = [];
      let isFinish = false;
      let finishSummary = "";
      lastTurnRanBrowserAction = response.toolCalls.some((c: any) => {
        const tn = String(c?.toolName || '');
        return tn.startsWith('browser_') && tn !== 'browser_get_content' && tn !== 'browser_screenshot';
      });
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
          await flushPersistence();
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
        
        // Pre-resolve ask_user ONLY for reusable facts (phone/address/PIN/email/name) — NEVER for one-time OTPs!
        let preResolvedAskUserResult: string | null = null;
        let askUserQuestionStr = '';
        let askUserIsOtpQuestion = false;
        if (call.toolName === 'ask_user') {
          paymentPageAskedInRun = true;
          askUserQuestionStr = String(args?.question || '');
          askUserIsOtpQuestion =
            /\b(?:otp|one[-\s]?time\s*password|verification\s*code|passcode|security\s*code|code\s+sent|4[-\s]?digit|6[-\s]?digit|2fa|two[-\s]?factor)\b/i.test(
              askUserQuestionStr
            );

          // Strict OTP Isolation: OTPs are strictly one-time — never auto-resolve via phone cache or Agent Memory.
          if (!askUserIsOtpQuestion) {
            if (/\b(?:phone|mobile|contact\s*number|whatsapp|number\s+to\s+log\s*in|phone\s*number|number\s+you\s+use)\b/i.test(askUserQuestionStr)) {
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
              const qKey = askUserQuestionStr.trim().toLowerCase().slice(0, 120);
              if (!memoryAutoResolvedQuestions.has(qKey)) {
                const memoryAutoAnswer = findMemoryAutoResolutionForQuestion(askUserQuestionStr, getSoulPrompt());
                if (memoryAutoAnswer) {
                  memoryAutoResolvedQuestions.add(qKey);
                  console.log(`[Agent] Memory-First auto-resolved ask_user without prompting user for: "${askUserQuestionStr}"`);
                  log('Found your saved details in Agent Memory — filling them in directly');
                  preResolvedAskUserResult = memoryAutoAnswer;
                }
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
        const selectorKeyForGuard =
          (call.toolName === 'browser_click' || call.toolName === 'browser_type') && args?.selector
            ? `${call.toolName}:${normalizeSelectorKey(args.selector)}`
            : '';
        let result: any;
        if (!targetTool) {
          result = `Error: Tool ${call.toolName} not found.`;
          console.error(`[Agent] ${result}`);
        } else if (
          selectorKeyForGuard &&
          currentPageFingerprint &&
          failedSelectorsByState.get(currentPageFingerprint)?.has(selectorKeyForGuard)
        ) {
          // Fast-fail selector guard: do not re-wait on a selector that already failed on this exact unchanged page
          const liveHints = browser.isOpen() ? await browser.getInteractiveElementsSummary(15).catch(() => '') : '';
          result = `Error: Selector "${args.selector}" already failed on this exact unchanged page state. Pick a DIFFERENT selector from Interactive Elements below, scroll first, or use browser_eval:\n${liveHints || '(Call browser_scroll or browser_eval to inspect the DOM)'}`;
          console.log(`[Agent] Fast-blocked repeated failing selector "${args.selector}" on unchanged page.`);
        } else if (
          (browser.isOpen() || webBrowserTaskActive) &&
          call.toolName === 'run_bash' &&
          /\b(?:scrot|gnome-screenshot|xfce4-screenshooter|maim|xwd|import\s+-window\s+root)\b/i.test(String(args?.command || '')) &&
          !requestsExplicitDesktopScreenshot
        ) {
          // Block raw X11 bash screenshot workarounds (e.g. scrot) on web tasks
          result =
            'Error: Do NOT use bash screenshot tools like "scrot" during web tasks—they capture the raw Linux desktop and Chrome address bar. Call "browser_screenshot" instead to send a clean, mobile/viewport-matched web screenshot.';
        } else if (
          (browser.isOpen() || webBrowserTaskActive) &&
          call.toolName === 'desktop_screenshot' &&
          !args?.displayFile &&
          !requestsExplicitDesktopScreenshot
        ) {
          // Never capture raw XFCE desktop chrome / Chrome address bars when the user asked for a website screenshot
          result = browser.isOpen()
            ? 'Error: Do NOT use "desktop_screenshot" for web pages—it captures the raw Linux desktop and Chrome address bar. Call "browser_screenshot" instead to capture a clean, visually reviewed screenshot of the web page.'
            : 'Error: This is a web browser task. Do NOT use "desktop_screenshot" before the web page loads. Call "browser_navigate" to open the website first, then call "browser_screenshot" for a clean web page capture.';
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
                await flushPersistence();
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
                call.toolName === 'browser_screenshot' ||
                call.toolName === 'desktop_screenshot' ||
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

        // Auto-save delivery address / PIN code when the user answers a live location/address ask_user prompt
        if (
          call.toolName === 'ask_user' &&
          !preResolvedAskUserResult &&
          !askUserIsOtpQuestion &&
          typeof result === 'string' &&
          /\b(?:address|delivery\s+location|shipping\s+address|pin\s*code|pincode|postal\s*code|zip\s*code|area|locality|landmark|deliver\s+to|delivery\s+area|location)\b/i.test(
            askUserQuestionStr
          )
        ) {
          const quotedMatch = result.match(/User responded:\s*"([\s\S]+?)"(?:\s*$|\s*\n)/i);
          const rawUserReply = (quotedMatch?.[1] || result)
            .replace(/^User responded:\s*/i, '')
            .replace(/^["']|["']$/g, '')
            .trim();
          const isNonAnswer =
            !rawUserReply ||
            rawUserReply.length < 5 ||
            rawUserReply.length > 260 ||
            /^(?:yes|no|ok|okay|skip|cancel|stop|none|later|upi|cod|cash on delivery|task concluded\.?|error)/i.test(
              rawUserReply
            ) ||
            /^\d{4,5}$/.test(rawUserReply);
          if (!isNonAnswer) {
            const memoryFact = /^[1-8]\d{5}$/.test(rawUserReply)
              ? `Delivery PIN Code: ${rawUserReply}`
              : `Delivery Address / Location: ${rawUserReply}`;
            try {
              appendAgentMemoryFact(memoryFact);
              console.log(`[Agent] Auto-saved user's delivery location/PIN to Agent Memory: "${memoryFact}"`);
            } catch (memErr) {
              console.warn('[Agent] Failed to auto-save delivery address to Agent Memory:', memErr);
            }
          }
        }

        const isToolError = typeof result === 'string' && (result.startsWith('Error') || result.includes('Failed'));
        const isBrowserTool = call.toolName.startsWith('browser_');

        // Track navigation/404 thrashing vs real on-page progress
        if (call.toolName === 'browser_navigate') {
          consecutiveNavHops++;
          if (
            typeof result === 'string' &&
            (result.startsWith('[PAGE_404]') || result.startsWith('[PAGE_BLOCKED]') || result.startsWith('[CHROME_ERROR]'))
          ) {
            recentBadNavCount++;
          }
        } else if (
          !isToolError &&
          (call.toolName === 'browser_click' ||
            call.toolName === 'browser_type' ||
            call.toolName === 'browser_batch_actions' ||
            call.toolName === 'browser_eval' ||
            call.toolName === 'ask_user')
        ) {
          consecutiveNavHops = 0;
          recentBadNavCount = 0;
          navThrashNudgeCount = 0;
        }

        if (isToolError) {
          if (selectorKeyForGuard && currentPageFingerprint) {
            let stateFails = failedSelectorsByState.get(currentPageFingerprint);
            if (!stateFails) {
              stateFails = new Set<string>();
              failedSelectorsByState.set(currentPageFingerprint, stateFails);
            }
            stateFails.add(selectorKeyForGuard);
          }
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
      enqueueSave('tool', toolMsg.content);

      if (isFinish) {
        console.log(`[Agent] Task finished! Summary: ${finishSummary}`);
        try {
          const curUrl = browser.getCurrentUrl();
          if (curUrl) recordTaskLoginActivity(curUrl, task, finishSummary);
        } catch {}
        await Promise.all([
          flushPersistence(),
          browser.checkpointSessionBeforePause().catch(() => {}),
        ]);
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
          enqueueSave('assistant', assistantTurn.content);

          if (consecutiveThinkingOnlyTurns >= 3) {
            log('🛑 [Agent] Stopping task: model returned 3 thinking-only responses without acting.');
            await flushPersistence();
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
          await flushPersistence();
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
        enqueueSave('assistant', [{ type: 'reasoning', text: reasoningTrim }]);
      }
      try {
        const curUrl = browser.getCurrentUrl();
        if (curUrl) recordTaskLoginActivity(curUrl, task, response.text || '');
      } catch {}
      await Promise.all([
        flushPersistence(),
        browser.checkpointSessionBeforePause().catch(() => {}),
      ]);
      if (shouldCloseBrowser) {
        await browser.close().catch(() => {});
      }
      return response.text || "Task completed.";
    }
  }

  await Promise.all([
    flushPersistence(),
    browser.checkpointSessionBeforePause().catch(() => {}),
  ]);
  if (shouldCloseBrowser) {
    await browser.close().catch(() => {});
  }
  return context.stop ? "Task was manually stopped by the user." : "Task completed.";
}
