import dotenv from 'dotenv';
import path from 'node:path';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'e2b-agent/.env') });
process.env.AI_SDK_LOG_WARNINGS = 'false';
import TelegramBot from 'node-telegram-bot-api';
import {
  runAgentStep,
  getSoulPrompt,
  isSandboxUnavailableError,
  enqueueMidTaskSteering,
  clearMidTaskSteering,
  updateSoulLiveDirective,
  clearSoulLiveDirectives,
  beginMidTaskEvaluation,
  setPreSuppliedPhone,
  consumePreSuppliedPhone,
  extractUserSuppliedPhone,
  extractUserSuppliedOtp,
  isImageAttachment,
  buildMultimodalUserContentParts,
  buildSupabaseUserAttachmentBlock,
  LOCAL_UPLOADS_DIR,
  persistAttachmentToLocalUploads,
  stageAttachmentInSandbox,
  type IncomingChatImage,
} from './agent';
import { type AskUserMeta } from './tools/ask_user_tool';
import { type CheckoutBreakdownPayload } from './tools/checkout_tools';
import { Sandbox } from '@e2b/desktop';
import {
  BrowserManager,
  buildUpiDeepLinkUrls,
  ensureE2bUpiGateway,
  formatUpiPhotoCaption,
  generateStandaloneQrPng,
  normalizeViewportConfig,
  parseUpiDetails,
  resizeSandboxX11Display,
  type ScreenshotMeta,
  type ViewportConfig,
} from './browser';
import { getActiveProxySummary } from './proxy';
import {
  getSession,
  createSession,
  resetSession,
  saveMessage,
  getMessages,
  getPrimaryChatId,
  getSupabaseContextSnapshot,
  clearChatHistoryFromSupabase,
  getSupabaseHealthSummary,
} from './supabase';
import { normalizeModelMessages } from './messages';
import { renderWindfaceUpiPageHtml } from './upi_page';
import { renderWindfaceDashboardHtml } from './dashboard_page';
import { renderWindfaceHomepageHtml } from './homepage_page';
import {
  getAgentMemory,
  syncAgentMemoryWithSupabase,
  setAgentMemory,
  clearAgentMemory,
  appendAgentMemoryFact,
  buildAgentMemorySystemPromptContext,
  getOAuthIntegrations,
  connectOAuthIntegration,
  disconnectOAuthIntegration,
  buildWebsiteLoginItems,
  syncWebsiteLoginsWithSupabase,
  upsertSavedWebsiteCredentials,
  markDomainRevoked,
  dismissRevokedDomain,
  getHostBrowserCheckpoint,
  addWebChatRichEvent,
  getWebChatRichEvents,
  clearWebChatRichEvents,
  setLatestUserSharedImage,
  getActiveWebChatId,
  setActiveWebChatId,
  syncConversationsWithSupabase,
  syncChatThreadWithMessages,
  setAiGeneratedChatThreadTitle,
  getSortedChatThreads,
  createNewChatThread,
  renameChatThread,
  togglePinChatThread,
  deleteChatThreadMetadata,
  getAgentNudges,
  syncNudgesWithSupabase,
  upsertAgentNudge,
  toggleAgentNudgeStatus,
  recordAgentNudgeRun,
  deleteAgentNudge,
  getProactiveConfig,
  updateProactiveConfig,
  recordProactiveCheckIn,
  markProactiveSlotEvaluated,
  buildNudgesSystemPromptContext,
  parseNaturalNudgeSchedule,
  formatWeeklyDaysLabel,
  formatFixedScheduleLabel,
  getDashboardMascot,
  syncDashboardMascotWithSupabase,
  setDashboardMascot,
} from './dashboard_store';
import {
  syncComposioConnectedAccounts,
  checkComposioSingleAppStatus,
  getEnrichedIntegrationsList,
  initiateComposioAppConnection,
  disconnectComposioApp,
  getComposioActionsForApp,
  executeComposioAction,
  renderComposioPopupAuthorizeHtml,
  getComposioApiKey,
} from './composio_service';
import { generateText, type ModelMessage } from 'ai';
import {
  ANTIGRAVITY_PROXY_ORIGIN,
  getActiveLlmProviderSummary,
  getLlmCandidateModels,
  hasGeminiApiKey,
} from './llm_provider';
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';


/**
 * Formats recent conversation turns for context-aware routing and conversational reasoning.
 */
function formatRecentHistory(messages: ModelMessage[], limit = 10): string {
  const recent = messages.slice(-limit);
  return recent
    .map((m) => {
      if (m.role === 'user') {
        const text =
          typeof m.content === 'string'
            ? m.content
            : Array.isArray(m.content)
            ? m.content
                .filter((c: any) => c.type === 'text')
                .map((c: any) => c.text)
                .join(' ')
            : '';
        return `User: ${text}`;
      } else if (m.role === 'assistant') {
        if (typeof m.content === 'string') {
          return `Assistant: ${m.content}`;
        }
        if (Array.isArray(m.content)) {
          const parts: string[] = [];
          for (const c of m.content) {
            if (c.type === 'text' && c.text) {
              parts.push(c.text);
            } else if (c.type === 'tool-call') {
              const input = c.input || (c as any).args || {};
              if (c.toolName === 'finish') {
                parts.push(`[Completed task: ${input.summary || ''}]`);
              } else if (c.toolName === 'browser_navigate') {
                parts.push(`[Navigated to: ${input.url || ''}]`);
              } else {
                parts.push(`[Action: ${c.toolName} ${JSON.stringify(input)}]`);
              }
            }
          }
          return `Assistant: ${parts.join(' ')}`;
        }
        return '';
      } else if (m.role === 'tool') {
        if (Array.isArray(m.content)) {
          const summaries = m.content.map((c: any) => {
            const val = c.output?.value ?? c.output ?? '';
            const strVal = typeof val === 'string' ? val : JSON.stringify(val);
            const preview = strVal.length > 250 ? strVal.slice(0, 250) + '...' : strVal;
            return `[Result of ${c.toolName || 'action'}: ${preview}]`;
          });
          return summaries.join('\n');
        }
        return '';
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

const LOG_FILE_PATH = '/tmp/telegram_bot.log';
function appendBotLog(level: string, args: unknown[]) {
  try {
    const line = `[${new Date().toISOString()}] [${level}] ${args
      .map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))
      .join(' ')}\n`;
    fs.appendFileSync(LOG_FILE_PATH, line);
  } catch {}
}

const origLog = console.log.bind(console);
const origError = console.error.bind(console);
console.log = (...args: unknown[]) => {
  appendBotLog('INFO', args);
  origLog(...args);
};
console.error = (...args: unknown[]) => {
  appendBotLog('ERROR', args);
  origError(...args);
};

function reloadEnvFiles(): void {
  for (const rel of ['.env', '../.env', 'e2b-agent/.env']) {
    const full = path.resolve(process.cwd(), rel);
    if (fs.existsSync(full)) {
      dotenv.config({ path: full, override: false, quiet: true } as any);
    }
  }
}

const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
if (!isTest) {
  process.env.TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  process.env.E2B_API_KEY = (process.env.E2B_API_KEY || '').trim();
  process.env.SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
  process.env.SUPABASE_KEY = (process.env.SUPABASE_KEY || '').trim();
  process.env.ANTHROPIC_API_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
  process.env.PROXY_ENABLED = (process.env.PROXY_ENABLED || 'false').trim();
  process.env.PROXY_HOST = (process.env.PROXY_HOST || 'pr.oxylabs.io:7777').trim();
  process.env.PROXY_USERNAME = (process.env.PROXY_USERNAME || '').trim();
  process.env.PROXY_PASSWORD = (process.env.PROXY_PASSWORD || '').trim();
  process.env.PROXY_COUNTRY = (process.env.PROXY_COUNTRY || 'in').trim();
  process.env.PROXY_CITY = (process.env.PROXY_CITY || 'patna').trim();
  process.env.PROXY_SESSION_ID = (process.env.PROXY_SESSION_ID || '').trim();
  process.env.PROXY_SESSTIME = (process.env.PROXY_SESSTIME || '30').trim();
  process.env.COMPOSIO_API_KEY = (process.env.COMPOSIO_API_KEY || '').trim();
  process.env.GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
  process.env.TAILSCALE_ENABLED = (process.env.TAILSCALE_ENABLED || '').trim();
  process.env.TAILSCALE_AUTHKEY = (process.env.TAILSCALE_AUTHKEY || '').trim();
  process.env.TAILSCALE_EXIT_NODE = (process.env.TAILSCALE_EXIT_NODE || '').trim();
  process.env.TAILSCALE_HOSTNAME = (process.env.TAILSCALE_HOSTNAME || 'windface-e2b').trim();
}
let token = (process.env.TELEGRAM_BOT_TOKEN || (isTest ? 'test-bot-token' : '')).trim();
const isBotStopped = (process.env.BOT_STOPPED ?? 'true') === 'true';

const lastOutboundTextByChat = new Map<number, { text: string; replyTo: number; sentAt: number }>();
const lastOutboundPhotoByChat = new Map<number, { sig: string; sentAt: number }>();

/**
 * Safe Telegram sendMessage wrapper that truncates text to 3,950 characters
 * (enforcing Telegram's character limits), deduplicates rapid identical outbound
 * messages per chat, and guards against rejected promises.
 */
export async function safeSendMessage(
  botInstance: TelegramBot,
  chatId: number,
  text: string,
  options?: TelegramBot.SendMessageOptions
): Promise<TelegramBot.Message | null> {
  if (!isTest && isBotStopped) return null;
  try {
    const rawText = String(text ?? '');
    const trimmed = rawText.trim();
    if (!trimmed) {
      return null;
    }
    // Enforce Telegram character limit: truncate text to 3,950 characters
    const safeText = rawText.length > 3950 ? rawText.slice(0, 3947) + '...' : rawText;
    const replyTo = Number(options?.reply_to_message_id || 0);
    const now = Date.now();
    const prev = lastOutboundTextByChat.get(chatId);
    if (
      !isTest &&
      prev &&
      now - prev.sentAt < 6500 &&
      (prev.text === trimmed || (replyTo > 0 && prev.replyTo === replyTo))
    ) {
      console.log(
        `[Telegram] Suppressed duplicate outbound message to chatId ${chatId} (${
          replyTo > 0 && prev.replyTo === replyTo ? `already replied to msg ${replyTo}` : 'identical text'
        }).`
      );
      return null;
    }
    lastOutboundTextByChat.set(chatId, { text: trimmed, replyTo, sentAt: now });
    return await botInstance.sendMessage(chatId, safeText, options);
  } catch (err: any) {
    console.error(`[Telegram] safeSendMessage error (chatId: ${chatId}):`, err?.message || err);
    return null;
  }
}

/**
 * Safe Telegram sendPhoto wrapper that truncates photo captions to 1,000 characters,
 * deduplicates rapid identical photo deliveries per chat, and guards against rejected promises.
 */
export async function safeSendPhoto(
  botInstance: TelegramBot,
  chatId: number,
  photo: string | Buffer | NodeJS.ReadableStream,
  options?: TelegramBot.SendPhotoOptions
): Promise<TelegramBot.Message | null> {
  if (!isTest && isBotStopped) return null;
  try {
    const isBufferOrTypedArray = Buffer.isBuffer(photo) || photo instanceof Uint8Array;
    if (
      !photo ||
      (typeof photo === 'string' && !photo.trim()) ||
      (isBufferOrTypedArray && (photo as any).length === 0)
    ) {
      return null;
    }
    const safeOptions: TelegramBot.SendPhotoOptions = { ...options };
    if (safeOptions.caption) {
      const rawCaption = String(safeOptions.caption);
      // Enforce Telegram photo caption limit: truncate captions to 1,000 characters
      safeOptions.caption = rawCaption.length > 1000 ? rawCaption.slice(0, 997) + '...' : rawCaption;
    }

    if (!isTest && isBufferOrTypedArray) {
      const buf = Buffer.isBuffer(photo) ? photo : Buffer.from(photo as Uint8Array);
      const midOffset = Math.max(0, Math.floor(buf.length / 2) - 24);
      const photoSig = `${buf.length}:${buf.subarray(0, 24).toString('hex')}:${buf
        .subarray(midOffset, midOffset + 24)
        .toString('hex')}:${String(safeOptions.caption || '').trim()}`;
      const now = Date.now();
      const prevPhoto = lastOutboundPhotoByChat.get(chatId);
      if (prevPhoto && prevPhoto.sig === photoSig && now - prevPhoto.sentAt < 8500) {
        console.log(`[Telegram] Suppressed duplicate outbound photo to chatId ${chatId}.`);
        return null;
      }
      lastOutboundPhotoByChat.set(chatId, { sig: photoSig, sentAt: now });
      if (safeOptions.caption) {
        lastOutboundTextByChat.set(chatId, {
          text: String(safeOptions.caption).trim(),
          replyTo: Number(safeOptions.reply_to_message_id || 0),
          sentAt: now,
        });
      }
    }

    const isPng =
      isBufferOrTypedArray &&
      (photo as Uint8Array).length >= 4 &&
      (photo as Uint8Array)[0] === 0x89 &&
      (photo as Uint8Array)[1] === 0x50;
    const fileOptions = isPng
      ? { filename: 'upi-qrcode.png', contentType: 'image/png' }
      : { filename: 'screenshot.jpg', contentType: 'image/jpeg' };

    try {
      return await (botInstance as any).sendPhoto(chatId, photo, safeOptions, fileOptions);
    } catch (photoErr: any) {
      // If inline keyboard buttons caused a Telegram rejection, retry without reply_markup so photo always arrives
      if (safeOptions.reply_markup) {
        try {
          const { reply_markup: _rm, ...withoutMarkup } = safeOptions;
          return await (botInstance as any).sendPhoto(chatId, photo, withoutMarkup, fileOptions);
        } catch {}
      }
      if (typeof (botInstance as any).sendDocument === 'function') {
        try {
          return await (botInstance as any).sendDocument(chatId, photo, safeOptions, fileOptions);
        } catch {}
      }
      throw photoErr;
    }
  } catch (err: any) {
    console.error(`[Telegram] safeSendPhoto error (chatId: ${chatId}):`, err?.message || err);
    return null;
  }
}

export async function safeSendDocument(
  botInstance: TelegramBot,
  chatId: number,
  doc: string | Buffer | NodeJS.ReadableStream,
  options?: TelegramBot.SendDocumentOptions,
  fileOptions?: TelegramBot.FileOptions
): Promise<TelegramBot.Message | null> {
  if (!isTest && isBotStopped) return null;
  try {
    if (!doc || (typeof doc === 'string' && !doc.trim()) || ((Buffer.isBuffer(doc) || doc instanceof Uint8Array) && (doc as any).length === 0)) {
      return null;
    }
    const safeOptions: TelegramBot.SendDocumentOptions = { ...options };
    if (safeOptions.caption) {
      safeOptions.caption = String(safeOptions.caption).slice(0, 1000);
    }
    return await (botInstance as any).sendDocument(chatId, doc, safeOptions, fileOptions);
  } catch (err: any) {
    console.error(`[Telegram] safeSendDocument error (chatId: ${chatId}):`, err?.message || err);
    return null;
  }
}

export function extractFirstUpiUri(text?: string | null): string | null {
  if (!text) return null;
  const m = String(text).match(/(upi:\/\/pay\?[^\s"'>)\]`]+)/i);
  return m?.[1] ? m[1].trim() : null;
}

export async function sendStandaloneUpiQrCard(
  botInstance: TelegramBot,
  chatId: number,
  rawUpiUri: string,
  desktop?: Sandbox,
  captionOverride?: string,
  gatewayBaseUrlOverride?: string
): Promise<TelegramBot.Message | null> {
  try {
    const cleanUri = rawUpiUri.trim();
    const gatewayBaseUrl = gatewayBaseUrlOverride || (await ensureE2bUpiGateway(desktop));
    const qrBuffer = await generateStandaloneQrPng(cleanUri);
    const caption = captionOverride || formatUpiPhotoCaption(cleanUri, gatewayBaseUrl);
    const details = parseUpiDetails(cleanUri);
    const links = buildUpiDeepLinkUrls(cleanUri, gatewayBaseUrl);

    const qrDataUrl = `data:image/png;base64,${qrBuffer.toString('base64')}`;
    const upiRichEvent = addWebChatRichEvent({
      chatId,
      type: 'upi_qr',
      imageDataUrl: qrDataUrl,
      caption,
      upiUri: cleanUri,
      payUrl: links.payUrl,
      gpayUrl: links.gpayUrl,
      phonepeUrl: links.phonepeUrl,
      paytmUrl: links.paytmUrl,
      payeeName: details.payeeName,
      payeeVpa: details.payeeVpa,
      amount: details.amount,
    });
    emitChatSseEvent(chatId, 'upi_qr', upiRichEvent);
    await saveMessage(chatId, 'assistant', [
      {
        type: 'assistant_upi_qr',
        imageDataUrl: qrDataUrl,
        caption,
        upiUri: cleanUri,
        payUrl: links.payUrl,
        gpayUrl: links.gpayUrl,
        phonepeUrl: links.phonepeUrl,
        paytmUrl: links.paytmUrl,
        payeeName: details.payeeName,
        payeeVpa: details.payeeVpa,
        amount: details.amount,
      },
    ]);

    return await safeSendPhoto(botInstance, chatId, qrBuffer, {
      caption,
    });
  } catch (err: any) {
    console.error('[Telegram] sendStandaloneUpiQrCard error:', err?.message || err);
    return null;
  }
}

// Telegram polling is disabled by default so Windface operates as a clean Mobile & Web Backend API server.

/**
 * Cleanly abort any existing singleton polling loop before starting a new one.
 * NOTE: In `node-telegram-bot-api`, `TelegramBotPolling.prototype.stop({ cancel: true })`
 * has a known bug where it cancels `_lastRequest` WITHOUT setting `this._abort = true`,
 * causing `.finally()` to schedule a duplicate `_polling()` loop if `startPolling({ restart: true })`
 * is called! Therefore, we NEVER call `startPolling({ restart: true })` on `polling_error`
 * (since `_polling()` already retries automatically in `.finally()`), and when shutting down
 * we explicitly set `_polling._abort = true` and clear `_pollingTimeout`.
 */
function forcefullyAbortPollingInstance(botInst: any): void {
  try {
    if (!botInst) return;
    if (botInst._polling) {
      botInst._polling._abort = true;
      if (botInst._polling._pollingTimeout) {
        clearTimeout(botInst._polling._pollingTimeout);
        botInst._polling._pollingTimeout = null;
      }
    }
    botInst.stopPolling({ cancel: true }).catch(() => {});
  } catch {}
}

if ((globalThis as any).__windfaceBotInstance) {
  forcefullyAbortPollingInstance((globalThis as any).__windfaceBotInstance);
}

export const bot = new TelegramBot(token || '000000000:unconfigured-token', {
  polling:
    !isTest && !isBotStopped && Boolean(token)
      ? {
          interval: 500,
          autoStart: false,
          params: { timeout: 10 },
        }
      : false,
});
(globalThis as any).__windfaceBotInstance = bot;

if (isBotStopped) {
  bot.sendMessage = (async () => null as any) as any;
  bot.sendPhoto = (async () => null as any) as any;
  bot.sendDocument = (async () => null as any) as any;
  bot.sendChatAction = (async () => true as any) as any;
  bot.editMessageText = (async () => null as any) as any;
  bot.editMessageReplyMarkup = (async () => null as any) as any;
  bot.answerCallbackQuery = (async () => true as any) as any;
}

let isPollingActive = false;

if (!isTest && !isBotStopped && token) {
  (async () => {
    try {
      await bot.deleteWebHook().catch(() => {});
      if (!bot.isPolling()) {
        await bot.startPolling();
      }
      isPollingActive = true;
      console.log('Telegram Bot is running with E2B Desktop and Supabase!');
    } catch (err: any) {
      console.error('[Telegram Polling Startup Error]:', err?.message || err);
    }
  })();

  const handleGracefulShutdown = () => {
    forcefullyAbortPollingInstance(bot);
  };
  process.once('SIGINT', handleGracefulShutdown);
  process.once('SIGTERM', handleGracefulShutdown);
} else if (isBotStopped) {
  console.log('Windface Mobile & Web Backend API running with E2B Desktop Agent.');
}

let lastPollingErrorLogAt = 0;
bot.on('polling_error', (err: any) => {
  const msg = String(err?.message || err);
  const now = Date.now();
  // Throttle noisy polling error logs; node-telegram-bot-api's built-in _polling() loop
  // automatically schedules the next poll in its .finally() block without needing startPolling({ restart: true }).
  if (now - lastPollingErrorLogAt > 5000) {
    lastPollingErrorLogAt = now;
    console.error('[Telegram Polling Error]:', msg);
  }
});

function readJsonBody(req: http.IncomingMessage, maxBytes = 200 * 1024 * 1024): Promise<any> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let exceeded = false;
    req.on('data', (chunk: Buffer | string) => {
      if (exceeded) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        exceeded = true;
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (exceeded || chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const bodyStr = Buffer.concat(chunks, totalBytes).toString('utf8');
        resolve(bodyStr ? JSON.parse(bodyStr) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res: http.ServerResponse, status: number, payload: any, extraHeaders?: Record<string, string>): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  res.end(JSON.stringify(payload));
}

function getConfiguredApiToken(): string {
  return (process.env.WINDFACE_API_TOKEN || '').trim();
}

function isDashboardApiAuthorized(req: http.IncomingMessage): boolean {
  const configuredToken = getConfiguredApiToken();
  if (!configuredToken) return true;
  const authHeader = String(req.headers['authorization'] || '').trim();
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch?.[1]) return false;
  const suppliedToken = bearerMatch[1].trim();
  if (!suppliedToken) return false;
  const expectedDigest = crypto.createHash('sha256').update(configuredToken, 'utf8').digest();
  const suppliedDigest = crypto.createHash('sha256').update(suppliedToken, 'utf8').digest();
  return crypto.timingSafeEqual(expectedDigest, suppliedDigest);
}

if (!isTest) {
  reloadEnvFiles();
  const appPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  const requestListener = async (req: http.IncomingMessage, res: http.ServerResponse) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const pathname = reqUrl.pathname;

      // 0. Health & UptimeRobot ping endpoint (/ping, /health, /healthz)
      if (pathname === '/ping' || pathname === '/health' || pathname === '/healthz') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('OK');
        return;
      }

      // 1. Serve static assets from /public/assets/...
      if (pathname.startsWith('/assets/')) {
        const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
        const assetPath = path.resolve(process.cwd(), 'public', '.' + safeRel);
        if (fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()) {
          const ext = path.extname(assetPath).toLowerCase();
          const mime =
            ext === '.png'
              ? 'image/png'
              : ext === '.jpg' || ext === '.jpeg'
              ? 'image/jpeg'
              : ext === '.svg'
              ? 'image/svg+xml'
              : ext === '.webp'
              ? 'image/webp'
              : 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=3600' });
          fs.createReadStream(assetPath).pipe(res);
          return;
        }
      }

      // 2. Serve UPI Deep-Link Gateway on /pay (or /?u=...)
      const encodedUpi = reqUrl.searchParams.get('u') || '';
      if (pathname === '/pay' || (pathname === '/' && encodedUpi)) {
        const appChoice = (reqUrl.searchParams.get('app') || 'upi').toLowerCase();
        let upiUri = '';
        if (encodedUpi) {
          try {
            upiUri = Buffer.from(encodedUpi, 'base64url').toString('utf-8').trim();
          } catch {}
        }

        if (!upiUri || !upiUri.toLowerCase().startsWith('upi://')) {
          res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Invalid or missing UPI payment link.');
          return;
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(
          renderWindfaceUpiPageHtml({
            upiUri,
            appChoice,
            autoRedirect: pathname === '/pay',
          })
        );
        return;
      }

      // 3. Dashboard API Endpoints (with optional Authorization: Bearer <WINDFACE_API_TOKEN>)
      if (pathname === '/api/dashboard' || pathname.startsWith('/api/dashboard/')) {
        if (!isDashboardApiAuthorized(req)) {
          sendJson(
            res,
            401,
            { ok: false, error: 'Unauthorized: valid Authorization: Bearer token required.' },
            { 'WWW-Authenticate': 'Bearer realm="Windface Dashboard API"' }
          );
          return;
        }
      }

      if (pathname === '/api/dashboard/chat/stream' && req.method === 'GET') {
        const primaryChatId = await getPrimaryChatId();
        const requestedChatId = Number(reqUrl.searchParams.get('chatId') || 0);
        const chatId =
          Number.isFinite(requestedChatId) && requestedChatId > 0
            ? Math.trunc(requestedChatId)
            : getActiveWebChatId(primaryChatId);
        attachChatSseClient(chatId, req, res);
        return;
      }

      if (pathname === '/api/dashboard/chat/viewport' && (req.method === 'POST' || req.method === 'GET')) {
        const primaryChatId = await getPrimaryChatId();
        const isWebDash = isWindfaceWebDashboardRequest(req);
        if (req.method === 'GET') {
          const requestedChatId = Number(reqUrl.searchParams.get('chatId') || 0);
          const chatId =
            Number.isFinite(requestedChatId) && requestedChatId > 0
              ? Math.trunc(requestedChatId)
              : getActiveWebChatId(primaryChatId);
          sendJson(res, 200, {
            ok: true,
            chatId,
            viewport: getChatViewportConfig(chatId, isWebDash ? 'desktop' : 'mobile'),
          });
          return;
        }
        const body = await readJsonBody(req);
        const requestedChatId = Number(body?.chatId || 0);
        const chatId =
          Number.isFinite(requestedChatId) && requestedChatId > 0
            ? Math.trunc(requestedChatId)
            : getActiveWebChatId(primaryChatId);
        const hasExplicitVp =
          (typeof body?.viewport === 'string' && body.viewport.trim() !== '') ||
          (body?.viewport && typeof body.viewport === 'object') ||
          Boolean(body?.mode || body?.width || body?.height || body?.isMobile !== undefined);
        const normalized = hasExplicitVp
          ? normalizeViewportConfig(
              typeof body?.viewport === 'string' || (body?.viewport && typeof body.viewport === 'object')
                ? body.viewport
                : {
                    mode: body?.mode,
                    width: body?.width,
                    height: body?.height,
                    deviceScaleFactor: body?.deviceScaleFactor,
                    isMobile: body?.isMobile,
                    hasTouch: body?.hasTouch,
                  }
            )
          : normalizeViewportConfig(isWindfaceWebDashboardRequest(req, body) ? 'desktop' : 'mobile');
        const appliedLive = await applyChatViewportConfig(chatId, normalized);
        sendJson(res, 200, {
          ok: true,
          chatId,
          viewport: normalized,
          appliedLive,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/stop' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const primaryChatId = await getPrimaryChatId();
        const requestedChatId = Number(body?.chatId || 0);
        const chatId =
          Number.isFinite(requestedChatId) && requestedChatId > 0
            ? Math.trunc(requestedChatId)
            : getActiveWebChatId(primaryChatId);
        const stopped = stopChatTaskCleanly(chatId);
        sendJson(res, 200, {
          ok: true,
          chatId,
          stopped,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat' && req.method === 'GET') {
        const primaryChatId = await getPrimaryChatId();
        void syncConversationsWithSupabase();
        void syncDashboardMascotWithSupabase();
        const requestedChatId = Number(reqUrl.searchParams.get('chatId') || 0);
        const chatId =
          requestedChatId > 0
            ? requestedChatId
            : getActiveWebChatId(primaryChatId);

        const snap = await getSupabaseContextSnapshot(chatId);
        // Ensure primary chat is also indexed in threads on initial boot if threads list is empty
        if (getSortedChatThreads().length === 0 && chatId !== primaryChatId) {
          const primarySnap = await getSupabaseContextSnapshot(primaryChatId);
          syncChatThreadWithMessages(primaryChatId, primarySnap.messages, primaryChatId);
        }
        const rawThreads = syncChatThreadWithMessages(chatId, snap.messages, primaryChatId);
        const currentThreadMeta = rawThreads.find((t) => Number(t.chatId) === Number(chatId));
        // STRICT TITLE GENERATION RULE:
        // A chat thread is named ONLY ONCE based on its very FIRST user message.
        // Once a title has been generated or set, never re-generate or overwrite it!
        const needsInitialTitle =
          currentThreadMeta &&
          !currentThreadMeta.customTitle &&
          !currentThreadMeta.aiGeneratedTitle &&
          (!currentThreadMeta.title || currentThreadMeta.title === 'New Conversation') &&
          snap.messages.some((m) => m.role === 'user');
        if (needsInitialTitle) {
          const userMsgs = snap.messages
            .filter((m) => m.role === 'user')
            .map((m) =>
              typeof m?.content === 'string'
                ? m.content
                : Array.isArray(m?.content)
                ? m.content
                    .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
                    .filter(Boolean)
                    .join(' ')
                : ''
            )
            .map((t) => t.trim())
            .filter((t) => t.length > 2 && !/^(?:hi|hey|hello|yo|ok|okay)$/i.test(t));
          const firstUserMsg = userMsgs[0] || '';
          if (firstUserMsg) {
            void generateAndPersistAiConversationTitle(chatId, firstUserMsg, false);
          }
        }
        const threads = rawThreads.map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));

        const activeUser =
          snap.users.find((u) => Number(u.chat_id) === Number(chatId)) ||
          snap.users.find((u) => u.sandbox_id);
        const anyWarmSandboxId = Array.from(activeDesktops.values())[0]?.sandboxId;
        const sandboxId =
          activeDesktops.get(chatId)?.sandboxId ||
          anyWarmSandboxId ||
          activeUser?.sandbox_id ||
          null;
        const isRunning = activeUsers.has(chatId);
        const latestStatus = latestStatusByChat.get(chatId) || '';
        const pendingQuestion = pendingQuestionTextByChat.get(chatId) || '';
        const pendingAskUser = pendingAskUserByChat.get(chatId) || null;
        const liveUrl =
          liveVncUrlByChat.get(chatId) ||
          Array.from(liveVncUrlByChat.values())[0] ||
          '';
        const pendingUserMessage = pendingUserMessageByChat.get(chatId) || null;
        const liveStepLogs = liveStepLogsByChat.get(chatId) || [];
        const activeTask = activeTaskByChat.get(chatId) || '';
        const queuedTasks = (messageQueues.get(chatId) || []).slice();
        const messageReactions = messageReactionsByChat.get(chatId) || {};
        sendJson(res, 200, {
          chatId,
          primaryChatId,
          sandboxId,
          isRunning,
          activeTask,
          queuedTasks,
          messageReactions,
          latestStatus,
          pendingQuestion,
          pendingAskUser,
          liveUrl,
          pendingUserMessage,
          liveStepLogs,
          messages: snap.messages,
          richEvents: getWebChatRichEvents(chatId),
          viewport: getChatViewportConfig(chatId),
          threads,
          mascot: getDashboardMascot(),
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/new' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const primaryChatId = await getPrimaryChatId();
        if (getSortedChatThreads().length === 0) {
          const primarySnap = await getSupabaseContextSnapshot(primaryChatId);
          syncChatThreadWithMessages(primaryChatId, primarySnap.messages, primaryChatId);
        }
        const created = createNewChatThread(body?.title);
        const threads = getSortedChatThreads().map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));
        sendJson(res, 200, {
          ok: true,
          chatId: created.chatId,
          thread: created,
          threads,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/switch' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const targetChatId = Number(body?.chatId || 0);
        if (!targetChatId || targetChatId <= 0) {
          sendJson(res, 400, { error: 'Valid chatId is required.' });
          return;
        }
        const activeChatId = setActiveWebChatId(targetChatId);
        const threads = getSortedChatThreads().map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));
        sendJson(res, 200, {
          ok: true,
          chatId: activeChatId,
          threads,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/rename' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const targetChatId = Number(body?.chatId || 0);
        const title = String(body?.title || '').trim();
        if (!targetChatId || !title) {
          sendJson(res, 400, { error: 'chatId and title are required.' });
          return;
        }
        const updated = renameChatThread(targetChatId, title);
        const threads = getSortedChatThreads().map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));
        sendJson(res, 200, {
          ok: true,
          thread: updated,
          threads,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/pin' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const targetChatId = Number(body?.chatId || 0);
        if (!targetChatId) {
          sendJson(res, 400, { error: 'chatId is required.' });
          return;
        }
        const updated = togglePinChatThread(targetChatId);
        const threads = getSortedChatThreads().map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));
        sendJson(res, 200, {
          ok: true,
          thread: updated,
          threads,
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/delete' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const targetChatId = Number(body?.chatId || 0);
        if (!targetChatId) {
          sendJson(res, 400, { error: 'chatId is required.' });
          return;
        }
        const primaryChatId = await getPrimaryChatId();
        await clearChatHistoryFromSupabase(targetChatId).catch(() => {});
        const result = deleteChatThreadMetadata(targetChatId, primaryChatId);
        const threads = result.threads.map((t) => ({
          ...t,
          isRunning: activeUsers.has(Number(t.chatId)),
          hasPendingQuestion: Boolean(pendingQuestionTextByChat.get(Number(t.chatId))),
        }));
        sendJson(res, 200, {
          ok: true,
          activeChatId: result.activeChatId,
          threads,
        });
        return;
      }

      if (pathname.startsWith('/api/uploads/') && (req.method === 'GET' || req.method === 'HEAD')) {
        const rawFileParam = decodeURIComponent(pathname.slice('/api/uploads/'.length));
        const safeFileParam = path.basename(rawFileParam);
        const fullPath = path.join(LOCAL_UPLOADS_DIR, safeFileParam);
        if (!safeFileParam || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
          sendJson(res, 404, { error: 'Uploaded file not found.' });
          return;
        }
        const stat = fs.statSync(fullPath);
        const ext = (safeFileParam.split('.').pop() || '').toLowerCase();
        const mimeByExt: Record<string, string> = {
          mp3: 'audio/mpeg',
          mpeg: 'audio/mpeg',
          wav: 'audio/wav',
          ogg: 'audio/ogg',
          m4a: 'audio/mp4',
          aac: 'audio/aac',
          flac: 'audio/flac',
          opus: 'audio/opus',
          wma: 'audio/x-ms-wma',
          mp4: 'video/mp4',
          m4v: 'video/mp4',
          webm: 'video/webm',
          mov: 'video/quicktime',
          avi: 'video/x-msvideo',
          mkv: 'video/x-matroska',
          png: 'image/png',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          webp: 'image/webp',
          gif: 'image/gif',
          svg: 'image/svg+xml',
          pdf: 'application/pdf',
          json: 'application/json',
          csv: 'text/csv; charset=utf-8',
          txt: 'text/plain; charset=utf-8',
          md: 'text/plain; charset=utf-8',
          zip: 'application/zip',
        };
        const contentType = mimeByExt[ext] || 'application/octet-stream';
        const rangeHeader = req.headers.range;
        if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader)) {
          const parts = rangeHeader.replace(/bytes=/i, '').split('-');
          const start = parts[0] ? parseInt(parts[0], 10) : 0;
          const end = parts[1] ? Math.min(parseInt(parts[1], 10), stat.size - 1) : stat.size - 1;
          if (start >= 0 && start <= end && end < stat.size) {
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': end - start + 1,
              'Content-Type': contentType,
              'Cache-Control': 'public, max-age=86400',
            });
            if (req.method === 'HEAD') {
              res.end();
              return;
            }
            fs.createReadStream(fullPath, { start, end }).pipe(res);
            return;
          }
        }
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': stat.size,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=86400',
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(fullPath).pipe(res);
        return;
      }

      if (pathname === '/api/dashboard/chat/send' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawText = String(body?.text || '').trim();
        const isSlashNudge = /^\/(?:nudge|kairos)(?:\s+|$)/i.test(rawText);
        const isSlashKairos = /^\/kairos(?:\s+|$)/i.test(rawText);
        const isNudgeMode = Boolean(body?.nudgeMode) || isSlashNudge;
        const incomingImage = parseIncomingImagePayload(
          body?.imageDataUrl || body?.imageBase64 || body?.fileDataUrl || body?.fileBase64,
          body?.imageMimeType || body?.fileMimeType,
          body?.imageName || body?.fileName,
          body?.fileSize,
          body?.fileType,
          body?.textPreview,
          body?.previewImageDataUrl
        );
        const cleanedNudgeText = isSlashNudge
          ? rawText.replace(/^\/(?:nudge|kairos)\s*/i, '').trim()
          : rawText;
        let defaultAttachmentPrompt = '';
        if (incomingImage) {
          if (isImageAttachment(incomingImage)) {
            defaultAttachmentPrompt =
              'Please inspect this image I shared. Read all visible details, and if it contains my personal profile or residential/delivery address, save those details to my Agent Memory.';
          } else if (incomingImage.fileType === 'audio') {
            defaultAttachmentPrompt = `I attached an audio file (${incomingImage.fileName || 'audio.mp3'}). Please inspect or process this audio file and help me with it.`;
          } else if (incomingImage.fileType === 'video') {
            defaultAttachmentPrompt = `I attached a video file (${incomingImage.fileName || 'video.mp4'}). Please inspect or process this video file and help me with it.`;
          } else {
            defaultAttachmentPrompt = `I attached a file (${incomingImage.fileName || 'attached-file'}). Please inspect its contents and help me with it, and save any personal profile or delivery address details to my Agent Memory if helpful.`;
          }
        }
        let text =
          (isSlashNudge ? cleanedNudgeText : rawText) ||
          defaultAttachmentPrompt;
        if (!text && !incomingImage) {
          sendJson(res, 400, { error: 'Please type a task after /nudge.' });
          return;
        }
        const primaryChatId = await getPrimaryChatId();
        const chatId =
          Number(body?.chatId) > 0
            ? setActiveWebChatId(Number(body.chatId))
            : getActiveWebChatId(primaryChatId);

        if (body?.viewport !== undefined && body?.viewport !== null && body?.viewport !== '') {
          const requestedViewport = normalizeViewportConfig(body.viewport);
          await applyChatViewportConfig(chatId, requestedViewport).catch(() => false);
        } else {
          // API endpoint is primarily for the mobile app (mobile view by default);
          // the built-in Windface web dashboard remains desktop view as-is.
          const defaultMode: 'desktop' | 'mobile' = isWindfaceWebDashboardRequest(req, body)
            ? 'desktop'
            : 'mobile';
          const currentVp = chatViewportByChat.get(chatId);
          if (!currentVp || currentVp.mode !== defaultMode) {
            await applyChatViewportConfig(chatId, normalizeViewportConfig(defaultMode)).catch(() => false);
          }
        }

        if (incomingImage) {
          persistAttachmentToLocalUploads(incomingImage, chatId);
        }

        let createdNudge: any = null;
        let agentTaskDirective: string | undefined = undefined;
        const displayUserText =
          (isNudgeMode && cleanedNudgeText && !isSlashNudge
            ? `/nudge ${cleanedNudgeText}`
            : rawText) || text;
        if (isNudgeMode && cleanedNudgeText && !cleanedNudgeText.startsWith('/')) {
          await syncNudgesWithSupabase().catch(() => {});
          const parsedSched = parseNaturalNudgeSchedule(cleanedNudgeText);
          const isOneTime = isSlashKairos || parsedSched.nudgeType === 'one_time';
          const shortTitle =
            (parsedSched.cleanedTitleHint || cleanedNudgeText)
              .replace(/^(?:every\s+day|daily|weekly|nudge\s*me\s*to|please|can\s+you)\s+/i, '')
              .trim()
              .slice(0, 64) || (isOneTime ? 'Nudge Schedule' : 'Repetitive Nudge Task');
          createdNudge = upsertAgentNudge({
            title: shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1),
            instruction: cleanedNudgeText,
            nudgeType: isOneTime ? 'one_time' : 'recurring',
            frequency: isOneTime ? 'once' : parsedSched.frequency,
            daysOfWeek: parsedSched.daysOfWeek,
            scheduledAt: isOneTime ? parsedSched.scheduledAt : undefined,
            scheduledDateLabel: isOneTime ? parsedSched.scheduledDateLabel : undefined,
            timesOfDay: parsedSched.timesOfDay,
            category: isOneTime
              ? 'Nudge Schedule'
              : /irctc|train|flight|pnr|ticket/i.test(cleanedNudgeText)
              ? 'Travel & IRCTC'
              : /blinkit|zepto|swiggy|zomato|amazon|flipkart|order|milk|grocery|price/i.test(cleanedNudgeText)
              ? 'Shopping & Price Watch'
              : /gmail|email|calendar|slack|github|notion|youtube/i.test(cleanedNudgeText)
              ? 'Workspace & Comms'
              : parsedSched.frequency === 'weekly'
              ? 'Weekly Routine'
              : 'Daily Routine',
            status: 'active',
            createdBy: 'user',
          });
          const scheduleExplain = isOneTime
            ? `Nudge Schedule for ${createdNudge.scheduledDateLabel || createdNudge.scheduledAt || createdNudge.timesOfDay.join(', ')} (expires and moves to Completed Nudge Schedules once done)`
            : createdNudge.frequency === 'weekly'
            ? `Weekly Nudge (${formatWeeklyDaysLabel(createdNudge.daysOfWeek)} at ${createdNudge.timesOfDay.join(', ')} IST)`
            : `${createdNudge.frequency} Nudge at ${createdNudge.timesOfDay.join(', ')} IST`;
          agentTaskDirective = `[NUDGES MODE — TASK REGISTERED (ID: ${createdNudge.id})]: ${cleanedNudgeText}\n\n(Note: "${createdNudge.title}" has been added to the user's Nudges page as a ${scheduleExplain}. If the title, schedule, or category should be refined, call \`nudge_create_repetitive_task\` with \`id: "${createdNudge.id}"\`. Confirm the exact schedule to the user${isOneTime ? ' (noting that it is a fixed-time Nudge Schedule for that appointed time and will move to Completed Nudge Schedules once completed)' : ', and execute the first check/run right now if applicable — making sure to include the actual fetched brief/results directly in your final response'}!)`;
        }

        const isStealthMode = Boolean(body?.stealthMode);
        const isBotSystemCmd = /^\/(?:stop|reset)\b/i.test(displayUserText.trim());
        if (!isBotSystemCmd && !activeUsers.has(chatId)) {
          pendingUserMessageByChat.set(chatId, {
            text: displayUserText,
            ...(incomingImage
              ? {
                  imageDataUrl:
                    incomingImage.publicUrl ||
                    (incomingImage.dataUrl && incomingImage.dataUrl.length <= 15_000_000
                      ? incomingImage.dataUrl
                      : ''),
                  imageName: incomingImage.fileName,
                  fileType: incomingImage.fileType,
                  fileSize: incomingImage.fileSize,
                  mimeType: incomingImage.mimeType,
                }
              : {}),
            created_at: new Date().toISOString(),
          });
        }

        // Fire and process asynchronously just like incoming Telegram updates
        processIncomingUserMessage(
          chatId,
          displayUserText,
          undefined,
          incomingImage,
          false,
          agentTaskDirective,
          isStealthMode
        ).catch((err) => {
          console.error('[Dashboard Chat] Error processing message:', err);
        });
        sendJson(res, 200, {
          ok: true,
          chatId,
          viewport: getChatViewportConfig(chatId),
          fileUrl: incomingImage?.publicUrl || undefined,
          nudge: createdNudge,
          message:
            text === '/stop'
              ? 'Stopping task and pausing sandbox...'
              : text === '/reset'
              ? 'Resetting session...'
              : isNudgeMode
              ? 'Nudge scheduled and sent to Windface agent.'
              : incomingImage
              ? isImageAttachment(incomingImage)
                ? 'Image sent to Windface agent for inspection.'
                : `File "${incomingImage.fileName || 'attachment'}" sent to Windface agent.`
              : 'Task sent to Windface agent.',
        });
        return;
      }

      if (pathname === '/api/dashboard/chat/screenshot' && (req.method === 'GET' || req.method === 'POST')) {
        const primaryChatId = await getPrimaryChatId();
        const requestedChatId = Number(reqUrl.searchParams.get('chatId') || 0);
        const chatId = requestedChatId > 0 ? requestedChatId : getActiveWebChatId(primaryChatId);
        const existingEvents = getWebChatRichEvents(chatId);
        const latestPhoto = [...existingEvents].reverse().find((e) => e.type === 'photo' && e.imageDataUrl);
        if (latestPhoto && reqUrl.searchParams.get('force') !== '1') {
          sendJson(res, 200, { ok: true, imageDataUrl: latestPhoto.imageDataUrl, cached: true });
          return;
        }
        try {
          let desktop = activeDesktops.get(chatId) || activeDesktops.get(primaryChatId);
          if (!desktop) {
            const savedId = (await getSession(chatId)) || (await getSession(primaryChatId));
            if (savedId) {
              desktop = await Sandbox.connect(savedId, {
                timeoutMs: 30 * 60 * 1000,
                lifecycle: { onTimeout: 'pause', autoResume: true },
              } as any);
              activeDesktops.set(chatId, desktop);
              startHeartbeat(chatId, desktop);
            }
          }
          if (!desktop) {
            sendJson(res, 200, { ok: false, error: 'No active sandbox available.' });
            return;
          }
          const isWebDashShot = isWindfaceWebDashboardRequest(req);
          const reqViewportParam = reqUrl.searchParams.get('viewport');
          const desiredShotMode: 'desktop' | 'mobile' = reqViewportParam
            ? normalizeViewportConfig(reqViewportParam).mode
            : isWebDashShot
            ? 'desktop'
            : 'mobile';
          let browser = activeBrowsers.get(chatId) || activeBrowsers.get(primaryChatId);
          let buf: Buffer | null = null;
          if (browser && browser.isOpen()) {
            if (browser.getViewportConfig().mode !== desiredShotMode) {
              await browser.setViewportConfig(normalizeViewportConfig(desiredShotMode), true).catch(() => {});
              await new Promise((r) => setTimeout(r, 400));
            }
            buf = await browser.takeScreenshot(false, undefined, false).catch(() => null);
          }
          if (!buf) {
            const rawBytes = await desktop.screenshot('bytes');
            buf = Buffer.from(rawBytes);
          }
          const isPng = buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50;
          const dataUrl = `data:${isPng ? 'image/png' : 'image/jpeg'};base64,${buf.toString('base64')}`;
          addWebChatRichEvent({
            chatId,
            type: 'photo',
            imageDataUrl: dataUrl,
          });
          if (!activeUsers.has(chatId)) {
            startIdleTimeout(chatId);
          }
          sendJson(res, 200, { ok: true, imageDataUrl: dataUrl });
        } catch (err: any) {
          sendJson(res, 200, { ok: false, error: err?.message || 'Screenshot capture failed.' });
        }
        return;
      }

      if (pathname === '/api/dashboard/logins' && req.method === 'GET') {
        const chatId = await getPrimaryChatId();
        const isExplicitRefresh = reqUrl.searchParams.get('refresh') === '1';
        let desktop = activeDesktops.get(chatId);
        let browser = activeBrowsers.get(chatId);

        if (desktop) {
          try {
            await desktop.setTimeout(30 * 60 * 1000, { requestTimeoutMs: 3000 });
          } catch {
            activeDesktops.delete(chatId);
            desktop = undefined;
            if (browser) {
              await browser.disconnect().catch(() => {});
              activeBrowsers.delete(chatId);
              browser = undefined;
            }
          }
        }

        if (!desktop && isExplicitRefresh) {
          try {
            const savedSandboxId = await getSession(chatId);
            if (savedSandboxId) {
              desktop = await Sandbox.connect(savedSandboxId, {
                timeoutMs: 30 * 60 * 1000,
                lifecycle: { onTimeout: 'pause', autoResume: true },
              } as any);
              activeDesktops.set(chatId, desktop);
              startHeartbeat(chatId, desktop);
              if (!activeUsers.has(chatId)) {
                startIdleTimeout(chatId);
              }
            }
          } catch {}
        }

        if (!browser && desktop) {
          browser = new BrowserManager({ desktop });
          activeBrowsers.set(chatId, browser);
        }

        let rawBrowserData: any = undefined;
        if (browser && desktop) {
          try {
            rawBrowserData = await browser.getSavedWebsiteLogins();
          } catch {}
        }
        if (!rawBrowserData) {
          rawBrowserData = getHostBrowserCheckpoint();
        }
        await syncWebsiteLoginsWithSupabase(isExplicitRefresh).catch(() => {});
        const logins = buildWebsiteLoginItems(rawBrowserData);
        sendJson(res, 200, {
          logins,
          syncedAt: rawBrowserData?.updatedAt || new Date().toISOString(),
          liveConnected: Boolean(desktop && browser?.isOpen()),
        });
        return;
      }

      if (pathname === '/api/dashboard/logins/revoke' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const domain = String(body?.domain || '').trim();
        if (!domain) {
          sendJson(res, 400, { error: 'Domain is required.' });
          return;
        }

        // 1. Immediately mark the domain as revoked and purge its cookies/origins from the host checkpoint
        const hostRevoke = markDomainRevoked(domain);
        BrowserManager.markPendingLivePurge(domain);
        const chatId = await getPrimaryChatId();
        let desktop = activeDesktops.get(chatId);
        let liveRevokeResult = { loggedOutPages: 0, removedCookies: 0, removedOrigins: 0 };

        if (desktop) {
          try {
            await desktop.setTimeout(30 * 60 * 1000, { requestTimeoutMs: 1800 });
          } catch {
            activeDesktops.delete(chatId);
            desktop = undefined;
          }
        }

        if (desktop) {
          // Warm sandbox: execute parallel live browser cookie/tab purge with a strict 3.5s bound
          let browser = activeBrowsers.get(chatId);
          if (!browser) {
            browser = new BrowserManager({ desktop });
            activeBrowsers.set(chatId, browser);
          } else {
            browser.setDesktop(desktop);
          }

          const revokePromise = browser.revokeWebsiteLogin(domain).catch(() => ({
            loggedOutPages: 0,
            removedCookies: 0,
            removedOrigins: 0,
          }));

          liveRevokeResult = await Promise.race([
            revokePromise,
            new Promise<{ loggedOutPages: number; removedCookies: number; removedOrigins: number }>((resolve) =>
              setTimeout(() => resolve({ loggedOutPages: 0, removedCookies: 0, removedOrigins: 0 }), 3500)
            ),
          ]);

          if (!activeUsers.has(chatId)) {
            startIdleTimeout(chatId);
          }
        } else {
          // Cold/paused sandbox: return fast to the UI and sync VM checkpoint in the background
          (async () => {
            try {
              const savedSandboxId = await getSession(chatId);
              if (!savedSandboxId) return;
              const bgDesktop = await Sandbox.connect(savedSandboxId, {
                timeoutMs: 30 * 60 * 1000,
                lifecycle: { onTimeout: 'pause', autoResume: true },
              } as any);
              activeDesktops.set(chatId, bgDesktop);
              startHeartbeat(chatId, bgDesktop);
              let bgBrowser = activeBrowsers.get(chatId);
              if (!bgBrowser) {
                bgBrowser = new BrowserManager({ desktop: bgDesktop });
                activeBrowsers.set(chatId, bgBrowser);
              } else {
                bgBrowser.setDesktop(bgDesktop);
              }
              await bgBrowser.revokeWebsiteLogin(domain).catch(() => {});
              if (!activeUsers.has(chatId)) {
                startIdleTimeout(chatId);
              }
            } catch {}
          })();
        }

        const totalRemovedCookies = Math.max(hostRevoke.removedCookies, liveRevokeResult.removedCookies);
        const logins = buildWebsiteLoginItems(getHostBrowserCheckpoint());
        sendJson(res, 200, {
          ok: true,
          removedCookies: totalRemovedCookies,
          loggedOutPages: liveRevokeResult.loggedOutPages,
          message: `Logged out of ${domain} and revoked login access (${totalRemovedCookies} cookies & session storage cleared).`,
          logins,
        });
        return;
      }

      if (pathname === '/api/dashboard/logins/dismiss' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const domain = String(body?.domain || '').trim();
        if (!domain) {
          sendJson(res, 400, { error: 'Domain is required.' });
          return;
        }
        dismissRevokedDomain(domain);
        const logins = buildWebsiteLoginItems(getHostBrowserCheckpoint());
        sendJson(res, 200, {
          ok: true,
          message: `Removed ${domain} from revoked list.`,
          logins,
        });
        return;
      }

      if (pathname === '/api/dashboard/logins/save' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const domain = String(body?.domain || '').trim();
        if (!domain) {
          sendJson(res, 400, { error: 'Website domain or URL is required.' });
          return;
        }
        try {
          const item = await upsertSavedWebsiteCredentials({
            domainOrUrl: domain,
            siteName: body?.siteName ? String(body.siteName).trim() : undefined,
            category: body?.category ? String(body.category).trim() : undefined,
            authMethod: body?.authMethod === 'otp_only' ? 'otp_only' : 'password',
            username: body?.username !== undefined ? String(body.username).trim() : undefined,
            email: body?.email !== undefined ? String(body.email).trim() : undefined,
            phone: body?.phone !== undefined ? String(body.phone).trim() : undefined,
            password: body?.password !== undefined ? String(body.password) : undefined,
            accountName: body?.accountName !== undefined ? String(body.accountName).trim() : undefined,
            userId: body?.userId !== undefined ? String(body.userId).trim() : undefined,
            loginUrl: body?.loginUrl !== undefined ? String(body.loginUrl).trim() : undefined,
            notes: body?.notes !== undefined ? String(body.notes).trim() : undefined,
            autoRelogin: body?.autoRelogin !== undefined ? Boolean(body.autoRelogin) : true,
          });
          if (!item) {
            sendJson(res, 400, { error: 'Invalid website domain.' });
            return;
          }
          const logins = buildWebsiteLoginItems(getHostBrowserCheckpoint());
          sendJson(res, 200, {
            ok: true,
            item,
            logins,
            message: `Saved login credentials for ${item.siteName} (${domain}) to Supabase.`,
          });
        } catch (err: any) {
          sendJson(res, 400, { error: err?.message || 'Failed to save website credentials.' });
        }
        return;
      }

      if (pathname === '/api/dashboard/integrations' && req.method === 'GET') {
        const shouldSync = reqUrl.searchParams.get('sync') === 'true';
        const integrations = shouldSync
          ? await syncComposioConnectedAccounts()
          : getEnrichedIntegrationsList();
        const totalActionsCount = integrations.reduce((acc, it) => acc + (it.actionCount || 0), 0);
        sendJson(res, 200, {
          integrations,
          apiKeyConfigured: Boolean(getComposioApiKey()),
          totalActionsCount,
        });
        return;
      }

      if (pathname === '/api/dashboard/integrations/initiate' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const appId = String(body?.id || body?.appId || '').trim();
        const accountHint = String(body?.account || 'ashutoshrishi844101@gmail.com').trim();
        const forceNew = Boolean(body?.forceNew);
        const redirectUri =
          String(body?.redirectUri || '').trim() ||
          `${process.env.PUBLIC_BASE_URL || 'http://localhost:3000'}/api/composio/oauth/callback?appId=${encodeURIComponent(appId)}`;
        try {
          const initRes = await initiateComposioAppConnection({
            appId,
            redirectUri,
            accountHint,
            forceNew,
          });
          sendJson(res, 200, {
            ok: true,
            ...initRes,
            integrations: getEnrichedIntegrationsList(),
          });
        } catch (err: any) {
          sendJson(res, 500, {
            ok: false,
            error: err?.message || 'Failed to generate Composio authentication link.',
          });
        }
        return;
      }

      if (pathname === '/api/dashboard/integrations/status' && req.method === 'GET') {
        const appId = String(reqUrl.searchParams.get('appId') || '').trim();
        const statusRes = await checkComposioSingleAppStatus(appId);
        sendJson(res, 200, {
          ok: true,
          ...statusRes,
          integrations: getEnrichedIntegrationsList(),
        });
        return;
      }

      if (pathname === '/api/composio/oauth/authorize' && req.method === 'GET') {
        const appId = String(reqUrl.searchParams.get('appId') || 'gmail').trim();
        const accountDefault = String(
          reqUrl.searchParams.get('account') || 'ashutoshrishi844101@gmail.com'
        ).trim();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(renderComposioPopupAuthorizeHtml({ appId, accountDefault }));
        return;
      }

      if (
        (pathname === '/api/composio/oauth/callback' ||
          pathname === '/api/composio/oauth/callback/') &&
        req.method === 'GET'
      ) {
        const appId = String(
          reqUrl.searchParams.get('appId') ||
            reqUrl.searchParams.get('app') ||
            reqUrl.searchParams.get('toolkit') ||
            ''
        ).trim();
        const account = String(
          reqUrl.searchParams.get('account') ||
            reqUrl.searchParams.get('email') ||
            'ashutoshrishi844101@gmail.com'
        ).trim();
        const tokenParam = String(reqUrl.searchParams.get('token') || '').trim();
        const connectedAccountId = String(
          reqUrl.searchParams.get('connectedAccountId') ||
            reqUrl.searchParams.get('connected_account_id') ||
            ''
        ).trim();

        if (appId) {
          connectOAuthIntegration(
            appId,
            account,
            tokenParam ? `${tokenParam.slice(0, 8)}...` : undefined,
            connectedAccountId || undefined
          );
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Composio Authorization Complete</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #FAFAFA; color: #09090B; }
    .box { background: #fff; border: 1px solid #E4E4E7; border-radius: 16px; padding: 24px 32px; text-align: center; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
  </style>
</head>
<body>
  <div class="box">
    <h3 style="margin: 0 0 8px; font-size: 16px;">Integration Connected</h3>
    <p style="margin: 0; font-size: 13px; color: #52525B;">Syncing with Windface Dashboard... This window will close automatically.</p>
  </div>
  <script>
    try {
      if (window.opener) {
        window.opener.postMessage({ type: 'COMPOSIO_OAUTH_SUCCESS', appId: ${JSON.stringify(appId)} }, '*');
        setTimeout(() => window.close(), 250);
      } else {
        window.location.href = '/dashboard';
      }
    } catch (e) {
      window.close();
    }
  </script>
</body>
</html>`);
        return;
      }

      if (pathname === '/api/dashboard/integrations/connect' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body?.id) {
          connectOAuthIntegration(
            String(body.id),
            String(body.account || 'ashutoshrishi844101@gmail.com'),
            body.token ? String(body.token) : undefined,
            body.connectedAccountId ? String(body.connectedAccountId) : undefined
          );
        }
        sendJson(res, 200, { ok: true, integrations: getEnrichedIntegrationsList() });
        return;
      }

      if (pathname === '/api/dashboard/integrations/disconnect' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body?.id) {
          await disconnectComposioApp(String(body.id));
        }
        sendJson(res, 200, { ok: true, integrations: getEnrichedIntegrationsList() });
        return;
      }

      if (pathname === '/api/dashboard/integrations/actions' && req.method === 'GET') {
        const appId = String(reqUrl.searchParams.get('appId') || '').trim();
        const query = String(reqUrl.searchParams.get('q') || '').trim();
        const actions = await getComposioActionsForApp(appId, query || undefined);
        sendJson(res, 200, { ok: true, appId, actions });
        return;
      }

      if (pathname === '/api/dashboard/integrations/execute' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const actionSlug = String(body?.actionSlug || '').trim();
        const appId = body?.appId ? String(body.appId).trim() : undefined;
        const actionArgs =
          body?.arguments && typeof body.arguments === 'object' ? body.arguments : {};
        const execResult = await executeComposioAction({
          actionSlug,
          appId,
          arguments: actionArgs,
        });
        sendJson(res, 200, execResult);
        return;
      }

      if (pathname === '/api/dashboard/memory' && req.method === 'GET') {
        const chatId = await getPrimaryChatId();
        const shouldSync = reqUrl.searchParams.get('sync') === 'true';
        const mem = shouldSync ? await syncAgentMemoryWithSupabase() : getAgentMemory();
        const sandboxId = activeDesktops.get(chatId)?.sandboxId || (await getSession(chatId)) || null;
        sendJson(res, 200, {
          ok: true,
          memory: mem.content,
          updatedAt: mem.updatedAt,
          activeChatId: chatId,
          sandboxId,
        });
        return;
      }

      if (pathname === '/api/dashboard/memory' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const newMemory = typeof body?.memory === 'string' ? body.memory : '';
        const saved = setAgentMemory(newMemory);
        // Clean up any stale soul.md live directives so the single Memory Box is the single source of truth
        clearSoulLiveDirectives();
        sendJson(res, 200, {
          ok: true,
          memory: saved.content,
          updatedAt: saved.updatedAt,
        });
        return;
      }

      if (pathname === '/api/dashboard/memory/clear' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const chatId = await getPrimaryChatId();
        const cleared = clearAgentMemory();
        clearSoulLiveDirectives();
        clearMidTaskSteering(chatId);
        if (body?.clearChatHistory) {
          await clearChatHistoryFromSupabase(chatId);
          clearWebChatRichEvents(chatId);
        }
        sendJson(res, 200, {
          ok: true,
          memory: cleared.content,
          updatedAt: cleared.updatedAt,
        });
        return;
      }

      if (pathname === '/api/dashboard/mascot' && req.method === 'GET') {
        const shouldSync = reqUrl.searchParams.get('sync') !== 'false';
        const mascot = shouldSync
          ? await syncDashboardMascotWithSupabase(reqUrl.searchParams.get('force') === 'true')
          : getDashboardMascot();
        sendJson(res, 200, {
          ok: true,
          mascot,
        });
        return;
      }

      if (pathname === '/api/dashboard/mascot' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const mascotId = typeof body?.id === 'string' ? body.id.trim() : '';
        const mascotName = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!mascotId || !mascotName) {
          sendJson(res, 400, { ok: false, error: 'Missing mascot id or name.' });
          return;
        }
        const { mascot, savedToSupabase } = await setDashboardMascot(mascotId, mascotName);
        sendJson(res, 200, {
          ok: true,
          mascot,
          savedToSupabase,
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges' && req.method === 'GET') {
        const shouldSync = reqUrl.searchParams.get('sync') === 'true' || getAgentNudges().length === 0;
        const nudges = shouldSync ? await syncNudgesWithSupabase(true) : getAgentNudges();
        const proactiveConfig = getProactiveConfig();
        const memoryFactsCount = (getAgentMemory().content || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean).length;
        const connectedAppsCount = getEnrichedIntegrationsList().filter(
          (i) => i.status === 'connected'
        ).length;
        const savedLoginsCount = buildWebsiteLoginItems(getHostBrowserCheckpoint()).filter(
          (l) => l.loginStatus === 'logged_in'
        ).length;
        sendJson(res, 200, {
          ok: true,
          nudges,
          proactiveConfig,
          contextStats: {
            memoryFactsCount,
            connectedAppsCount,
            savedLoginsCount,
            activeNudgesCount: nudges.filter((n) => n.status === 'active').length,
          },
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawTitle = String(body?.title || '').trim();
        const instruction = String(body?.instruction || rawTitle).trim();
        if (!rawTitle && !instruction) {
          sendJson(res, 400, { error: 'Task title and instruction are required.' });
          return;
        }
        const naturalScheduleText = String(body?.naturalScheduleText || body?.scheduledAt || '').trim();
        const parsedNatural = parseNaturalNudgeSchedule(
          naturalScheduleText ? `${naturalScheduleText} ${instruction}` : instruction
        );

        const isOneTime =
          body?.nudgeType === 'one_time' ||
          body?.frequency === 'once' ||
          Boolean(body?.scheduledAt && String(body.scheduledAt).trim()) ||
          (Boolean(body?.naturalScheduleText) && parsedNatural.nudgeType === 'one_time');

        let resolvedScheduledAt = body?.scheduledAt ? String(body.scheduledAt).trim() : undefined;
        let resolvedDateLabel = body?.scheduledDateLabel ? String(body.scheduledDateLabel).trim() : undefined;

        if (isOneTime) {
          if (resolvedScheduledAt && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(resolvedScheduledAt)) {
            const p = parseNaturalNudgeSchedule(resolvedScheduledAt);
            if (p.scheduledAt) {
              resolvedScheduledAt = p.scheduledAt;
              resolvedDateLabel = resolvedDateLabel || p.scheduledDateLabel;
            }
          }
          if (!resolvedScheduledAt && parsedNatural.scheduledAt) {
            resolvedScheduledAt = parsedNatural.scheduledAt;
            resolvedDateLabel = resolvedDateLabel || parsedNatural.scheduledDateLabel;
          }
          if (resolvedScheduledAt && !resolvedDateLabel) {
            resolvedDateLabel = formatFixedScheduleLabel(resolvedScheduledAt);
          }
        }

        const rawTimes = Array.isArray(body?.timesOfDay)
          ? body.timesOfDay
          : typeof body?.timeOfDay === 'string' && body.timeOfDay.trim()
          ? body.timeOfDay.split(',').map((s: string) => s.trim())
          : resolvedScheduledAt && /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.test(resolvedScheduledAt)
          ? [resolvedScheduledAt.slice(11, 16)]
          : parsedNatural.timesOfDay;

        const effectiveFrequency = isOneTime
          ? 'once'
          : body?.frequency === 'weekly' ||
            body?.frequency === '3x_daily' ||
            body?.frequency === 'weekdays' ||
            body?.frequency === 'daily'
          ? body.frequency
          : parsedNatural.frequency || 'daily';

        const effectiveDaysOfWeek =
          effectiveFrequency === 'weekly'
            ? Array.isArray(body?.daysOfWeek) && body.daysOfWeek.length > 0
              ? body.daysOfWeek.map((d: any) => Number(d)).filter((d: number) => d >= 0 && d <= 6)
              : parsedNatural.daysOfWeek || [1]
            : undefined;

        const effectiveTitle =
          rawTitle ||
          parsedNatural.cleanedTitleHint?.slice(0, 64) ||
          instruction.slice(0, 60);

        const saved = upsertAgentNudge({
          id: body?.id ? String(body.id) : undefined,
          title: effectiveTitle.charAt(0).toUpperCase() + effectiveTitle.slice(1),
          instruction,
          nudgeType: isOneTime ? 'one_time' : 'recurring',
          frequency: effectiveFrequency,
          daysOfWeek: effectiveDaysOfWeek,
          scheduledAt: isOneTime ? resolvedScheduledAt : undefined,
          scheduledDateLabel: isOneTime ? resolvedDateLabel : undefined,
          timesOfDay: rawTimes,
          category: body?.category
            ? String(body.category).trim()
            : isOneTime
            ? 'Nudge Schedule'
            : effectiveFrequency === 'weekly'
            ? 'Weekly Routine'
            : 'Daily Routine',
          status:
            body?.status === 'paused'
              ? 'paused'
              : body?.status === 'completed'
              ? 'completed'
              : 'active',
          createdBy: 'user',
        });
        sendJson(res, 200, {
          ok: true,
          nudge: saved,
          nudges: getAgentNudges(),
          proactiveConfig: getProactiveConfig(),
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges/toggle' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (typeof body?.proactiveEnabled === 'boolean' || Array.isArray(body?.slots)) {
          const updatedConfig = updateProactiveConfig({
            enabled: typeof body?.proactiveEnabled === 'boolean' ? body.proactiveEnabled : undefined,
            slots: Array.isArray(body?.slots) ? body.slots : undefined,
            minIdleMinutesBeforeProactive:
              typeof body?.minIdleMinutesBeforeProactive === 'number'
                ? body.minIdleMinutesBeforeProactive
                : undefined,
          });
          sendJson(res, 200, {
            ok: true,
            proactiveConfig: updatedConfig,
            nudges: getAgentNudges(),
          });
          return;
        }
        const id = String(body?.id || '').trim();
        if (!id) {
          sendJson(res, 400, { error: 'Nudge id is required.' });
          return;
        }
        const updated =
          body?.status === 'completed'
            ? recordAgentNudgeRun(
                id,
                body?.summary
                  ? String(body.summary)
                  : 'Task completed and moved to Completed Nudge Schedules.',
                undefined,
                true
              )
            : toggleAgentNudgeStatus(
                id,
                body?.status === 'active' || body?.status === 'paused' ? body.status : undefined
              );
        sendJson(res, 200, {
          ok: true,
          nudge: updated,
          nudges: getAgentNudges(),
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges/delete' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const id = String(body?.id || '').trim();
        if (!id) {
          sendJson(res, 400, { error: 'Nudge id is required.' });
          return;
        }
        deleteAgentNudge(id);
        sendJson(res, 200, {
          ok: true,
          nudges: getAgentNudges(),
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges/run' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const id = String(body?.id || '').trim();
        const match = getAgentNudges().find((n) => n.id === id);
        if (!match) {
          sendJson(res, 404, { error: 'Nudge not found.' });
          return;
        }
        const primaryChatId = await getPrimaryChatId();
        const chatId = getActiveWebChatId(primaryChatId);
        const isOneTime = match.nudgeType === 'one_time' || match.frequency === 'once';
        recordAgentNudgeRun(
          match.id,
          isOneTime
            ? 'Executed and completed — moved to Completed Nudge Schedules.'
            : 'Triggered on-demand by user — running in chat now.',
          undefined,
          isOneTime
        );
        const runTaskText = isOneTime
          ? `[Executing Nudge Schedule — ${match.title} (${match.scheduledDateLabel || match.scheduledAt || 'Fixed Task'})]: ${match.instruction}`
          : `[Running ${match.frequency === 'weekly' ? 'Weekly' : 'Daily'} Nudge — ${match.title}]: ${match.instruction}`;
        processIncomingUserMessage(chatId, runTaskText).catch((err) => {
          console.error('[Nudges Run] Error executing nudge:', err);
        });
        sendJson(res, 200, {
          ok: true,
          chatId,
          nudge: getAgentNudges().find((n) => n.id === id),
          nudges: getAgentNudges(),
          message: isOneTime
            ? `Running "${match.title}" in chat and moving to Completed Nudge Schedules.`
            : `Running "${match.title}" in chat now.`,
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges/proactive-config' && (req.method === 'GET' || req.method === 'POST')) {
        if (req.method === 'GET') {
          const proactiveConfig = getProactiveConfig();
          sendJson(res, 200, {
            ok: true,
            enabled: proactiveConfig.enabled,
            proactiveConfig,
          });
          return;
        }
        const body = await readJsonBody(req);
        const hasEnabled = typeof body?.enabled === 'boolean';
        const hasProactiveEnabled = typeof body?.proactiveEnabled === 'boolean';
        const hasSlots = Array.isArray(body?.slots);
        const hasMinIdle = typeof body?.minIdleMinutesBeforeProactive === 'number';
        if (!hasEnabled && !hasProactiveEnabled && !hasSlots && !hasMinIdle) {
          sendJson(res, 400, { ok: false, error: 'Boolean "enabled" field is required.' });
          return;
        }
        const updatedConfig = updateProactiveConfig({
          enabled: hasEnabled ? body.enabled : hasProactiveEnabled ? body.proactiveEnabled : undefined,
          slots: hasSlots ? body.slots : undefined,
          minIdleMinutesBeforeProactive: hasMinIdle ? body.minIdleMinutesBeforeProactive : undefined,
        });
        sendJson(res, 200, {
          ok: true,
          enabled: updatedConfig.enabled,
          proactiveConfig: updatedConfig,
          nudges: getAgentNudges(),
        });
        return;
      }

      if (pathname === '/api/dashboard/nudges/proactive-check' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const slot =
          body?.slot === 'morning' || body?.slot === 'afternoon' || body?.slot === 'evening'
            ? body.slot
            : 'manual';
        const checkResult = await evaluateAndSendProactiveCheckIn(slot, true);
        sendJson(res, 200, {
          ok: true,
          ...checkResult,
          proactiveConfig: getProactiveConfig(),
          nudges: getAgentNudges(),
        });
        return;
      }

      // 4. Serve the Windface Homepage at / and /home, and User Dashboard at /dashboard
      if (pathname === '/favicon.png') {
        const favPath = path.resolve(process.cwd(), 'public/favicon.png');
        if (fs.existsSync(favPath)) {
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' });
          fs.createReadStream(favPath).pipe(res);
          return;
        }
      }

      if (pathname === '/' || pathname === '/home') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        if (reqUrl.searchParams.get('view') === 'dashboard') {
          const initialMascot = await syncDashboardMascotWithSupabase();
          res.end(renderWindfaceDashboardHtml(initialMascot));
        } else {
          res.end(renderWindfaceHomepageHtml());
        }
        return;
      }

      if (pathname === '/dashboard') {
        const initialMascot = await syncDashboardMascotWithSupabase();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(renderWindfaceDashboardHtml(initialMascot));
        return;
      }
    } catch (err) {
      console.error('[HTTP Server Route Error]:', err);
    }

    const hasE2b = Boolean((process.env.E2B_API_KEY || '').trim());
    const llmSummary = getActiveLlmProviderSummary();
    const supabaseSummary = await getSupabaseHealthSummary();
    const proxySummary = getActiveProxySummary();
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(
      isBotStopped
        ? `Windface Backend API is running on port ${appPort} (Mode: Mobile & Web API, E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}, Proxy: ${proxySummary}, LLM: ${llmSummary}, Supabase: ${supabaseSummary}).\n`
        : isPollingActive
        ? `Windface Server is running on port ${appPort} (Mode: API + Telegram, E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}, Proxy: ${proxySummary}, LLM: ${llmSummary}, Supabase: ${supabaseSummary}).\n`
        : `Windface Backend API is running on port ${appPort} (Mode: Mobile & Web API, E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}, Proxy: ${proxySummary}, LLM: ${llmSummary}, Supabase: ${supabaseSummary}).\n`
    );
  };
  if (typeof (globalThis as any).__attachWindfaceHttpHandler === 'function') {
    (globalThis as any).__attachWindfaceHttpHandler(requestListener);
  } else {
    const healthServer = http.createServer(requestListener);
    healthServer.on('error', (err) => {
      console.error('[HealthServer Error]:', err);
    });
    healthServer.listen(appPort, '0.0.0.0', () => {
      console.log(`Health server listening on port ${appPort}`);
    });
  }
}

export const IDLE_CUTOFF_MS = 10 * 60 * 1000; // 10 minutes idle cutoff
export const HEARTBEAT_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes heartbeat lease renewal (prevents E2B 5-min resume timeout)

export const activeUsers = new Set<number>();
export const idleTimeouts = new Map<number, NodeJS.Timeout>();
export const heartbeats = new Map<number, NodeJS.Timeout>();
export const activeDesktops = new Map<number, Sandbox>();
export const activeBrowsers = new Map<number, BrowserManager>();
export const messageQueues = new Map<number, string[]>();
export const queuedTaskImagesByChat = new Map<number, Array<IncomingChatImage | undefined>>();
export const queuedTaskAlreadySavedByChat = new Map<number, boolean[]>();
export const activeTaskByChat = new Map<number, string>();
export const messageReactionsByChat = new Map<number, Record<string, string>>();
export interface PendingAskUserPayload {
  id: string;
  question: string;
  options: string[];
  allowMultiple: boolean;
  customInputPlaceholder: string;
  contextTitle: string;
  screenshotDataUrl?: string;
  createdAt: string;
}

export const pendingUserAnswers = new Map<number, (answer: string) => void>();
export const latestStatusByChat = new Map<number, string>();
export const pendingQuestionTextByChat = new Map<number, string>();
export const pendingAskUserByChat = new Map<number, PendingAskUserPayload>();
export const liveVncUrlByChat = new Map<number, string>();
export const pendingUserMessageByChat = new Map<
  number,
  {
    text: string;
    imageDataUrl?: string;
    imageName?: string;
    fileType?: string;
    fileSize?: string;
    mimeType?: string;
    created_at: string;
  }
>();
export const liveStepLogsByChat = new Map<number, string[]>();
export const chatViewportByChat = new Map<number, ViewportConfig>();

export type ChatSseEventName =
  | 'step'
  | 'status'
  | 'live_url'
  | 'ask_user'
  | 'upi_qr'
  | 'checkout_breakdown'
  | 'message'
  | 'done';

const chatSseClientsByChat = new Map<number, Set<http.ServerResponse>>();
let chatSseEventSeq = 0;

function isWindfaceWebDashboardRequest(req: http.IncomingMessage, body?: any): boolean {
  const clientHeader = String(req.headers['x-windface-client'] || '').trim().toLowerCase();
  if (clientHeader === 'web-dashboard' || clientHeader === 'dashboard') return true;
  const bodyClient = String(body?.client || '').trim().toLowerCase();
  if (bodyClient === 'web-dashboard' || bodyClient === 'dashboard') return true;
  const referer = String(req.headers.referer || '').trim().toLowerCase();
  if (/\/dashboard(?:\b|[/?#])|[?&]view=dashboard\b/.test(referer)) return true;
  return false;
}

export function getChatViewportConfig(
  chatId: number,
  fallbackMode: 'desktop' | 'mobile' = 'mobile'
): ViewportConfig {
  const existing = chatViewportByChat.get(chatId);
  return existing ? { ...existing } : normalizeViewportConfig(fallbackMode);
}

function isSameViewportConfig(a?: ViewportConfig, b?: ViewportConfig): boolean {
  if (!a || !b) return false;
  return (
    a.mode === b.mode &&
    a.width === b.width &&
    a.height === b.height &&
    a.isMobile === b.isMobile &&
    a.deviceScaleFactor === b.deviceScaleFactor
  );
}

export async function applyChatViewportConfig(
  chatId: number,
  config: ViewportConfig,
  options?: { resizeX11?: boolean }
): Promise<boolean> {
  const prev = chatViewportByChat.get(chatId);
  const browser = activeBrowsers.get(chatId);
  const unchanged =
    isSameViewportConfig(prev, config) &&
    (!browser || isSameViewportConfig(browser.getViewportConfig(), config));

  chatViewportByChat.set(chatId, { ...config });

  if (unchanged && !options?.resizeX11) {
    return true;
  }

  let appliedLive = false;
  if (browser) {
    try {
      const res = await Promise.race([
        browser.setViewportConfig(config, true, Boolean(options?.resizeX11)),
        new Promise<{ viewport: ViewportConfig; appliedLive: boolean }>((r) =>
          setTimeout(() => r({ viewport: config, appliedLive: false }), 3000)
        ),
      ]);
      appliedLive = res.appliedLive;
    } catch {}
  } else if (options?.resizeX11) {
    const desktop = activeDesktops.get(chatId);
    if (desktop) {
      appliedLive = await Promise.race([
        resizeSandboxX11Display(desktop, config.width, config.height).catch(() => false),
        new Promise<boolean>((r) => setTimeout(() => r(false), 3000)),
      ]);
    }
  }
  return appliedLive;
}

export function emitChatSseEvent(
  chatId: number,
  eventName: ChatSseEventName,
  data: Record<string, any>
): void {
  const clients = chatSseClientsByChat.get(chatId);
  if (!clients || clients.size === 0) return;
  const id = ++chatSseEventSeq;
  const payload = JSON.stringify({
    chatId,
    timestamp: new Date().toISOString(),
    ...data,
  });
  const frame = `id: ${id}\nevent: ${eventName}\ndata: ${payload}\n\n`;
  for (const res of Array.from(clients)) {
    if (res.writableEnded || res.destroyed) {
      clients.delete(res);
      continue;
    }
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
  if (clients.size === 0) {
    chatSseClientsByChat.delete(chatId);
  }
}

function attachChatSseClient(
  chatId: number,
  req: http.IncomingMessage,
  res: http.ServerResponse
): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  if (typeof (res as any).flushHeaders === 'function') {
    (res as any).flushHeaders();
  }
  res.write(': connected\n\n');

  let clients = chatSseClientsByChat.get(chatId);
  if (!clients) {
    clients = new Set();
    chatSseClientsByChat.set(chatId, clients);
  }
  clients.add(res);

  // Send immediate catch-up snapshot so clients connecting mid-task have current state right away
  const isRunning = activeUsers.has(chatId);
  const latestStatus = latestStatusByChat.get(chatId) || '';
  const activeTask = activeTaskByChat.get(chatId) || '';
  const liveUrl = liveVncUrlByChat.get(chatId) || '';
  const pendingAskUser = pendingAskUserByChat.get(chatId) || null;
  const writeInitial = (eventName: ChatSseEventName, data: Record<string, any>) => {
    if (res.writableEnded || res.destroyed) return;
    try {
      const id = ++chatSseEventSeq;
      res.write(
        `id: ${id}\nevent: ${eventName}\ndata: ${JSON.stringify({
          chatId,
          timestamp: new Date().toISOString(),
          ...data,
        })}\n\n`
      );
    } catch {}
  };
  writeInitial('status', {
    isRunning,
    status: latestStatus,
    activeTask,
    viewport: getChatViewportConfig(chatId),
  });
  if (liveUrl) {
    writeInitial('live_url', { liveUrl });
  }
  if (pendingAskUser) {
    writeInitial('ask_user', pendingAskUser);
  }

  const heartbeat = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      cleanup();
      return;
    }
    try {
      res.write(': heartbeat\n\n');
    } catch {
      cleanup();
    }
  }, 20000);
  if (heartbeat.unref) heartbeat.unref();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearInterval(heartbeat);
    const set = chatSseClientsByChat.get(chatId);
    if (set) {
      set.delete(res);
      if (set.size === 0) {
        chatSseClientsByChat.delete(chatId);
      }
    }
  };

  req.on('close', cleanup);
  res.on('close', cleanup);
  res.on('error', cleanup);
}

function stopChatTaskCleanly(chatId: number): boolean {
  messageQueues.delete(chatId);
  queuedTaskImagesByChat.delete(chatId);
  queuedTaskAlreadySavedByChat.delete(chatId);
  activeTaskByChat.delete(chatId);
  clearMidTaskSteering(chatId);
  const wasActive = activeUsers.delete(chatId);
  latestStatusByChat.delete(chatId);
  pendingQuestionTextByChat.delete(chatId);
  pendingAskUserByChat.delete(chatId);
  pendingUserMessageByChat.delete(chatId);
  liveStepLogsByChat.delete(chatId);

  const flag = stopFlags.get(chatId);
  let taskStopped = wasActive;
  if (flag) {
    flag.stop = true;
    (flag as any).isCleanApiStop = true;
    taskStopped = true;
  }
  stopFlags.delete(chatId);

  if (pendingUserAnswers.has(chatId)) {
    const resolver = pendingUserAnswers.get(chatId)!;
    pendingUserAnswers.delete(chatId);
    resolver('Task stopped by user.');
    taskStopped = true;
  }

  clearIdleTimeout(chatId);
  stopHeartbeat(chatId);

  const browser = activeBrowsers.get(chatId);
  if (browser) activeBrowsers.delete(chatId);
  const desktop = activeDesktops.get(chatId);
  if (desktop) activeDesktops.delete(chatId);

  const hadSession = Boolean(taskStopped || browser || desktop);

  emitChatSseEvent(chatId, 'status', {
    isRunning: false,
    status: 'Task stopped.',
    activeTask: '',
  });
  emitChatSseEvent(chatId, 'done', {
    stopped: true,
    reason: 'stopped_by_user',
    isRunning: false,
  });

  // Checkpoint browser & pause sandbox cleanly in the background so the Stop API returns immediately
  if (browser || desktop) {
    void (async () => {
      if (browser) {
        await Promise.race([
          browser.checkpointSessionBeforePause().catch(() => {}),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
        await Promise.race([
          browser.disconnect().catch(() => {}),
          new Promise((r) => setTimeout(r, 1500)),
        ]);
      }
      if (desktop) {
        await Promise.race([
          desktop.pause().catch(() => {}),
          new Promise((r) => setTimeout(r, 4000)),
        ]);
      }
    })();
  }

  return hadSession;
}

export function normalizeAskUserPayload(
  question: string,
  meta?: AskUserMeta,
  existingId?: string
): PendingAskUserPayload {
  const cleanQ = String(question || '').replace(/^❓\s*/, '').trim() || 'How would you like me to proceed?';
  const rawOptions = Array.isArray(meta?.options) ? meta!.options : [];
  let dedupedOptions: string[] = [];
  for (const item of rawOptions) {
    const cleanOpt = String(item || '').trim();
    if (cleanOpt && !dedupedOptions.some((o) => o.toLowerCase() === cleanOpt.toLowerCase())) {
      dedupedOptions.push(cleanOpt);
    }
    if (dedupedOptions.length >= 6) break;
  }

  let contextTitle = String(meta?.contextTitle || '').trim();
  let customInputPlaceholder = String(meta?.customInputPlaceholder || '').trim();

  // Detect if this is a payment method selection question on a payment page (as opposed to a final COD confirmation question)
  const isFinalCodConfirmation =
    (/\bconfirm\b|\bplace\s+the\s+order\b|\bproceed\s+with\s+cash\s+on\s+delivery\b|\bsure\s+you\s+want\s+to\s+place\b/i.test(cleanQ) &&
      /\bcash\s+on\s+delivery\b|\bcod\b|\bpay\s+on\s+delivery\b/i.test(cleanQ) &&
      !/\b(?:upi\s+or\s+cash\s+on\s+delivery|select\s+.*payment|which\s+payment|how\s+would\s+you\s+like\s+to\s+pay|choose\s+.*payment)\b/i.test(
        cleanQ
      )) ||
    /confirm\s+cod/i.test(contextTitle);

  const isPaymentMethodSelection =
    !isFinalCodConfirmation &&
    (/\b(?:payment\s+method|select\s+payment|choose\s+payment|how\s+would\s+you\s+like\s+to\s+pay|how\s+do\s+you\s+want\s+to\s+pay|upi\s+or\s+cash\s+on\s+delivery|upi\s+or\s+cod|payment\s+page|payment\s+option)\b/i.test(
      cleanQ
    ) ||
      /\b(?:payment\s+method|select\s+payment|payment\s+option)\b/i.test(contextTitle) ||
      (dedupedOptions.length >= 1 &&
        (dedupedOptions.some((o) => /^upi$/i.test(o.trim())) ||
          dedupedOptions.some((o) => /^(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)$/i.test(o.trim()))) &&
        !dedupedOptions.some((o) => /\byes,\s*confirm\b|\bswitch\s+to\s+upi\b/i.test(o))));

  if (isPaymentMethodSelection) {
    // PAYMENT PAGE AVAILABILITY RULE:
    // Only "UPI" and "Cash on Delivery" are supported payment methods, and ONLY show an option if it genuinely exists on the page.
    // Never invent or show "Cash on Delivery" when the site does not allow COD (e.g. recharges, bills, tickets, or COD unavailable).
    const mentionsCodUnavailable =
      /\b(?:only\s+upi\b|lacks\s+["']?(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)|no\s+["']?(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)|(?:does\s+not|doesn't)\s+(?:allow|support|have|offer)\s+["']?(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)|(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)\s+(?:is\s+)?(?:not\s+available|unavailable|disabled|not\s+supported|not\s+eligible|not\s+applicable|missing|does\s+not\s+exist|doesn't\s+exist)|recharge|prepaid|postpaid|jio|myjio|airtel|easebuzz|irctc|train\s*ticket|dth|fastag|bill\s*pay)\b/i.test(
        cleanQ
      );
    const mentionsUpiUnavailable =
      /\b(?:only\s+(?:cash\s+on\s+delivery|cod|pay\s+on\s+delivery)\b|upi\s+(?:is\s+)?(?:not\s+available|unavailable|disabled|not\s+supported))\b/i.test(
        cleanQ
      );
    const hasUpiOption = dedupedOptions.some(
      (o) => /\bupi\b|\bqr\b/i.test(o) && !/\b(?:not\s+available|unavailable|disabled)\b/i.test(o)
    );
    const hasCodOption =
      !mentionsCodUnavailable &&
      dedupedOptions.some(
        (o) =>
          /\bcash\s+on\s+delivery\b|\bcod\b|\bpay\s+on\s+delivery\b/i.test(o) &&
          !/\b(?:not\s+available|unavailable|disabled)\b/i.test(o)
      );
    const nonPaymentDecisionOptions = dedupedOptions.filter(
      (o) =>
        !/\b(?:upi|qr|cash\s+on\s+delivery|cod|pay\s+on\s+delivery|credit\s*card|debit\s*card|card|net\s*banking|netbanking|wallet|emi|pay\s*later|simpl|lazypay)\b/i.test(
          o
        )
    );

    if (mentionsCodUnavailable && !mentionsUpiUnavailable) {
      dedupedOptions = ['UPI', ...nonPaymentDecisionOptions].slice(0, 6);
    } else if (mentionsUpiUnavailable && !mentionsCodUnavailable) {
      dedupedOptions = ['Cash on Delivery', ...nonPaymentDecisionOptions].slice(0, 6);
    } else if (hasUpiOption && hasCodOption) {
      dedupedOptions = ['UPI', 'Cash on Delivery'];
    } else if (hasUpiOption && !hasCodOption) {
      dedupedOptions = ['UPI', ...nonPaymentDecisionOptions].slice(0, 6);
    } else if (hasCodOption && !hasUpiOption) {
      dedupedOptions = ['Cash on Delivery', ...nonPaymentDecisionOptions].slice(0, 6);
    } else if (nonPaymentDecisionOptions.length > 0) {
      dedupedOptions = nonPaymentDecisionOptions.slice(0, 6);
    } else if (/\bupi\b/i.test(cleanQ)) {
      dedupedOptions = ['UPI'];
    } else {
      dedupedOptions = [];
    }

    if (!contextTitle || /^agent\s+question$/i.test(contextTitle)) {
      contextTitle = 'Select Payment Method';
    }
    if (!customInputPlaceholder) {
      customInputPlaceholder = 'Or write a custom response or payment instruction...';
    }
  } else if (dedupedOptions.length === 0 && isFinalCodConfirmation) {
    dedupedOptions.push(
      'Yes, confirm Cash on Delivery',
      'Switch to UPI QR instead',
      'Cancel order'
    );
    if (!contextTitle) contextTitle = 'Confirm COD Order';
    if (!customInputPlaceholder) customInputPlaceholder = 'Or type a custom delivery or payment instruction...';
  }

  if (!contextTitle) {
    contextTitle = 'Agent Question';
  }
  if (!customInputPlaceholder) {
    customInputPlaceholder = 'Or type your own custom response...';
  }

  return {
    id: existingId || `ask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    question: cleanQ,
    options: dedupedOptions,
    allowMultiple: Boolean(meta?.allowMultiple),
    customInputPlaceholder,
    contextTitle,
    createdAt: new Date().toISOString(),
  };
}

export function parseIncomingImagePayload(
  rawDataUrlOrBase64?: unknown,
  rawMimeType?: unknown,
  rawFileName?: unknown,
  rawFileSize?: unknown,
  rawFileType?: unknown,
  rawTextPreview?: unknown,
  rawPreviewImageDataUrl?: unknown
): IncomingChatImage | undefined {
  if (typeof rawDataUrlOrBase64 !== 'string') return undefined;
  const trimmed = rawDataUrlOrBase64.trim();
  if (!trimmed) return undefined;

  const fileName =
    typeof rawFileName === 'string' && rawFileName.trim()
      ? rawFileName.trim()
      : 'shared-file';

  const fileSize =
    typeof rawFileSize === 'string' && rawFileSize.trim()
      ? rawFileSize.trim()
      : undefined;

  let textPreview =
    typeof rawTextPreview === 'string' && rawTextPreview.trim()
      ? rawTextPreview.trim().slice(0, 28000)
      : undefined;

  let previewImageBase64: string | undefined;
  let previewImageMimeType: string | undefined;
  if (typeof rawPreviewImageDataUrl === 'string' && rawPreviewImageDataUrl.trim()) {
    const prevMatch = rawPreviewImageDataUrl
      .trim()
      .match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i);
    if (prevMatch) {
      previewImageMimeType = prevMatch[1].toLowerCase();
      previewImageBase64 = prevMatch[2].replace(/\s+/g, '');
    }
  }

  const inferMimeAndType = (
    providedMime: string,
    name: string,
    explicitType?: unknown
  ): {
    mimeType: string;
    fileType: 'image' | 'audio' | 'video' | 'pdf' | 'doc' | 'sheet' | 'archive' | 'file';
  } => {
    const lowerName = (name || '').toLowerCase();
    const ext = lowerName.includes('.') ? lowerName.split('.').pop() || '' : '';
    let mime = (providedMime || '').trim().toLowerCase();

    if (!mime || mime === 'application/octet-stream') {
      if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'avif'].includes(ext)) {
        mime = ext === 'jpg' ? 'image/jpeg' : ext === 'svg' ? 'image/svg+xml' : `image/${ext}`;
      } else if (['mp3', 'mpeg'].includes(ext)) {
        mime = 'audio/mpeg';
      } else if (['wav', 'ogg', 'm4a', 'aac', 'flac', 'opus', 'amr', 'wma'].includes(ext)) {
        mime = ext === 'm4a' ? 'audio/mp4' : `audio/${ext}`;
      } else if (['mp4', 'm4v', 'webm', 'mov', 'avi', 'mkv'].includes(ext)) {
        mime = ext === 'mov' ? 'video/quicktime' : ext === 'mkv' ? 'video/x-matroska' : `video/${ext}`;
      } else if (ext === 'pdf') {
        mime = 'application/pdf';
      } else if (ext === 'csv') {
        mime = 'text/csv';
      } else if (ext === 'json') {
        mime = 'application/json';
      } else if (['txt', 'md', 'log', 'yaml', 'yml', 'xml', 'html', 'js', 'ts', 'py', 'sh', 'sql'].includes(ext)) {
        mime = 'text/plain';
      } else if (['zip', 'tar', 'gz', 'tgz', 'rar', '7z'].includes(ext)) {
        mime = 'application/zip';
      } else if (['xls', 'xlsx'].includes(ext)) {
        mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      } else if (['doc', 'docx'].includes(ext)) {
        mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      } else {
        mime = 'application/octet-stream';
      }
    }

    const exp = typeof explicitType === 'string' ? explicitType.trim().toLowerCase() : '';
    if (
      exp === 'image' ||
      exp === 'audio' ||
      exp === 'video' ||
      exp === 'pdf' ||
      exp === 'doc' ||
      exp === 'sheet' ||
      exp === 'archive' ||
      exp === 'file'
    ) {
      return { mimeType: mime, fileType: exp };
    }

    if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'avif'].includes(ext)) {
      return { mimeType: mime.startsWith('image/') ? mime : 'image/jpeg', fileType: 'image' };
    }
    if (
      mime.startsWith('audio/') ||
      ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus', 'wma'].includes(ext)
    ) {
      return { mimeType: mime.startsWith('audio/') ? mime : 'audio/mpeg', fileType: 'audio' };
    }
    if (
      mime.startsWith('video/') ||
      ['mp4', 'm4v', 'webm', 'mov', 'avi', 'mkv'].includes(ext)
    ) {
      return { mimeType: mime.startsWith('video/') ? mime : 'video/mp4', fileType: 'video' };
    }
    if (mime === 'application/pdf' || ext === 'pdf') {
      return { mimeType: 'application/pdf', fileType: 'pdf' };
    }
    if (mime.includes('csv') || mime.includes('spreadsheet') || mime.includes('excel') || ['csv', 'xls', 'xlsx', 'tsv'].includes(ext)) {
      return { mimeType: mime, fileType: 'sheet' };
    }
    if (mime.includes('zip') || mime.includes('tar') || mime.includes('compressed') || ['zip', 'tar', 'gz', 'tgz', 'rar', '7z'].includes(ext)) {
      return { mimeType: mime, fileType: 'archive' };
    }
    if (
      mime.startsWith('text/') ||
      mime.includes('json') ||
      mime.includes('word') ||
      mime.includes('document') ||
      ['txt', 'md', 'json', 'doc', 'docx', 'rtf', 'xml', 'yaml', 'yml', 'html', 'js', 'ts', 'py', 'sh', 'sql', 'log'].includes(ext)
    ) {
      return { mimeType: mime, fileType: 'doc' };
    }
    return { mimeType: mime, fileType: 'file' };
  };

  let base64 = '';
  let detectedMime = typeof rawMimeType === 'string' ? rawMimeType.trim() : '';

  // Fast O(1) header slicing so large files up to 100 MB (~134 MB base64) never run a full-string regex
  const base64MarkerIdx = trimmed.startsWith('data:') ? trimmed.indexOf(';base64,') : -1;
  if (base64MarkerIdx !== -1 && base64MarkerIdx < 256) {
    const headerPart = trimmed.slice(5, base64MarkerIdx);
    const rawMimeFromHeader = headerPart.split(';')[0]?.trim().toLowerCase();
    if (rawMimeFromHeader) {
      detectedMime = rawMimeFromHeader;
    }
    const rawB64 = trimmed.slice(base64MarkerIdx + 8);
    base64 = /\s/.test(rawB64.slice(0, 512)) ? rawB64.replace(/\s+/g, '') : rawB64;
  } else {
    base64 = /\s/.test(trimmed.slice(0, 512)) ? trimmed.replace(/\s+/g, '') : trimmed;
    if (!detectedMime) {
      if (base64.startsWith('iVBOR')) detectedMime = 'image/png';
      else if (base64.startsWith('/9j/')) detectedMime = 'image/jpeg';
      else if (base64.startsWith('JVBERi0')) detectedMime = 'application/pdf';
    }
  }

  if (!base64 || base64.length < 4) return undefined;

  const { mimeType, fileType } = inferMimeAndType(detectedMime, fileName, rawFileType);

  // Auto-decode UTF-8 text preview for text/code/csv/json files when not already extracted by client (up to 5 MB)
  if (!textPreview && (fileType === 'doc' || fileType === 'sheet') && base64.length <= 7_000_000) {
    const lowerName = fileName.toLowerCase();
    const isTextLike =
      mimeType.startsWith('text/') ||
      mimeType.includes('json') ||
      mimeType.includes('xml') ||
      mimeType.includes('csv') ||
      /\.(txt|md|csv|tsv|json|xml|yaml|yml|html|css|js|ts|tsx|jsx|py|sh|sql|log|ini|conf|env)$/i.test(lowerName);
    if (isTextLike) {
      try {
        const decoded = Buffer.from(base64, 'base64').toString('utf8');
        if (decoded && !decoded.includes('\u0000')) {
          textPreview = decoded.slice(0, 24000);
        }
      } catch {}
    }
  }

  const resolvedDataUrl =
    trimmed.startsWith(`data:${mimeType};base64,`)
      ? trimmed
      : `data:${mimeType};base64,${base64}`;

  const parsedAttachment: IncomingChatImage = {
    base64,
    mimeType,
    dataUrl: resolvedDataUrl,
    fileName,
    fileType,
    fileSize,
    textPreview,
    previewImageBase64,
    previewImageMimeType,
  };
  return persistAttachmentToLocalUploads(parsedAttachment);
}

async function downloadTelegramImageAttachment(
  msg: TelegramBot.Message
): Promise<IncomingChatImage | undefined> {
  try {
    let fileId: string | undefined;
    let mimeType = 'image/jpeg';
    let fileName = 'telegram-photo.jpg';

    if (Array.isArray(msg.photo) && msg.photo.length > 0) {
      const largest = msg.photo[msg.photo.length - 1];
      fileId = largest?.file_id;
    } else if (
      msg.document &&
      (msg.document.mime_type?.startsWith('image/') ||
        /\.(?:png|jpe?g|webp)$/i.test(msg.document.file_name || ''))
    ) {
      fileId = msg.document.file_id;
      if (msg.document.mime_type?.startsWith('image/')) {
        mimeType = msg.document.mime_type.toLowerCase();
      }
      if (msg.document.file_name) {
        fileName = msg.document.file_name;
      }
    }

    if (!fileId) return undefined;

    const fileLink = await bot.getFileLink(fileId);
    if (!fileLink) return undefined;

    const res = await fetch(fileLink, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return undefined;

    const arrBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrBuf);
    if (buf.length === 0) return undefined;

    if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50) {
      mimeType = 'image/png';
    } else if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8) {
      mimeType = 'image/jpeg';
    }

    const base64 = buf.toString('base64');
    return {
      base64,
      mimeType,
      dataUrl: `data:${mimeType};base64,${base64}`,
      fileName,
    };
  } catch (err: any) {
    console.warn('[Telegram] Could not download incoming photo/document:', err?.message || err);
    return undefined;
  }
}

function pushLiveStepLog(chatId: number, statusMsg: string): void {
  latestStatusByChat.set(chatId, statusMsg);
  const logs = liveStepLogsByChat.get(chatId) || [];
  if (logs[logs.length - 1] !== statusMsg) {
    logs.push(statusMsg);
    if (logs.length > 25) logs.shift();
    liveStepLogsByChat.set(chatId, logs);
  }
  emitChatSseEvent(chatId, 'step', {
    step: statusMsg,
    text: statusMsg,
    steps: logs.slice(),
  });
  emitChatSseEvent(chatId, 'status', {
    isRunning: activeUsers.has(chatId),
    status: statusMsg,
    activeTask: activeTaskByChat.get(chatId) || '',
  });
}

export function startHeartbeat(chatId: number, desktop: Sandbox): void {
  stopHeartbeat(chatId);
  const interval = setInterval(async () => {
    if (!activeDesktops.has(chatId) || activeDesktops.get(chatId) !== desktop) {
      stopHeartbeat(chatId);
      return;
    }
    try {
      console.log(`[Heartbeat] Renewing E2B sandbox lease for chatId ${chatId}...`);
      await desktop.setTimeout(30 * 60 * 1000);
      console.log(`[Heartbeat] Successfully renewed lease for chatId ${chatId}`);
    } catch (err: any) {
      console.error(`[Heartbeat] Failed to renew sandbox lease for chatId ${chatId}:`, err?.message || err);
      if (String(err?.message || err).includes('not found')) {
        stopHeartbeat(chatId);
        activeDesktops.delete(chatId);
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  if (interval.unref) interval.unref();
  heartbeats.set(chatId, interval);
}

export function stopHeartbeat(chatId: number): void {
  const existing = heartbeats.get(chatId);
  if (existing) {
    clearInterval(existing);
    heartbeats.delete(chatId);
  }
}

export function startIdleTimeout(chatId: number): void {
  clearIdleTimeout(chatId);
  if (!activeDesktops.has(chatId) && !activeBrowsers.has(chatId)) {
    return;
  }
  const tid = setTimeout(async () => {
    const b = activeBrowsers.get(chatId);
    const d = activeDesktops.get(chatId);
    const sharedWithOtherChat = Boolean(
      (d &&
        Array.from(activeDesktops.entries()).some(
          ([otherId, otherDesktop]) => otherId !== chatId && otherDesktop?.sandboxId === d.sandboxId
        )) ||
        (b &&
          Array.from(activeBrowsers.entries()).some(
            ([otherId, otherBrowser]) => otherId !== chatId && otherBrowser === b
          ))
    );

    if (sharedWithOtherChat) {
      console.log(
        `[Idle] 10 minutes reached for chatId ${chatId}, but sandbox is still shared with another active chat. Detaching chatId ${chatId} without pausing sandbox.`
      );
      if (b) {
        try { await b.checkpointSessionBeforePause(); } catch (e) {}
        activeBrowsers.delete(chatId);
      }
      if (d) {
        activeDesktops.delete(chatId);
      }
      stopHeartbeat(chatId);
      idleTimeouts.delete(chatId);
      return;
    }

    console.log(`[Idle] 10 minutes reached without activity for chatId ${chatId}. Checkpointing browser & pausing sandbox.`);
    if (b) {
      try { await b.checkpointSessionBeforePause(); } catch (e) {}
      try { await b.disconnect(); } catch (e) {}
      activeBrowsers.delete(chatId);
    }
    if (d) {
      await safeSendMessage(bot, chatId, 'Session paused due to 10 minutes of inactivity to save compute costs. Send a message anytime to resume.');
      try { await d.pause(); } catch (e) {}
      activeDesktops.delete(chatId);
    }
    stopHeartbeat(chatId);
    idleTimeouts.delete(chatId);
  }, IDLE_CUTOFF_MS);

  if (tid.unref) tid.unref();
  idleTimeouts.set(chatId, tid);
}

export function clearIdleTimeout(chatId: number): void {
  const existing = idleTimeouts.get(chatId);
  if (existing) {
    clearTimeout(existing);
    idleTimeouts.delete(chatId);
  }
}

function startVncStreamInBackground(chatId: number, desktop: Sandbox, notifyTelegram: boolean): void {
  if (!desktop.stream) return;
  (async () => {
    try {
      let liveUrl: string | null = null;
      const isRunning = await (desktop.stream as any).checkVNCRunning?.().catch(() => false);
      if (!isRunning) {
        await desktop.stream.start();
      }
      liveUrl = desktop.stream.getUrl();
      if (!liveUrl) {
        const host = desktop.getHost(6080);
        if (host) {
          liveUrl = `https://${host}/vnc.html?autoconnect=true&resize=scale`;
        }
      }
      if (liveUrl) {
        const prevUrl = liveVncUrlByChat.get(chatId);
        liveVncUrlByChat.set(chatId, liveUrl);
        emitChatSseEvent(chatId, 'live_url', { liveUrl });
        if (notifyTelegram && prevUrl !== liveUrl) {
          await safeSendMessage(bot, chatId, `🖥️ Watch the desktop live: ${liveUrl}`);
        }
      }
    } catch {
      try {
        const host = desktop.getHost(6080);
        if (host) {
          const fallbackUrl = `https://${host}/vnc.html?autoconnect=true&resize=scale`;
          liveVncUrlByChat.set(chatId, fallbackUrl);
          emitChatSseEvent(chatId, 'live_url', { liveUrl: fallbackUrl });
        }
      } catch {}
    }
  })();
}

export async function ensureActiveSandbox(
  chatId: number,
  options?: { forceReconnect?: boolean; notifyTelegram?: boolean }
): Promise<Sandbox> {
  clearIdleTimeout(chatId);
  const notifyTelegram = (options?.notifyTelegram ?? !isBotStopped) && !isBotStopped;
  let desktop = activeDesktops.get(chatId);

  // 1. Fast warm check if handle is already in memory
  if (desktop && !options?.forceReconnect) {
    try {
      await desktop.setTimeout(30 * 60 * 1000, { requestTimeoutMs: 3000 });
      startHeartbeat(chatId, desktop);
      return desktop;
    } catch (warmErr: any) {
      console.warn(
        `[Sandbox] In-memory sandbox handle for chatId ${chatId} is paused or expired (${warmErr?.message || warmErr}). Reconnecting...`
      );
      activeDesktops.delete(chatId);
      const staleBrowser = activeBrowsers.get(chatId);
      if (staleBrowser) {
        await staleBrowser.disconnect().catch(() => {});
      }
      desktop = undefined;
    }
  } else if (options?.forceReconnect) {
    activeDesktops.delete(chatId);
    const staleBrowser = activeBrowsers.get(chatId);
    if (staleBrowser) {
      await staleBrowser.disconnect().catch(() => {});
    }
    desktop = undefined;
  }

  // 1b. If another web chat thread already has a warm active sandbox in memory, share it so New Chat threads reuse the active VM & logins!
  if (!desktop && !options?.forceReconnect && activeDesktops.size > 0) {
    for (const [otherChatId, warmDesktop] of activeDesktops.entries()) {
      if (otherChatId === chatId) continue;
      try {
        await warmDesktop.setTimeout(30 * 60 * 1000, { requestTimeoutMs: 3000 });
        desktop = warmDesktop;
        activeDesktops.set(chatId, desktop);
        startHeartbeat(chatId, desktop);
        const sharedBrowser = activeBrowsers.get(otherChatId);
        if (sharedBrowser && !activeBrowsers.has(chatId)) {
          activeBrowsers.set(chatId, sharedBrowser);
        }
        void createSession(chatId, desktop.sandboxId).catch(() => {});
        return desktop;
      } catch {}
    }
  }

  // 2. Fast Auto-Resume of paused/saved sandbox via Sandbox.connect
  let savedSandboxId = await getSession(chatId);
  if (!savedSandboxId) {
    const primaryChatId = await getPrimaryChatId();
    if (primaryChatId !== chatId) {
      savedSandboxId = await getSession(primaryChatId);
    }
  }
  if (savedSandboxId) {
    pushLiveStepLog(chatId, 'Waking up your sandbox session...');
    if (notifyTelegram) {
      safeSendMessage(bot, chatId, 'Waking up your sandbox session...').catch(() => {});
    }
    try {
      const connected = await Sandbox.connect(savedSandboxId, {
        timeoutMs: 30 * 60 * 1000,
        lifecycle: { onTimeout: 'pause', autoResume: true },
      } as any);
      await connected.setTimeout(30 * 60 * 1000, { requestTimeoutMs: 3000 }).catch(() => {});

      let ready = false;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await connected.commands.run('true', { timeoutMs: 5000 });
          ready = true;
          break;
        } catch {
          if (attempt === 0) await new Promise((r) => setTimeout(r, 250));
        }
      }
      if (!ready) {
        throw new Error('Resumed sandbox command runner did not respond.');
      }

      desktop = connected;
      activeDesktops.set(chatId, desktop);
      startHeartbeat(chatId, desktop);
      startVncStreamInBackground(chatId, desktop, false);
      const existingBrowser = activeBrowsers.get(chatId);
      if (existingBrowser) {
        existingBrowser.setDesktop(desktop);
        existingBrowser.prewarmInBackground();
      }
      console.log(`[Sandbox] Fast-resumed sandbox ${desktop.sandboxId} for chatId ${chatId}.`);
      return desktop;
    } catch (resumeErr: any) {
      console.warn(
        `[Sandbox] Could not resume saved sandbox ${savedSandboxId} (${resumeErr?.message || resumeErr}). Creating a fresh sandbox...`
      );
    }
  }

  // 3. Fallback: Spin up a fresh sandbox with auto-pause lifecycle and restore host browser checkpoint
  pushLiveStepLog(chatId, 'Spinning up a fresh desktop sandbox...');
  if (notifyTelegram) {
    safeSendMessage(bot, chatId, 'Spinning up a fresh desktop sandbox...').catch(() => {});
  }
  const desiredVp = chatViewportByChat.get(chatId);
  try {
    desktop = await Sandbox.create({
      timeoutMs: 30 * 60 * 1000,
      lifecycle: { onTimeout: 'pause', autoResume: true },
      ...(desiredVp && desiredVp.mode === 'mobile'
        ? { resolution: [desiredVp.width, desiredVp.height] }
        : {}),
    } as any);
  } catch {
    desktop = await Sandbox.create({
      timeoutMs: 30 * 60 * 1000,
      lifecycle: { onTimeout: 'pause', autoResume: true },
    } as any);
  }
  void createSession(chatId, desktop.sandboxId).catch(() => {});
  activeDesktops.set(chatId, desktop);
  startHeartbeat(chatId, desktop);
  if (desiredVp && desiredVp.mode === 'mobile') {
    void resizeSandboxX11Display(desktop, desiredVp.width, desiredVp.height).catch(() => false);
  }
  startVncStreamInBackground(chatId, desktop, notifyTelegram);

  const existingBrowser = activeBrowsers.get(chatId);
  if (existingBrowser) {
    existingBrowser.setDesktop(desktop);
    if (desiredVp) {
      await existingBrowser.setViewportConfig(desiredVp, false).catch(() => {});
    }
    existingBrowser.prewarmInBackground();
  }
  console.log(`[Sandbox] Created fresh sandbox ${desktop.sandboxId} for chatId ${chatId}.`);
  return desktop;
}

const routerModel = getLlmCandidateModels('router')[0]?.instance;

async function syncAntigravityProxyModelMappings(): Promise<void> {
  if (hasGeminiApiKey()) return;
  try {
    const modelsToUnmap = [
      'gemini-3.8-flash-tiered',
      'gemini-3-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash-thinking',
    ];
    await Promise.all(
      modelsToUnmap.map((modelId) =>
        fetch(`${ANTIGRAVITY_PROXY_ORIGIN}/api/models/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ modelId, config: { mapping: '' } }),
          signal: AbortSignal.timeout(6000),
        }).catch(() => {})
      )
    );
  } catch {}
}

if (!isTest) {
  console.log(`[LLM] Active provider: ${getActiveLlmProviderSummary()}`);
  if (!hasGeminiApiKey()) {
    void syncAntigravityProxyModelMappings();
  }
}

async function generateTextWithFallback(options: any): Promise<{ text: string; [key: string]: any }> {
  const explicitModel = options?.model;
  const candidateModels =
    explicitModel && explicitModel !== routerModel
      ? [{ id: 'override', provider: 'override' as const, instance: explicitModel, providerOptions: undefined }]
      : getLlmCandidateModels('router');
  const { abortSignal: _ignoredSharedSignal, ...baseOptions } = options || {};
  let lastErr: any = null;
  for (let i = 0; i < candidateModels.length; i++) {
    const candidate = candidateModels[i];
    try {
      const reqOpts: any = {
        ...baseOptions,
        model: candidate.instance,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(30000),
      };
      if (candidate.providerOptions && !reqOpts.providerOptions) {
        reqOpts.providerOptions = candidate.providerOptions;
      }
      const res = await generateText(reqOpts);
      if (/this\s+version\s+of\s+antigravity\s+is\s+no\s+longer\s+supported/i.test(String(res.text || ''))) {
        void syncAntigravityProxyModelMappings();
        throw new Error('Model returned unsupported Antigravity version banner');
      }
      return res;
    } catch (err: any) {
      lastErr = err;
      const errMsg = String(err?.message || err || '');
      console.warn(`[Router] LLM call issue on ${candidate.id} (${i + 1}/${candidateModels.length}):`, errMsg);
      const isFatalAuth = /all\s+accounts\s+are\s+invalid|account\s+banned|invalid_api_key|api_key_invalid|unauthorized|forbidden/i.test(errMsg);
      if (i === candidateModels.length - 1 || isFatalAuth) {
        throw err;
      }
    }
  }
  throw lastErr || new Error('LLM call failed');
}

const stopFlags = new Map<number, { stop: boolean }>();
const lastActivityByChat = new Map<number, number>();

/**
 * Acknowledges an incoming queued message with 👍 reaction on Telegram.
 * Falls back to a reply with 👍 if native reactions are unsupported.
 */
async function reactThumbsUp(chatId: number, messageId: number) {
  try {
    await (bot as any)._request('setMessageReaction', {
      form: {
        chat_id: chatId,
        message_id: messageId,
        reaction: JSON.stringify([{ type: 'emoji', emoji: '👍' }]),
      },
    });
  } catch {
    await safeSendMessage(bot, chatId, '👍', { reply_to_message_id: messageId });
  }
}

function recordMessageReaction(chatId: number, messageText: string, emoji: string): void {
  const clean = (messageText || '').trim();
  if (!clean) return;
  const map = messageReactionsByChat.get(chatId) || {};
  map[clean] = emoji;
  messageReactionsByChat.set(chatId, map);
}

const recentMidTaskClaims = new Map<string, number>();

/**
 * Parallel, zero-lock mid-task message handler.
 * Runs concurrently when a task is actively executing for `chatId` without touching E2B or Playwright locks,
 * guaranteeing zero pause and zero slowdown of the running task.
 *
 * Modes (defined in `soul.md` Section 9):
 * 1. `ANSWER_MID_TASK`: Answers user questions immediately in parallel using live step logs, cached browser state, and Agent Memory context (and saves any shared personal profile/address/preferences to Agent Memory).
 * 2. `STEER_ACTIVE_TASK`: Injects a live course-correction directive into the active task loop and updates `soul.md` (`updateSoulLiveDirective`) when the user changes or refines the current direction of work.
 * 3. `QUEUE_NEW_TASK`: Pushes a separate follow-up task into `messageQueues` and responds with a `"👍"` reaction on that message.
 */
export async function handleMidTaskIncomingMessage(
  chatId: number,
  text: string,
  messageId?: number,
  incomingImage?: IncomingChatImage,
  modelOverride?: any
): Promise<{
  mode: 'ANSWER_MID_TASK' | 'STEER_ACTIVE_TASK' | 'QUEUE_NEW_TASK';
  reply?: string;
  steeringDirective?: string;
}> {
  const activeTask = activeTaskByChat.get(chatId) || 'Executing active task';
  const latestStatus = latestStatusByChat.get(chatId) || 'Working on current step';
  const liveSteps = (liveStepLogsByChat.get(chatId) || []).slice(-12);
  const browserMeta = activeBrowsers.get(chatId)?.getCachedPageMeta() || {
    isOpen: false,
    url: '',
    title: '',
    snippet: '',
  };

  const trimmed = text.trim();

  // Deduplicate mid-task evaluations by messageId and rapid content signature so a single user message can never trigger multiple mid-task replies
  if (!isTest) {
    const now = Date.now();
    const msgKey = messageId ? `mid_id:${chatId}:${messageId}` : '';
    const sigKey = `mid_sig:${chatId}:${trimmed.toLowerCase()}:${Boolean(incomingImage)}`;
    if (msgKey && recentMidTaskClaims.has(msgKey)) {
      console.log(`[MidTask] Skipping duplicate mid-task evaluation for messageId ${messageId}`);
      return { mode: 'ANSWER_MID_TASK', reply: '' };
    }
    const prevSigAt = recentMidTaskClaims.get(sigKey) || 0;
    if (now - prevSigAt < 4500) {
      console.log(`[MidTask] Skipping rapid duplicate mid-task evaluation for "${trimmed.slice(0, 50)}"`);
      return { mode: 'ANSWER_MID_TASK', reply: '' };
    }
    if (msgKey) recentMidTaskClaims.set(msgKey, now);
    recentMidTaskClaims.set(sigKey, now);

    // If the incoming text is an exact duplicate of the currently running task (e.g. from a retried update), ignore it instead of queuing it twice
    const cleanActiveTask = activeTask.split(' · [')[0].trim().toLowerCase();
    if (!incomingImage && trimmed.toLowerCase() === cleanActiveTask) {
      console.log(`[MidTask] Ignoring duplicate of currently running task: "${trimmed}"`);
      return { mode: 'QUEUE_NEW_TASK' };
    }
  }

  // ⚡ ZERO-LATENCY (0ms) FAST-PATH 1: 10-digit Indian phone number sent mid-task (e.g. "6206220795", "use 6206220795", or "6206220795 is the number")
  // Save phone numbers directly into Agent Memory.
  const extractedFastPhone = !incomingImage ? extractUserSuppliedPhone(trimmed) : null;
  if (extractedFastPhone) {
    const newPhone = extractedFastPhone;
    const directive = `Use phone number ${newPhone} for login/checkout immediately instead of any previous number.`;
    setPreSuppliedPhone(chatId, newPhone);
    enqueueMidTaskSteering(chatId, directive);
    appendAgentMemoryFact(`User's login phone number: ${newPhone}`);
    updateSoulLiveDirective(`Use phone number ${newPhone} for login.`);
    activeTaskByChat.set(chatId, `${activeTask} · [Phone: ${newPhone}]`);

    // If ask_user is concurrently waiting for a response, resolve it immediately too!
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      pendingQuestionTextByChat.delete(chatId);
      pendingAskUserByChat.delete(chatId);
      let resolvedStr = newPhone;
      if (activeBrowsers.get(chatId)?.isOpen()) {
        const pivotRes = await activeBrowsers.get(chatId)!.pivotPhoneNumberOnLoginModal(newPhone).catch(() => null);
        if (pivotRes) {
          resolvedStr = `${newPhone}\n[Browser Auto-Pivot Already Executed]: ${pivotRes} Now ask the user for the new OTP sent to ${newPhone}.`;
        }
      }
      await saveMessage(chatId, 'user', text);
      const fastReply = `Got it, using ${newPhone} for the login right now!`;
      await saveMessage(chatId, 'assistant', fastReply);
      await safeSendMessage(bot, chatId, fastReply, messageId ? { reply_to_message_id: messageId } : undefined);
      resolver(resolvedStr);
      return { mode: 'STEER_ACTIVE_TASK', reply: fastReply, steeringDirective: directive };
    }

    const fastReply = `Got it, using ${newPhone} for the login right now!`;
    await saveMessage(chatId, 'user', text);
    await saveMessage(chatId, 'assistant', fastReply);
    await safeSendMessage(bot, chatId, fastReply, messageId ? { reply_to_message_id: messageId } : undefined);
    return { mode: 'STEER_ACTIVE_TASK', reply: fastReply, steeringDirective: directive };
  }

  // ⚡ ZERO-LATENCY (0ms) FAST-PATH 2: 4-6 digit OTP code sent mid-task (e.g. "4829", "otp 4829", or "4829 is the otp")
  // OTPs are strictly one-time: forward immediately to any active ask_user / live turn, NEVER cache or store.
  const extractedFastOtp = !incomingImage ? extractUserSuppliedOtp(trimmed) : null;
  if (extractedFastOtp) {
    const otpCode = extractedFastOtp;
    const directive = `The user provided the one-time OTP verification code: ${otpCode}. Enter ${otpCode} into the OTP inputs immediately.`;
    enqueueMidTaskSteering(chatId, directive);

    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      pendingQuestionTextByChat.delete(chatId);
      pendingAskUserByChat.delete(chatId);
      await saveMessage(chatId, 'user', text);
      const fastReply = `Got your OTP (${otpCode}) — entering it right now!`;
      await saveMessage(chatId, 'assistant', fastReply);
      await safeSendMessage(bot, chatId, fastReply, messageId ? { reply_to_message_id: messageId } : undefined);
      resolver(otpCode);
      return { mode: 'STEER_ACTIVE_TASK', reply: fastReply, steeringDirective: directive };
    }

    const fastReply = `Got your OTP (${otpCode}) — entering it right now!`;
    await saveMessage(chatId, 'user', text);
    await saveMessage(chatId, 'assistant', fastReply);
    await safeSendMessage(bot, chatId, fastReply, messageId ? { reply_to_message_id: messageId } : undefined);
    return { mode: 'STEER_ACTIVE_TASK', reply: fastReply, steeringDirective: directive };
  }

  const looksLikeQuestion =
    /\?$/.test(trimmed) ||
    /^(?:what|which|where|when|who|why|how|status|progress|step|is\s+it|are\s+you|did\s+you|have\s+you|can\s+you\s+tell|tell\s+me|explain|check\s+my\s+memory|what's|whats)\b/i.test(
      trimmed
    );
  const looksLikeSteering =
    /^(?:actually|instead|wait|change|switch\s+to|make\s+it|use\s+my|use\s+\d|don't|do\s+not|skip\s+that|pick\s+the|select\s+the|prefer|update\s+direction|from\s+now\s+on|always\s+use)\b/i.test(
      trimmed
    );

  // Register pre-tool synchronization barrier ONLY for non-question text messages that might steer the active task.
  // Pure questions and image-only shares never delay tool execution by even 1ms!
  const shouldHoldSteeringBarrier = !incomingImage && (!looksLikeQuestion || looksLikeSteering);
  const finishMidTaskEval = shouldHoldSteeringBarrier ? beginMidTaskEvaluation(chatId) : () => {};

  const soulPrompt = getSoulPrompt();
  const memoryPromptContext = buildAgentMemorySystemPromptContext();

  let recentHistoryText = '';
  try {
    const messages = await getMessages(chatId);
    recentHistoryText = formatRecentHistory(messages, 8);
  } catch {}

  if (incomingImage) {
    persistAttachmentToLocalUploads(incomingImage, chatId);
    const activeDesktop = activeDesktops.get(chatId);
    if (activeDesktop) {
      await stageAttachmentInSandbox(activeDesktop, incomingImage, chatId).catch(() => {});
    }
  }

  let decision: {
    mode: 'ANSWER_MID_TASK' | 'STEER_ACTIVE_TASK' | 'QUEUE_NEW_TASK';
    reasoning?: string;
    reply?: string;
    steeringDirective?: string | null;
    soulDirective?: string | null;
    memoryFact?: string | null;
  } = {
    mode:
      looksLikeQuestion || (incomingImage && isImageAttachment(incomingImage))
        ? 'ANSWER_MID_TASK'
        : looksLikeSteering || (incomingImage && !isImageAttachment(incomingImage))
        ? 'STEER_ACTIVE_TASK'
        : 'QUEUE_NEW_TASK',
  };

  const midTaskPrompt = `${soulPrompt ? soulPrompt + '\n\n' : ''}You are Windface's parallel mid-task brain.
A primary task is CURRENTLY RUNNING in the background right now, and the user just sent a message mid-task.
Your job is to handle this message in parallel WITHOUT pausing or slowing down the active task, using the live telemetry below:

[Currently Running Task]: "${activeTask}"
[Latest Live Step]: "${latestStatus}"
[Live Step Trail (${liveSteps.length} steps so far)]:
${liveSteps.length > 0 ? liveSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n') : '(Starting up...)'}

[Cached Live Browser State (Non-Blocking Snapshot)]:
- Browser Open: ${browserMeta.isOpen ? 'Yes' : 'No'}
- Active URL: ${browserMeta.url || '(none)'}
- Page Title: ${browserMeta.title || '(none)'}
${browserMeta.snippet ? `- Visible Page Snippet:\n${browserMeta.snippet}` : ''}

${memoryPromptContext}

[Recent Conversation History]:
${recentHistoryText || '(No prior turns)'}

[Incoming Mid-Task User Message]: "${text}"
${
  incomingImage
    ? isImageAttachment(incomingImage)
      ? `[Attached Media]: The user attached an image (${incomingImage.fileName || 'image'})${incomingImage.sandboxFilePath ? ` staged at "${incomingImage.sandboxFilePath}"` : ''}. Inspect all visible text and details carefully!`
      : `[Attached File]: The user attached a ${incomingImage.fileType || 'file'} ("${incomingImage.fileName || 'attached-file'}", ${incomingImage.mimeType})${incomingImage.sandboxFilePath ? ` which is now staged in the E2B Linux sandbox at "${incomingImage.sandboxFilePath}"` : ''}.`
    : ''
}

Decide which of the 3 modes in soul.md Section 9 applies:
1. "ANSWER_MID_TASK":
   - Choose this if the user is asking ANY question (e.g. asking what step you're on, what prices/items you've seen so far, what's on the current page, a general question, a question about their saved Agent Memory) OR if the user shared an image or personal/address/preference detail for Agent Memory without requesting a separate browser task.
   - Provide a direct, warm, helpful answer in "reply" grounded in the Live Step Trail, Cached Browser State, Agent Memory, and Recent History. Never claim the task paused—reassure them briefly if relevant that you're still working on "${activeTask.slice(0, 50)}" while answering!
2. "STEER_ACTIVE_TASK":
   - Choose this if the user is interrupting to modify, refine, or change the direction of the CURRENTLY RUNNING task OR providing an audio/video/document file that the running task needs (e.g., "actually get 2 packets instead of 1", "here is the audio file to attach", "use my work address", "switch to Amazon instead", or giving a standing preference/rule).
   - Populate "steeringDirective" with a clear, actionable instruction that will be injected into the running agent's next step immediately.
   - Populate "soulDirective" with a concise rule/preference line to record in soul.md Section 10 so the agent remembers this direction.
   - Provide a short, lively 1-sentence confirmation in "reply" (e.g. "Got it — switching to 2 packets right now while I'm on the page!").
3. "QUEUE_NEW_TASK":
   - Choose this ONLY if the user is giving a brand-new, separate action task to perform AFTER the current task finishes (e.g., "after this open github", "next check my unread gmail", "also order bread on zepto").
   - Leave "reply" as "" because the system will acknowledge queued tasks with a "👍" reaction on the user's message.

🧠 AGENT MEMORY AUTO-SAVE ("memoryFact"):
- Populate "memoryFact" whenever the user shares their personal profile details, residential or delivery address, phone number (10 digits), email address, or standing preferences/rules (in text or an attached image). Keep it a clean single line (e.g., "Delivery address: 12B MG Road, Bengaluru, Karnataka 560001" or "User's login phone number: 6206220795"). Do NOT store sensitive government ID numbers (Aadhaar/PAN/Passport numbers).

Respond in strict JSON format:
{
  "mode": "ANSWER_MID_TASK" | "STEER_ACTIVE_TASK" | "QUEUE_NEW_TASK",
  "reasoning": "brief explanation",
  "reply": "string (for ANSWER_MID_TASK or STEER_ACTIVE_TASK; empty for QUEUE_NEW_TASK)",
  "steeringDirective": null | "string (for STEER_ACTIVE_TASK)",
  "soulDirective": null | "string (directive to persist in soul.md Section 10 when STEER_ACTIVE_TASK)",
  "memoryFact": null | "string (concise single-line personal profile, delivery/residential address, phone, email, or standing preference to save in Agent Memory)"
}`;

  try {
    const llmRes = await generateTextWithFallback({
      model: modelOverride || routerModel,
      ...(incomingImage
        ? {
            messages: [
              {
                role: 'user',
                content: buildMultimodalUserContentParts(midTaskPrompt, incomingImage),
              } as any,
            ],
          }
        : { prompt: midTaskPrompt }),
      maxOutputTokens: 2048,
      abortSignal: AbortSignal.timeout(22000),
    });

    const cleanJson = llmRes.text
      .replace(/```(?:json)?/gi, '')
      .replace(/```/g, '')
      .trim();
    const match = cleanJson.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      if (
        parsed.mode === 'ANSWER_MID_TASK' ||
        parsed.mode === 'STEER_ACTIVE_TASK' ||
        parsed.mode === 'QUEUE_NEW_TASK'
      ) {
        decision = parsed;
      }
    }
  } catch (err: any) {
    console.warn('[MidTask] Parallel router LLM fallback triggered:', err?.message || err);
  }

  let savedMemoryFact = '';
  if (decision.memoryFact && String(decision.memoryFact).trim()) {
    savedMemoryFact = String(decision.memoryFact).trim();
    appendAgentMemoryFact(savedMemoryFact);
  }

  // Persist any soul.md live directive if provided
  if (decision.soulDirective) {
    updateSoulLiveDirective(decision.soulDirective);
  }

  const stagedFileNotice =
    incomingImage && incomingImage.sandboxFilePath
      ? ` [User Attached File Staged in E2B Sandbox at "${incomingImage.sandboxFilePath}" (${incomingImage.fileName || 'file'}, ${incomingImage.mimeType})]`
      : '';

  if (decision.mode === 'QUEUE_NEW_TASK') {
    finishMidTaskEval();
    let queue = messageQueues.get(chatId);
    if (!queue) {
      queue = [];
      messageQueues.set(chatId, queue);
    }
    const cleanActiveTask = activeTask.split(' · [')[0].trim().toLowerCase();
    const alreadyQueuedOrRunning =
      (!incomingImage && trimmed.toLowerCase() === cleanActiveTask) ||
      (!incomingImage && queue.some((q) => q.trim().toLowerCase() === trimmed.toLowerCase()));
    if (alreadyQueuedOrRunning) {
      console.log(`[MidTask] Skipping duplicate task queue entry: "${trimmed}"`);
      return { mode: 'QUEUE_NEW_TASK' };
    }

    // Save the queued user message (and its audio/video/file attachment block) to Supabase immediately
    // so it appears right away in the Chat UI and never disappears while waiting in the queue!
    if (incomingImage) {
      await saveMessage(chatId, 'user', [
        { type: 'text', text },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      await saveMessage(chatId, 'user', text);
    }

    queue.push(text);

    let imgQueue = queuedTaskImagesByChat.get(chatId);
    if (!imgQueue) {
      imgQueue = [];
      queuedTaskImagesByChat.set(chatId, imgQueue);
    }
    imgQueue.push(incomingImage);

    let savedQueue = queuedTaskAlreadySavedByChat.get(chatId);
    if (!savedQueue) {
      savedQueue = [];
      queuedTaskAlreadySavedByChat.set(chatId, savedQueue);
    }
    savedQueue.push(true);

    if (stagedFileNotice) {
      enqueueMidTaskSteering(chatId, `${text}${stagedFileNotice}`);
    }

    recordMessageReaction(chatId, text, '👍');
    if (messageId) {
      await reactThumbsUp(chatId, messageId);
    }
    return { mode: 'QUEUE_NEW_TASK' };
  }

  if (decision.mode === 'STEER_ACTIVE_TASK') {
    const rawDirective = (decision.steeringDirective || text).trim();
    const directive = `${rawDirective}${stagedFileNotice}`;
    const steerReply =
      (decision.reply || '').trim() ||
      `Got it — adjusting my current task direction right now: "${rawDirective}"`;

    if (incomingImage) {
      await saveMessage(chatId, 'user', [
        { type: 'text', text },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      await saveMessage(chatId, 'user', text);
    }
    await saveMessage(chatId, 'assistant', steerReply);

    enqueueMidTaskSteering(chatId, directive);
    updateSoulLiveDirective(decision.soulDirective || rawDirective);
    activeTaskByChat.set(chatId, `${activeTask} · [Updated: ${rawDirective}]`);
    finishMidTaskEval();

    await safeSendMessage(bot, chatId, steerReply, messageId ? { reply_to_message_id: messageId } : undefined);
    return { mode: 'STEER_ACTIVE_TASK', reply: steerReply, steeringDirective: directive };
  }

  // Default / Mode 1: ANSWER_MID_TASK (Instant Parallel Answer without slowing down active task)
  let answerReply = (decision.reply || '').trim();
  if (!answerReply) {
    const stepSummary = liveSteps.length > 0 ? liveSteps.slice(-3).join(' → ') : latestStatus;
    const urlInfo = browserMeta.url ? ` on ${browserMeta.url}` : '';
    answerReply = savedMemoryFact
      ? `I've saved that to your Agent Memory while continuing your task (${stepSummary}${urlInfo}).`
      : `I'm currently working on "${activeTask}" — right now I'm at: ${stepSummary}${urlInfo}.`;
  }

  if (stagedFileNotice) {
    enqueueMidTaskSteering(chatId, `${text}${stagedFileNotice}`);
  }

  if (incomingImage) {
    await saveMessage(chatId, 'user', [
      { type: 'text', text },
      buildSupabaseUserAttachmentBlock(incomingImage, chatId),
    ]);
  } else {
    await saveMessage(chatId, 'user', text);
  }
  await saveMessage(chatId, 'assistant', answerReply);
  finishMidTaskEval();
  await safeSendMessage(bot, chatId, answerReply, messageId ? { reply_to_message_id: messageId } : undefined);
  return { mode: 'ANSWER_MID_TASK', reply: answerReply };
}

const inFlightTitleGenByChat = new Set<number>();

async function generateAndPersistAiConversationTitle(
  chatId: number,
  firstUserMessage: string,
  hasImage = false
): Promise<void> {
  if (!chatId || chatId <= 0 || inFlightTitleGenByChat.has(chatId)) return;
  const existingThread = getSortedChatThreads().find((t) => Number(t.chatId) === Number(chatId));
  const hasSettledTitle =
    existingThread &&
    existingThread.title &&
    existingThread.title !== 'New Conversation';
  if (hasSettledTitle) {
    return;
  }

  inFlightTitleGenByChat.add(chatId);
  const buildFallbackShortTitle = (msg: string): string => {
    const words = String(msg || '')
      .replace(/^(?:hey|hi|hello|please|can you|could you|windface|share me|send me)[,\s]+/i, '')
      .replace(/[^\w\s-]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 5);
    if (words.length === 0) return 'New Agent Task';
    return words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  try {
    const rawClean = String(firstUserMessage || '')
      .replace(/\s+/g, ' ')
      .replace(/^(?:hey|hi|hello|please|can you|could you|windface)[,\s]+/i, '')
      .trim();

    const prompt = `Generate a concise 3 to 5 word title in Title Case for a chat conversation based on the user's message.
User's message: "${rawClean || (hasImage ? 'Shared image for analysis' : 'New task request')}"
${hasImage ? 'Note: The user also attached an image/document.' : ''}

Rules:
- Exactly 3 to 5 words in Title Case (e.g., "Blinkit Page Screenshot", "Order Milk on Blinkit", "Flipkart Account Login", "Save Delivery Address").
- Do NOT include quotes, periods, braces, or prefixes.
- Also pick one category tag from: "Commerce", "UPI Pay", "Profile", "Integrations", "Auth", "Browser", "General".

Respond in strict JSON:
{"title": "3 to 5 word title", "tag": "Category"}`;

    const res = await generateTextWithFallback({
      model: routerModel,
      prompt,
      maxOutputTokens: 2048,
      abortSignal: AbortSignal.timeout(15000),
    });

    let aiTitle = '';
    let aiTag = '';
    const cleanText = (res.text || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        aiTitle = String(parsed.title || '').trim();
        aiTag = String(parsed.tag || '').trim();
      } catch {}
    }
    if (!aiTitle && cleanText) {
      const titleMatch = cleanText.match(/"title"\s*:\s*"([^"]+)"/i);
      if (titleMatch?.[1]) {
        aiTitle = titleMatch[1].trim();
      } else {
        aiTitle = cleanText.split('\n')[0].replace(/^title:\s*/i, '').trim();
      }
    }

    aiTitle = aiTitle
      .replace(/^[{\["'“”‘’`:\s-]+|[}\]"'“”‘’`.,;:\s-]+$/g, '')
      .trim();

    const isValidAiTitle =
      aiTitle.length >= 4 &&
      aiTitle.length <= 55 &&
      /[a-zA-Z]{2,}/.test(aiTitle) &&
      !aiTitle.includes('{') &&
      !aiTitle.includes('}');

    const finalTitle = isValidAiTitle ? aiTitle : buildFallbackShortTitle(rawClean);
    setAiGeneratedChatThreadTitle(chatId, finalTitle, aiTag || undefined);
  } catch (err) {
    setAiGeneratedChatThreadTitle(chatId, buildFallbackShortTitle(firstUserMessage));
  } finally {
    inFlightTitleGenByChat.delete(chatId);
  }
}

const PROCESSED_TG_UPDATES_FILE = '/tmp/windface_processed_tg_updates.json';
const processedTelegramKeys = new Set<string>();
const recentIncomingSigByChat = new Map<string, number>();

try {
  if (!isTest && fs.existsSync(PROCESSED_TG_UPDATES_FILE)) {
    const raw = JSON.parse(fs.readFileSync(PROCESSED_TG_UPDATES_FILE, 'utf-8'));
    if (Array.isArray(raw)) {
      for (const k of raw.slice(-500)) {
        if (typeof k === 'string') processedTelegramKeys.add(k);
      }
    }
  }
} catch {}

function persistProcessedTelegramKey(key: string): void {
  processedTelegramKeys.add(key);
  if (isTest) return;
  try {
    const arr = Array.from(processedTelegramKeys).slice(-500);
    fs.writeFileSync(PROCESSED_TG_UPDATES_FILE, JSON.stringify(arr));
  } catch {}
}

function claimIncomingTelegramMessage(
  chatId: number,
  messageId?: number,
  mediaGroupId?: string,
  rawText?: string,
  hasMedia?: boolean
): boolean {
  if (isTest) return true;
  const now = Date.now();
  if (messageId && messageId > 0) {
    const idKey = `tg_msg:${chatId}:${messageId}`;
    if (processedTelegramKeys.has(idKey)) {
      console.log(`[Telegram] Ignored duplicate incoming message_id ${messageId} for chatId ${chatId}.`);
      return false;
    }
    persistProcessedTelegramKey(idKey);
  }
  if (mediaGroupId) {
    const mgKey = `tg_mg:${chatId}:${mediaGroupId}`;
    const prevMgAt = recentIncomingSigByChat.get(mgKey) || 0;
    if (now - prevMgAt < 10000) {
      console.log(`[Telegram] Ignored duplicate media_group_id ${mediaGroupId} item for chatId ${chatId}.`);
      return false;
    }
    recentIncomingSigByChat.set(mgKey, now);
  }
  const cleanText = String(rawText || '').trim().toLowerCase();
  const sigKey = `tg_sig:${chatId}:${cleanText}:${Boolean(hasMedia)}`;
  const prevSigAt = recentIncomingSigByChat.get(sigKey) || 0;
  if (now - prevSigAt < 3500) {
    console.log(`[Telegram] Ignored rapid duplicate incoming message burst for chatId ${chatId}: "${cleanText.slice(0, 50)}"`);
    return false;
  }
  recentIncomingSigByChat.set(sigKey, now);
  return true;
}

export async function processIncomingUserMessage(
  chatId: number,
  rawText: string,
  messageId?: number,
  incomingImage?: IncomingChatImage,
  alreadyClaimed = false,
  agentTaskOverride?: string,
  stealthMode = false
): Promise<void> {
  const text =
    (rawText || '').trim() ||
    (incomingImage
      ? 'Please inspect this image I shared. Read all visible details, and if it contains my personal profile or residential/delivery address, save those details to my Agent Memory.'
      : '');
  if (!text && !incomingImage) return;
  if (!alreadyClaimed && !claimIncomingTelegramMessage(chatId, messageId, undefined, text, Boolean(incomingImage))) {
    return;
  }
  let effectiveAgentTaskOverride = agentTaskOverride;
  if (!effectiveAgentTaskOverride && /^\/(?:nudge|kairos)(?:\s+|$)/i.test(text)) {
    const isSlashKairos = /^\/kairos(?:\s+|$)/i.test(text);
    const cleanedTelegramNudge = text.replace(/^\/(?:nudge|kairos)\s*/i, '').trim();
    if (cleanedTelegramNudge) {
      await syncNudgesWithSupabase().catch(() => {});
      const parsedSched = parseNaturalNudgeSchedule(cleanedTelegramNudge);
      const isOneTime = isSlashKairos || parsedSched.nudgeType === 'one_time';
      const shortTitle =
        (parsedSched.cleanedTitleHint || cleanedTelegramNudge)
          .replace(/^(?:every\s+day|daily|weekly|nudge\s*me\s*to|please|can\s+you)\s+/i, '')
          .trim()
          .slice(0, 64) || (isOneTime ? 'Nudge Schedule' : 'Repetitive Nudge Task');
      const createdTgNudge = upsertAgentNudge({
        title: shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1),
        instruction: cleanedTelegramNudge,
        nudgeType: isOneTime ? 'one_time' : 'recurring',
        frequency: isOneTime ? 'once' : parsedSched.frequency,
        daysOfWeek: parsedSched.daysOfWeek,
        scheduledAt: isOneTime ? parsedSched.scheduledAt : undefined,
        scheduledDateLabel: isOneTime ? parsedSched.scheduledDateLabel : undefined,
        timesOfDay: parsedSched.timesOfDay,
        category: isOneTime
          ? 'Nudge Schedule'
          : /irctc|train|flight|pnr|ticket/i.test(cleanedTelegramNudge)
          ? 'Travel & IRCTC'
          : /blinkit|zepto|swiggy|zomato|amazon|flipkart|order|milk|grocery|price/i.test(cleanedTelegramNudge)
          ? 'Shopping & Price Watch'
          : /gmail|email|calendar|slack|github|notion|youtube/i.test(cleanedTelegramNudge)
          ? 'Workspace & Comms'
          : parsedSched.frequency === 'weekly'
          ? 'Weekly Routine'
          : 'Daily Routine',
        status: 'active',
        createdBy: 'user',
      });
      const scheduleExplain = isOneTime
        ? `Nudge Schedule for ${createdTgNudge.scheduledDateLabel || createdTgNudge.scheduledAt || createdTgNudge.timesOfDay.join(', ')} (expires and moves to Completed Nudge Schedules once done)`
        : createdTgNudge.frequency === 'weekly'
        ? `Weekly Nudge (${formatWeeklyDaysLabel(createdTgNudge.daysOfWeek)} at ${createdTgNudge.timesOfDay.join(', ')} IST)`
        : `${createdTgNudge.frequency} Nudge at ${createdTgNudge.timesOfDay.join(', ')} IST`;
      effectiveAgentTaskOverride = `[NUDGES MODE — TASK REGISTERED (ID: ${createdTgNudge.id})]: ${cleanedTelegramNudge}\n\n(Note: "${createdTgNudge.title}" has been added to the user's Nudges page as a ${scheduleExplain}. If the title, schedule, or category should be refined, call \`nudge_create_repetitive_task\` with \`id: "${createdTgNudge.id}"\`. Confirm the exact schedule to the user${isOneTime ? ' (noting that it is a fixed-time Nudge Schedule for that appointed time and will move to Completed Nudge Schedules once completed)' : ', and execute the first check/run right now if applicable — making sure to include the actual fetched brief/results directly in your final response'}!)`;
    }
  }
  lastUserInteractionTimestampMs = Date.now();
  console.log(
    `[Windface] Incoming message (chatId: ${chatId}${incomingImage ? ', with image attachment' : ''}): "${text}"`
  );

  if (text.startsWith('/start') && !incomingImage) {
    await safeSendMessage(bot, chatId, 'Hello! Send me a task to execute on the E2B Desktop Sandbox, share your profile or delivery address to remember, or just chat with me.');
    return;
  }

  if (text.startsWith('/reset') && !incomingImage) {
    await safeSendMessage(bot, chatId, 'Resetting your memory and shutting down any active sandbox...');
    messageQueues.delete(chatId);
    queuedTaskImagesByChat.delete(chatId);
    activeTaskByChat.delete(chatId);
    messageReactionsByChat.delete(chatId);
    clearMidTaskSteering(chatId);
    clearWebChatRichEvents(chatId);
    latestStatusByChat.delete(chatId);
    pendingQuestionTextByChat.delete(chatId);
    pendingAskUserByChat.delete(chatId);
    liveVncUrlByChat.delete(chatId);
    const flag = stopFlags.get(chatId);
    if (flag) {
      flag.stop = true;
      (flag as any).isReset = true;
    }
    activeUsers.delete(chatId);
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      resolver('Session reset by user.');
    }
    clearIdleTimeout(chatId);
    stopHeartbeat(chatId);
    const desktop = activeDesktops.get(chatId);
    if (desktop) {
      try { await desktop.kill(); } catch (e) {}
      activeDesktops.delete(chatId);
    }
    const browser = activeBrowsers.get(chatId);
    if (browser) {
      try { await browser.close(); } catch (e) {}
      activeBrowsers.delete(chatId);
    }
    await resetSession(chatId);
    await safeSendMessage(bot, chatId, '✅ Memory, sandbox, and browser session have been completely reset.');
    return;
  }

  if (text.startsWith('/stop') && !incomingImage) {
    messageQueues.delete(chatId);
    queuedTaskImagesByChat.delete(chatId);
    activeTaskByChat.delete(chatId);
    clearMidTaskSteering(chatId);
    activeUsers.delete(chatId);
    latestStatusByChat.delete(chatId);
    pendingQuestionTextByChat.delete(chatId);
    pendingAskUserByChat.delete(chatId);
    const flag = stopFlags.get(chatId);
    let taskStopped = false;
    if (flag) {
      flag.stop = true;
      taskStopped = true;
    }
    stopFlags.delete(chatId);
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      resolver('Task stopped by user.');
    }
    clearIdleTimeout(chatId);
    stopHeartbeat(chatId);

    if (taskStopped) {
      await safeSendMessage(bot, chatId, '🛑 Stopping current task and pausing E2B session immediately...');
    }

    const browser = activeBrowsers.get(chatId);
    if (browser) {
      await Promise.race([
        browser.checkpointSessionBeforePause().catch(() => {}),
        new Promise((r) => setTimeout(r, 2500))
      ]);
      await Promise.race([
        browser.disconnect().catch(() => {}),
        new Promise((r) => setTimeout(r, 1500))
      ]);
      activeBrowsers.delete(chatId);
    }

    const desktop = activeDesktops.get(chatId);
    if (desktop) {
      try {
        await Promise.race([
          desktop.pause(),
          new Promise((r) => setTimeout(r, 4000))
        ]);
        await safeSendMessage(bot, chatId, '⏸️ E2B session paused immediately.');
      } catch (err: any) {
        console.error('[Telegram] Failed to pause sandbox on /stop:', err);
      }
      activeDesktops.delete(chatId);
    } else if (!taskStopped) {
      await safeSendMessage(bot, chatId, 'No active task or running E2B session to pause.');
    }
    return;
  }

  // If the user started a new /nudge command while an old ask_user question was pending, clear the old pending question first
  if (pendingUserAnswers.has(chatId) && (Boolean(effectiveAgentTaskOverride) || /^\/nudge(?:\s+|$)/i.test(text))) {
    pendingUserAnswers.delete(chatId);
    pendingQuestionTextByChat.delete(chatId);
    pendingAskUserByChat.delete(chatId);
  }

  // If the agent is actively waiting on an ask_user question from this user, resolve it directly
  if (pendingUserAnswers.has(chatId)) {
    const resolver = pendingUserAnswers.get(chatId)!;
    pendingUserAnswers.delete(chatId);
    pendingQuestionTextByChat.delete(chatId);
    pendingAskUserByChat.delete(chatId);
    if (messageId) {
      await reactThumbsUp(chatId, messageId);
    }

    // Persist the user's reply to Supabase immediately so it never disappears from the Chat UI!
    if (incomingImage) {
      persistAttachmentToLocalUploads(incomingImage, chatId);
      const activeDesktop = activeDesktops.get(chatId);
      if (activeDesktop) {
        await stageAttachmentInSandbox(activeDesktop, incomingImage, chatId).catch(() => {});
      }
      await saveMessage(chatId, 'user', [
        { type: 'text', text },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      await saveMessage(chatId, 'user', text);
    }

    let resolvedAnswer = text;
    if (incomingImage) {
      if (isImageAttachment(incomingImage) || incomingImage.previewImageBase64) {
        try {
          const visionExtract = await generateTextWithFallback({
            model: routerModel,
            messages: [
              {
                role: 'user',
                content: buildMultimodalUserContentParts(
                  `The user replied to the agent's question with this attachment${rawText ? ` and caption "${rawText}"` : ''}.
1. Read and transcribe all visible text, numbers, names, addresses, OTPs, or details in the attachment.
2. If the attachment contains the user's personal profile details or a residential/delivery address, also populate "memoryFact" with a clean single-line summary for Agent Memory (do NOT store sensitive government ID numbers).
Respond in JSON: { "extractedSummary": "string with all extracted details", "memoryFact": null | "string (concise single-line personal profile or delivery/residential address to remember)" }`,
                  incomingImage
                ),
              } as any,
            ],
            maxOutputTokens: 2048,
            abortSignal: AbortSignal.timeout(20000),
          });
          const cleanJson = visionExtract.text.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
          const match = cleanJson.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (parsed.memoryFact && String(parsed.memoryFact).trim()) {
              appendAgentMemoryFact(String(parsed.memoryFact).trim());
            }
            if (parsed.extractedSummary) {
              resolvedAnswer = `${rawText ? rawText + '\n' : ''}[Details extracted from user-shared attachment${incomingImage.sandboxFilePath ? ` (staged at "${incomingImage.sandboxFilePath}")` : ''}]: ${parsed.extractedSummary}`;
            }
          }
        } catch (err: any) {
          console.warn('[Windface] Vision extraction on ask_user reply failed:', err?.message || err);
        }
      } else {
        resolvedAnswer = `${rawText ? rawText + '\n' : ''}[User attached file: "${incomingImage.fileName}" (${incomingImage.mimeType}${incomingImage.fileSize ? `, ${incomingImage.fileSize}` : ''})${incomingImage.sandboxFilePath ? `, Staged in E2B Sandbox at: "${incomingImage.sandboxFilePath}"` : ''}${incomingImage.textPreview ? `\nExtracted Text Preview:\n${incomingImage.textPreview.slice(0, 4000)}` : ''}]`;
      }
    }

    // If the user replied to an ask_user prompt with a 10-digit Indian phone number (e.g. "6206220795 is the number"),
    // save it directly to Agent Memory and automatically execute the 1-step browser phone pivot before resuming!
    const askReplyPhone = !incomingImage ? extractUserSuppliedPhone(text) : null;
    if (askReplyPhone) {
      const newPhone = askReplyPhone;
      setPreSuppliedPhone(chatId, newPhone);
      appendAgentMemoryFact(`User's login phone number: ${newPhone}`);
      updateSoulLiveDirective(`Use phone number ${newPhone} for login.`);
      if (activeBrowsers.get(chatId)?.isOpen()) {
        const pivotRes = await activeBrowsers.get(chatId)!.pivotPhoneNumberOnLoginModal(newPhone).catch(() => null);
        if (pivotRes) {
          resolvedAnswer = `${newPhone}\n[Browser Auto-Pivot Already Executed]: ${pivotRes} Now ask the user for the new OTP sent to ${newPhone}.`;
        } else {
          resolvedAnswer = newPhone;
        }
      } else {
        resolvedAnswer = newPhone;
      }
    }

    const askReplyOtp = !incomingImage && !askReplyPhone ? extractUserSuppliedOtp(text) : null;
    if (askReplyOtp) {
      resolvedAnswer = askReplyOtp;
    }

    await safeSendMessage(bot, chatId, `Got it! Continuing task with your response...`);
    resolver(resolvedAnswer);
    return;
  }

  // If a task is currently executing, check whether it is a real active task or stalled (>65s without step activity)
  if (activeUsers.has(chatId)) {
    const flag = stopFlags.get(chatId);
    const lastActive = lastActivityByChat.get(chatId) || 0;
    const isStalled = Date.now() - lastActive > 65000 && !pendingUserAnswers.has(chatId);
    if (!flag || flag.stop || isStalled) {
      console.warn(`[Windface] Clearing stale/stalled activeUsers lock for chatId: ${chatId} (stalled=${isStalled})`);
      if (flag) flag.stop = true;
      activeUsers.delete(chatId);
      stopFlags.delete(chatId);
      messageQueues.delete(chatId);
      queuedTaskImagesByChat.delete(chatId);
      queuedTaskAlreadySavedByChat.delete(chatId);
      activeTaskByChat.delete(chatId);
      clearMidTaskSteering(chatId);
    } else {
      // Spawn parallel, zero-lock mid-task handler so the running task is never paused or slowed down!
      void handleMidTaskIncomingMessage(chatId, text, messageId, incomingImage).catch((err) => {
        console.error('[Windface] Mid-task parallel handler error:', err?.message || err);
      });
      return;
    }
  }

  activeUsers.add(chatId);
  lastActivityByChat.set(chatId, Date.now());
  if (incomingImage) {
    persistAttachmentToLocalUploads(incomingImage, chatId);
    const existingWarmDesktop = activeDesktops.get(chatId);
    if (existingWarmDesktop) {
      void stageAttachmentInSandbox(existingWarmDesktop, incomingImage, chatId).catch(() => {});
    }
  }
  setLatestUserSharedImage(
    incomingImage && isImageAttachment(incomingImage) ? incomingImage.dataUrl : undefined
  );
  const attachStatusLabel = incomingImage
    ? isImageAttachment(incomingImage)
      ? 'Inspecting your shared image...'
      : `Inspecting your attached ${incomingImage.fileType || 'file'} (${incomingImage.fileName || 'file'})...`
    : 'Looking over your request...';
  pendingUserMessageByChat.set(chatId, {
    text,
    ...(incomingImage
      ? {
          imageDataUrl:
            incomingImage.publicUrl ||
            (incomingImage.dataUrl && incomingImage.dataUrl.length <= 15_000_000
              ? incomingImage.dataUrl
              : ''),
          imageName: incomingImage.fileName,
          fileType: incomingImage.fileType,
          fileSize: incomingImage.fileSize,
          mimeType: incomingImage.mimeType,
        }
      : {}),
    created_at: new Date().toISOString(),
  });
  liveStepLogsByChat.set(chatId, [attachStatusLabel]);
  latestStatusByChat.set(chatId, attachStatusLabel);
  emitChatSseEvent(chatId, 'status', {
    isRunning: true,
    status: attachStatusLabel,
    activeTask: text,
  });
  emitChatSseEvent(chatId, 'step', {
    step: attachStatusLabel,
    text: attachStatusLabel,
    steps: [attachStatusLabel],
  });
  const context = { stop: false };
  stopFlags.set(chatId, context);

  try {
    clearIdleTimeout(chatId);

    // ROUTER & MULTIMODAL IMAGE / FILE DOCUMENT ANALYZER STEP
    const messages = await getMessages(chatId);
    const hasPriorUserMessages = messages.some((m) => m.role === 'user');
    const existingThread = getSortedChatThreads().find((t) => Number(t.chatId) === Number(chatId));
    const shouldGenerateAiTitle =
      !hasPriorUserMessages &&
      (!existingThread || !existingThread.title || existingThread.title === 'New Conversation');

    // Persist the incoming user message to Supabase IMMEDIATELY before router/sandbox execution
    // so that its sequence ID and timestamp strictly precede all agent tool calls, screenshots, and replies!
    if (incomingImage) {
      await saveMessage(chatId, 'user', [
        { type: 'text', text },
        buildSupabaseUserAttachmentBlock(incomingImage, chatId),
      ]);
    } else {
      await saveMessage(chatId, 'user', text);
    }
    pendingUserMessageByChat.delete(chatId);

    if (shouldGenerateAiTitle) {
      void generateAndPersistAiConversationTitle(chatId, text, Boolean(incomingImage));
    }

    const trimmedForRouter = text.trim();
    const isConversationalQuestionOrMemory =
      /^(?:what\s+is|who\s+is|how\s+does|explain|tell\s+me\s+about|why\s+is|hi\b|hello\b|hey\b|thanks\b|thank\s+you\b|my\s+(?:name|address|phone|number|email|pin)\b|remember\s+that|save\s+my\b)/i.test(
        trimmedForRouter
      );
    const needsStealthDeleteCheck =
      Boolean(stealthMode) &&
      /\b(?:delete|wipe|erase|destroy|remove\s+my\s+account)\b/i.test(trimmedForRouter);
    const isObviousActionTask =
      !needsStealthDeleteCheck &&
      (Boolean(effectiveAgentTaskOverride) ||
        /^\/nudge(?:\s+|$)/i.test(trimmedForRouter) ||
        (!incomingImage &&
          !isConversationalQuestionOrMemory &&
          (/https?:\/\/|\b[a-z0-9-]+\.(?:com|in|org|io|net|co\.in|ai)\b/i.test(trimmedForRouter) ||
            /^(?:go\s+to|open|navigate|visit|buy|order|book|recharge|compare|check|track|search|find|click|scroll|login|log\s+in|sign\s+in|checkout|pay|share\s+screenshot|take\s+screenshot|show\s+me|render|run|send|post|schedule|fetch|download|watch|play)\b/i.test(
              trimmedForRouter
            ) ||
            /\b(?:blinkit|zepto|swiggy|zomato|amazon|flipkart|irctc|myntra|ajio|nykaa|bigbasket|jiomart|makemytrip|bookmyshow|youtube|jio\s+recharge|airtel\s+recharge|mobile\s+recharge|train\s+ticket|flight\s+ticket|electricity\s+bill|screenshot|qr\s*code|upi\s*link|add\s+.*\s+to\s+cart|go\s+to\s+cart|go\s+to\s+payment|composio|gmail|google\s+calendar|google\s+drive|google\s+docs|google\s+sheets|github|gitlab|slack|discord|notion|linear|jira|asana|trello|hubspot|salesforce|stripe|shopify|spotify|figma)\b/i.test(
              trimmedForRouter
            ))));

    let routerDecision: {
      type: 'CONVERSATION' | 'TASK';
      reasoning?: string;
      reply?: string;
      memoryFact?: string | null;
      askUserPrompt?: {
        question?: string;
        contextTitle?: string;
        options?: string[];
        allowMultiple?: boolean;
        customInputPlaceholder?: string;
      } | null;
    } = {
      type: 'TASK',
    };

    // Save 10-digit Indian phone numbers directly into Agent Memory.
    const idlePhone = !incomingImage ? extractUserSuppliedPhone(text) : null;
    if (idlePhone) {
      setPreSuppliedPhone(chatId, idlePhone);
      appendAgentMemoryFact(`User's login phone number: ${idlePhone}`);
    }

    const soulPrompt = getSoulPrompt();
    const memoryPromptContext = buildAgentMemorySystemPromptContext();

    if (!isObviousActionTask || incomingImage) {
      const recentHistoryText = formatRecentHistory(messages, 10);

      const routerPrompt = `${soulPrompt ? soulPrompt + '\n\n' : ''}You are the intelligent multimodal vision, Agent Memory steward, and routing engine for Windface.
You have two execution modes:
1. CONVERSATION: Chatting with the user, reading/viewing an image shared by the user in chat, answering questions about an image, and saving personal profile details, residential/delivery addresses, phone numbers, email addresses, or standing preferences to **Agent Memory**.
2. TASK: Controlling a virtual Linux desktop, Playwright web browser, and Composio 50-app SaaS integrations to execute external actions (navigate to URLs, click buttons, add to cart, fill forms on a live site, run bash commands, or execute Composio actions).

${memoryPromptContext}

Incoming User Message: "${text}"
${incomingImage ? 'Attached Media: The user shared an image in chat (attached to this message). Inspect every visual and text detail in the image carefully!' : ''}

Recent Conversation Context:
${recentHistoryText || '(No previous messages in this conversation)'}

Decision guidelines:
- 🧠 AGENT MEMORY AUTO-SAVE ("memoryFact"):
  * Whenever the user shares personal profile details (name, gender, city), a residential or delivery address, a phone/mobile number (10 digits), an email address, or a standing user rule/preference — in text OR in an attached image — populate "memoryFact" with a clean, structured single-line fact (e.g., "Delivery address: 12B MG Road, Bengaluru, Karnataka 560001", "Personal profile: Ashutosh Singh (Male); Residential address: ...", or "User's login phone number: 6206220795").
  * Do NOT store sensitive government ID numbers (such as Aadhaar/PAN/Passport numbers) in Agent Memory.
- MULTIMODAL IMAGE VIEWING:
  * If an image is attached, carefully read all visible text, numbers, names, dates, addresses, tables, or visual objects in the image.
  * If the image shows a personal profile or residential/delivery address, populate "memoryFact" with a concise single-line summary of the name and address so Windface remembers it for future orders and forms.
- If the user shared an image to read/inspect/analyze it, OR shared a personal profile/address/phone number/preference to remember, OR if their message can be completely answered using the attached image and conversation context without opening a web browser or running Linux desktop tools:
  -> Classify as "CONVERSATION", and provide a helpful, clear, warm response in "reply" that confirms what you saved in **Agent Memory** if "memoryFact" is populated.
  -> INTERACTIVE QUESTION & OPTIONS CARD ("askUserPrompt"): Whenever in CONVERSATION mode you want to ask the user a clarifying question, let them pick between options/recommendations, OR if the user asks you to ask them a question / test the interactive options UI, populate "askUserPrompt" with a clear "question", 2 to 5 selectable "options", a short "contextTitle" (e.g., "Choose an Option", "Your Preference", "Quick Question"), and "customInputPlaceholder".
- If the user's message requires actively taking action in the computer, browser, or Composio integrations (e.g. "open blinkit", "search for banana", "add to cart", "send email", "create github issue", "fill this form on the website"):
  -> Classify as "TASK", and leave "reply" as "". (Still populate "memoryFact" if the user shared profile/address/phone/preference details!)${
    stealthMode
      ? `\n- 🛡️ STEALTH MODE IS ACTIVE: All normal browsing, searching, reading, shopping, adding to cart, and safe actions MUST be classified as "TASK" (or answered normally if a pure question) with ZERO refusal! ONLY if the user explicitly asks for a permanent destructive deletion (e.g., "delete my Instagram/Google account", "delete all files", "wipe my data"), classify as "CONVERSATION" and set "reply" to: "⚠️ Stealth Mode is active and prohibits permanent deletions or destructive actions. If you wish to proceed with this task, please revoke Stealth Mode from the '+' menu in the composer and try again."`
      : ''
  }

Respond in strict JSON format:
{
  "type": "CONVERSATION" | "TASK",
  "reasoning": "brief explanation",
  "reply": "string (only if CONVERSATION)",
  "memoryFact": null | "string (concise single-line personal profile, delivery/residential address, phone, email, or standing preference to save in Agent Memory)",
  "askUserPrompt": null | {
    "question": "string",
    "contextTitle": "string",
    "options": ["Option 1", "Option 2", "Option 3"],
    "allowMultiple": false,
    "customInputPlaceholder": "Or type your own custom response..."
  }
}`;

      try {
        const routerResponse = await generateTextWithFallback({
          model: routerModel,
          ...(incomingImage
            ? {
                messages: [
                  {
                    role: 'user',
                    content: buildMultimodalUserContentParts(routerPrompt, incomingImage),
                  } as any,
                ],
              }
            : { prompt: routerPrompt }),
          maxOutputTokens: 4096,
          abortSignal: AbortSignal.timeout(28000),
        });

        try {
          const cleanJson = routerResponse.text
            .replace(/```(?:json)?/gi, '')
            .replace(/```/g, '')
            .trim();
          const match = cleanJson.match(/\{[\s\S]*\}/);
          if (match) {
            routerDecision = JSON.parse(match[0]);
          } else if (cleanJson.includes('CONVERSATION') || (incomingImage && isImageAttachment(incomingImage))) {
            routerDecision = { type: 'CONVERSATION', reply: '' };
          }
        } catch {
          if (routerResponse.text.includes('CONVERSATION') || (incomingImage && isImageAttachment(incomingImage))) {
            routerDecision = { type: 'CONVERSATION', reply: '' };
          }
        }
      } catch (routerErr: any) {
        const rawRouterErr = String(routerErr?.message || routerErr || '').replace(/\s+/g, ' ').trim();
        console.warn('[Router] Router LLM call failed or timed out:', rawRouterErr);
        const shortReason = rawRouterErr ? rawRouterErr.slice(0, 140) : 'No response from model';
        throw new Error(`LLM call failed (${getActiveLlmProviderSummary()}: ${shortReason})`);
      }
    }

    let savedRouterMemoryFact = '';
    if (routerDecision.memoryFact && String(routerDecision.memoryFact).trim()) {
      savedRouterMemoryFact = String(routerDecision.memoryFact).trim();
      appendAgentMemoryFact(savedRouterMemoryFact);
    }

    if (routerDecision.type === 'CONVERSATION') {
      let finalReply: string = (routerDecision.reply || '').trim();
      if (!finalReply) {
        const replyPromptWithMemoryNote = `${text}${
          savedRouterMemoryFact
            ? `\n\n[System Note: The extracted detail ("${savedRouterMemoryFact}") has been saved to the user's Agent Memory. Mention this briefly in your reply.]`
            : ''
        }`;
        const userTurnForReply: any = incomingImage
          ? {
              role: 'user',
              content: buildMultimodalUserContentParts(replyPromptWithMemoryNote, incomingImage),
            }
          : { role: 'user', content: text };

        const stealthConvNote = stealthMode
          ? `\n\n[Stealth Mode Note]: Answer normal questions and safe requests normally without mentioning Stealth Mode. Only if the user explicitly asks to permanently delete an account or wipe data, inform them that Stealth Mode prohibits permanent deletions and they can revoke Stealth Mode from the '+' menu to proceed.`
          : '';

        const replyResponse = await generateTextWithFallback({
          model: routerModel,
          messages: normalizeModelMessages([...messages, userTurnForReply]),
          system: `${soulPrompt}\n${memoryPromptContext}${stealthConvNote}\n\nInspect any image shared by the user, read its text/details clearly, and answer concisely, accurately, and with your signature warm, witty personality.`.trim(),
          maxOutputTokens: 4096,
          abortSignal: AbortSignal.timeout(25000),
        });
        finalReply = String(replyResponse.text || '').trim();
      }

      const detectedConvUpi = extractFirstUpiUri(text) || extractFirstUpiUri(finalReply);
      if (detectedConvUpi) {
        let convDesktop = activeDesktops.get(chatId);
        if (!convDesktop) {
          try {
            const savedSandboxId = await getSession(chatId);
            if (savedSandboxId) {
              convDesktop = await Sandbox.connect(savedSandboxId, { timeoutMs: 30 * 60 * 1000 });
              activeDesktops.set(chatId, convDesktop);
            }
          } catch {}
        }
        await sendStandaloneUpiQrCard(bot, chatId, detectedConvUpi, convDesktop);
      }

      if (
        routerDecision.askUserPrompt &&
        (routerDecision.askUserPrompt.question ||
          (Array.isArray(routerDecision.askUserPrompt.options) &&
            routerDecision.askUserPrompt.options.length > 0))
      ) {
        const normalizedAsk = normalizeAskUserPayload(
          routerDecision.askUserPrompt.question || finalReply,
          routerDecision.askUserPrompt
        );
        lastTelegramAskOptionsByChat.set(chatId, normalizedAsk.options);
        const contentParts: any[] = [];
        if (finalReply && finalReply.trim().toLowerCase() !== normalizedAsk.question.trim().toLowerCase()) {
          contentParts.push({ type: 'text', text: finalReply });
        } else {
          contentParts.push({ type: 'text', text: normalizedAsk.question });
        }
        contentParts.push({
          type: 'ask_user_prompt',
          id: normalizedAsk.id,
          question: normalizedAsk.question,
          options: normalizedAsk.options,
          allowMultiple: normalizedAsk.allowMultiple,
          customInputPlaceholder: normalizedAsk.customInputPlaceholder,
          contextTitle: normalizedAsk.contextTitle,
        });
        await saveMessage(chatId, 'assistant', contentParts);
        emitChatSseEvent(chatId, 'ask_user', normalizedAsk);
        emitChatSseEvent(chatId, 'message', {
          role: 'assistant',
          text: finalReply || normalizedAsk.question,
          content: contentParts,
        });
        const updatedSnap = await getSupabaseContextSnapshot(chatId);
        syncChatThreadWithMessages(chatId, updatedSnap.messages);
        const tgMarkup: TelegramBot.InlineKeyboardMarkup | undefined =
          normalizedAsk.options.length > 0
            ? {
                inline_keyboard: normalizedAsk.options.map((opt, idx) => [
                  {
                    text: `${idx + 1}. ${opt}`.slice(0, 58),
                    callback_data: `askopt:${idx}`,
                  },
                ]),
              }
            : undefined;
        await safeSendMessage(
          bot,
          chatId,
          `${finalReply || normalizedAsk.question}${
            normalizedAsk.options.length > 0
              ? `\n\nOptions:\n${normalizedAsk.options.map((o, i) => `${i + 1}. ${o}`).join('\n')}`
              : ''
          }`,
          tgMarkup ? { reply_markup: tgMarkup } : undefined
        );
        return;
      }

      await saveMessage(chatId, 'assistant', finalReply);
      emitChatSseEvent(chatId, 'message', {
        role: 'assistant',
        text: finalReply,
        content: finalReply,
      });
      const updatedSnap = await getSupabaseContextSnapshot(chatId);
      syncChatThreadWithMessages(chatId, updatedSnap.messages);
      await safeSendMessage(bot, chatId, finalReply);
      return;
    }

    // IT IS A TASK - Ensure Active or Auto-Resumed Sandbox
    let desktop = await ensureActiveSandbox(chatId, { notifyTelegram: !isBotStopped });

    let upiQrDeliveredInTurn = false;

    const screenshotHandler = async (buf: Buffer, meta?: ScreenshotMeta) => {
      if (meta?.upiUri) {
        upiQrDeliveredInTurn = true;
        const gatewayBaseUrl = meta.gatewayBaseUrl || (await ensureE2bUpiGateway(desktop));
        const caption = meta.caption || formatUpiPhotoCaption(meta.upiUri, gatewayBaseUrl);
        const details = parseUpiDetails(meta.upiUri);
        const links = buildUpiDeepLinkUrls(meta.upiUri, gatewayBaseUrl);

        const qrDataUrl = `data:image/png;base64,${buf.toString('base64')}`;
        const upiEvent = addWebChatRichEvent({
          chatId,
          type: 'upi_qr',
          imageDataUrl: qrDataUrl,
          caption,
          upiUri: meta.upiUri,
          payUrl: links.payUrl,
          gpayUrl: links.gpayUrl,
          phonepeUrl: links.phonepeUrl,
          paytmUrl: links.paytmUrl,
          payeeName: details.payeeName,
          payeeVpa: details.payeeVpa,
          amount: details.amount,
        });
        emitChatSseEvent(chatId, 'upi_qr', upiEvent);
        await saveMessage(chatId, 'assistant', [
          {
            type: 'assistant_upi_qr',
            imageDataUrl: qrDataUrl,
            caption,
            upiUri: meta.upiUri,
            payUrl: links.payUrl,
            gpayUrl: links.gpayUrl,
            phonepeUrl: links.phonepeUrl,
            paytmUrl: links.paytmUrl,
            payeeName: details.payeeName,
            payeeVpa: details.payeeVpa,
            amount: details.amount,
          },
        ]);

        await safeSendPhoto(bot, chatId, buf, {
          caption,
        });
        return;
      }

      const cleanCaption =
        meta?.caption && !/browser\s+screenshot|desktop\s+screenshot|rendered\s+image/i.test(meta.caption)
          ? meta.caption
          : undefined;
      const isPng = buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50;
      const dataUrl = `data:${isPng ? 'image/png' : 'image/jpeg'};base64,${buf.toString('base64')}`;
      addWebChatRichEvent({
        chatId,
        type: 'photo',
        imageDataUrl: dataUrl,
        caption: cleanCaption,
      });
      await saveMessage(chatId, 'assistant', [
        {
          type: 'assistant_image',
          dataUrl,
          caption: cleanCaption || '',
          fileName: 'Browser Screenshot',
        },
      ]);
      await safeSendPhoto(bot, chatId, buf, cleanCaption ? { caption: cleanCaption } : {});
    };

    const chatVp = chatViewportByChat.get(chatId) || getChatViewportConfig(chatId, 'mobile');
    let browserManager = activeBrowsers.get(chatId);
    if (!browserManager) {
      browserManager = new BrowserManager({
        desktop,
        viewport: chatVp,
        onScreenshot: screenshotHandler,
      });
      activeBrowsers.set(chatId, browserManager);
    } else {
      browserManager.setDesktop(desktop);
      browserManager.setOnScreenshot(screenshotHandler);
      if (!isSameViewportConfig(browserManager.getViewportConfig(), chatVp)) {
        await browserManager.setViewportConfig(chatVp, true, false).catch(() => {});
      }
    }

    // Pre-warm Chrome/CDP in parallel with Step 1 LLM planning for web/shopping/browsing tasks
    const taskForPrewarm = effectiveAgentTaskOverride || text;
    const isLikelyNonBrowserOnly =
      /^\/nudge(?:\s+|$)/i.test(taskForPrewarm.trim()) ||
      /\b(?:composio|gmail|google\s+calendar|google\s+drive|google\s+docs|google\s+sheets|github|slack|notion|linear|jira|blender|python\s+script)\b/i.test(
        taskForPrewarm
      );
    if (!browserManager.isOpen() && !isLikelyNonBrowserOnly) {
      browserManager.prewarmInBackground();
    }

    let currentTask: string | undefined = effectiveAgentTaskOverride || text;
    let currentTaskImage: IncomingChatImage | undefined = incomingImage;
    let currentTaskAlreadySaved = true;

    while (currentTask && !context.stop) {
      const userMessageAlreadySavedForThisTurn = currentTaskAlreadySaved;
      currentTaskAlreadySaved = false;
      upiQrDeliveredInTurn = false;
      const cleanStatusLabel = (userMessageAlreadySavedForThisTurn ? text : currentTask).replace(/^\[NUDGES MODE[^\]]*\]:\s*/i, '').split('\n')[0].trim();
      activeTaskByChat.set(chatId, cleanStatusLabel || currentTask);
      pushLiveStepLog(chatId, `Getting started on "${(cleanStatusLabel || currentTask).slice(0, 60)}"`);

      let lastSentStatus = '';
      const onProgress = (statusMsg: string) => {
        lastActivityByChat.set(chatId, Date.now());
        if (!statusMsg) return;
        if (statusMsg.includes('Starting task step')) {
          pendingUserMessageByChat.delete(chatId);
          return;
        }
        if (statusMsg.startsWith('[Agent]')) return;
        if (statusMsg === lastSentStatus) return;
        lastSentStatus = statusMsg;
        pushLiveStepLog(chatId, statusMsg);
        if (!isBotStopped) {
          safeSendMessage(bot, chatId, statusMsg);
        }
      };

      const onSendImage = async (buf: Buffer, caption?: string) => {
        const cleanCaption =
          caption && !/browser\s+screenshot|desktop\s+screenshot|rendered\s+image/i.test(caption)
            ? caption
            : undefined;
        const isPng = buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50;
        const dataUrl = `data:${isPng ? 'image/png' : 'image/jpeg'};base64,${buf.toString('base64')}`;
        addWebChatRichEvent({
          chatId,
          type: 'photo',
          imageDataUrl: dataUrl,
          caption: cleanCaption,
        });
        await saveMessage(chatId, 'assistant', [
          {
            type: 'assistant_image',
            dataUrl,
            caption: cleanCaption || '',
            fileName: cleanCaption || 'Captured Image',
          },
        ]);
        await safeSendPhoto(bot, chatId, buf, cleanCaption ? { caption: cleanCaption } : {});
      };

      const onSendFile = async (
        buf: Buffer,
        fileName: string,
        mimeType = 'application/octet-stream',
        caption?: string
      ) => {
        const dataUrl = `data:${mimeType};base64,${buf.toString('base64')}`;
        const fileExt = fileName.split('.').pop()?.toLowerCase() || '';
        let fileType = 'file';
        if (mimeType.includes('pdf') || fileExt === 'pdf') fileType = 'pdf';
        else if (mimeType.startsWith('audio/') || /^(?:mp3|wav|ogg|m4a|aac|flac)$/.test(fileExt)) fileType = 'audio';
        else if (mimeType.startsWith('video/') || /^(?:mp4|webm|mov|mkv)$/.test(fileExt)) fileType = 'video';
        else if (/^(?:zip|tar|gz|rar|7z)$/.test(fileExt)) fileType = 'archive';
        else if (/^(?:csv|xls|xlsx|tsv)$/.test(fileExt)) fileType = 'sheet';
        else if (/^(?:doc|docx|txt|md|rtf)$/.test(fileExt)) fileType = 'doc';

        const sizeInKb = (buf.length / 1024).toFixed(1);
        const sizeStr = buf.length > 1024 * 1024 ? `${(buf.length / (1024 * 1024)).toFixed(1)} MB` : `${sizeInKb} KB`;

        addWebChatRichEvent({
          chatId,
          type: 'file',
          fileDataUrl: dataUrl,
          fileName,
          fileSize: sizeStr,
          fileType,
          mimeType,
          caption: caption || undefined,
        });

        await saveMessage(chatId, 'assistant', [
          {
            type: 'assistant_file',
            dataUrl,
            fileName,
            fileSize: sizeStr,
            fileType,
            mimeType,
            caption: caption || '',
          },
        ]);

        await safeSendDocument(
          bot,
          chatId,
          buf,
          caption ? { caption } : undefined,
          { filename: fileName, contentType: mimeType }
        );
      };

      const onAskUser = async (
        question: string,
        shareScreenshot: boolean,
        meta?: AskUserMeta
      ): Promise<string> => {
        // 1. Strict OTP Isolation: OTPs are strictly one-time — NEVER auto-resolve OTP prompts from cache or phone numbers!
        const isAskingOtp =
          /\b(?:otp|one[-\s]?time\s*password|verification\s*code|passcode|security\s*code|code\s+sent|4[-\s]?digit|6[-\s]?digit|2fa|two[-\s]?factor)\b/i.test(
            question
          );
        const isAskingPhone =
          !isAskingOtp &&
          /\b(?:phone|mobile|contact\s*number|whatsapp|number\s+to\s+log\s*in|phone\s*number|number\s+you\s+use)\b/i.test(
            question
          );
        if (isAskingPhone) {
          const prePhone = consumePreSuppliedPhone(chatId);
          if (prePhone) return prePhone;
        }

        const askPayload = normalizeAskUserPayload(question, meta);
        lastTelegramAskOptionsByChat.set(chatId, askPayload.options);

        // 2. Register pendingUserAnswers IMMEDIATELY BEFORE taking a screenshot or sending a Telegram photo!
        // This eliminates the 1-3s race window where the user replies right after seeing "Pausing to check in with you".
        let answeredEarly = false;
        const answerPromise = new Promise<string>((resolve) => {
          pendingUserAnswers.set(chatId, (ans: string) => {
            answeredEarly = true;
            pendingAskUserByChat.delete(chatId);
            resolve(ans);
          });
        });
        pendingQuestionTextByChat.set(chatId, askPayload.question);
        pendingAskUserByChat.set(chatId, askPayload);
        emitChatSseEvent(chatId, 'ask_user', askPayload);

        const tgInlineMarkup: TelegramBot.InlineKeyboardMarkup | undefined =
          askPayload.options.length > 0
            ? {
                inline_keyboard: askPayload.options.map((opt, idx) => [
                  {
                    text: `${idx + 1}. ${opt}`.slice(0, 58),
                    callback_data: `askopt:${idx}`,
                  },
                ]),
              }
            : undefined;
        const tgOptionsSuffix =
          askPayload.options.length > 0
            ? `\n\nOptions:\n${askPayload.options.map((o, idx) => `${idx + 1}. ${o}`).join('\n')}`
            : '';

        if (shareScreenshot) {
          try {
            let screenshotBuf: Buffer | null = null;
            if (browserManager && browserManager.isOpen()) {
              screenshotBuf = await browserManager.takeScreenshot(false, undefined, false);
            } else if (desktop) {
              const bytes = await desktop.screenshot('bytes');
              screenshotBuf = Buffer.from(bytes);
            }
            // If the user already answered while the screenshot was being captured, skip sending the redundant question!
            if (!answeredEarly) {
              if (screenshotBuf) {
                const isPng = screenshotBuf.length >= 4 && screenshotBuf[0] === 0x89 && screenshotBuf[1] === 0x50;
                const dataUrl = `data:${isPng ? 'image/png' : 'image/jpeg'};base64,${screenshotBuf.toString('base64')}`;
                askPayload.screenshotDataUrl = dataUrl;
                pendingAskUserByChat.set(chatId, { ...askPayload });
                emitChatSseEvent(chatId, 'ask_user', askPayload);
                addWebChatRichEvent({
                  chatId,
                  type: 'photo',
                  imageDataUrl: dataUrl,
                  caption: `❓ ${askPayload.question}`,
                });
                await saveMessage(chatId, 'assistant', [
                  {
                    type: 'assistant_image',
                    dataUrl,
                    caption: `❓ ${askPayload.question}`,
                    fileName: 'Browser Screenshot',
                    askUserPrompt: askPayload,
                  },
                ]);
                await safeSendPhoto(bot, chatId, screenshotBuf, {
                  caption: `❓ ${askPayload.question}${tgOptionsSuffix}\n\n(Tap an option below or reply with your own custom response)`,
                  ...(tgInlineMarkup ? { reply_markup: tgInlineMarkup } : {}),
                });
              } else {
                addWebChatRichEvent({
                  chatId,
                  type: 'status',
                  text: `❓ ${askPayload.question}`,
                });
                await safeSendMessage(
                  bot,
                  chatId,
                  `❓ ${askPayload.question}${tgOptionsSuffix}\n\n(Tap an option below or reply with your own custom response)`,
                  tgInlineMarkup ? { reply_markup: tgInlineMarkup } : undefined
                );
              }
            }
          } catch {
            if (!answeredEarly) {
              await safeSendMessage(
                bot,
                chatId,
                `❓ ${askPayload.question}${tgOptionsSuffix}\n\n(Tap an option below or reply with your own custom response)`,
                tgInlineMarkup ? { reply_markup: tgInlineMarkup } : undefined
              );
            }
          }
        } else if (!answeredEarly) {
          addWebChatRichEvent({
            chatId,
            type: 'status',
            text: `❓ ${askPayload.question}`,
          });
          await safeSendMessage(
            bot,
            chatId,
            `❓ ${askPayload.question}${tgOptionsSuffix}\n\n(Tap an option below or reply with your own custom response)`,
            tgInlineMarkup ? { reply_markup: tgInlineMarkup } : undefined
          );
        }

        return answerPromise;
      };

      const recoverSandboxCallback = async (): Promise<Sandbox> => {
        desktop = await ensureActiveSandbox(chatId, { forceReconnect: true, notifyTelegram: false });
        if (browserManager) {
          browserManager.setDesktop(desktop);
        }
        return desktop;
      };

      const onCheckoutBreakdown = async (payload: CheckoutBreakdownPayload) => {
        const richEvent = addWebChatRichEvent({
          chatId,
          type: 'checkout_breakdown',
          merchantName: payload.merchantName,
          lines: payload.lines,
          removedExtras: payload.removedExtras,
          totalSavings: payload.totalSavings,
          totalPayable: payload.totalPayable,
        });
        emitChatSseEvent(chatId, 'checkout_breakdown', richEvent);
      };

      let summary: string;
      try {
        summary = await runAgentStep(
          desktop,
          chatId,
          currentTask,
          context,
          onProgress,
          browserManager,
          onSendImage,
          onAskUser,
          undefined,
          undefined,
          recoverSandboxCallback,
          currentTaskImage,
          userMessageAlreadySavedForThisTurn,
          stealthMode,
          onSendFile,
          onCheckoutBreakdown
        );
      } catch (stepErr: any) {
        if (!context.stop && isSandboxUnavailableError(stepErr)) {
          console.warn('[Windface] Recovering from sandbox timeout/unavailable error and retrying task step...');
          desktop = await recoverSandboxCallback();
          summary = await runAgentStep(
            desktop,
            chatId,
            currentTask,
            context,
            onProgress,
            browserManager,
            onSendImage,
            onAskUser,
            undefined,
            undefined,
            recoverSandboxCallback,
            currentTaskImage,
            true,
            stealthMode,
            onSendFile,
            onCheckoutBreakdown
          );
        } else {
          throw stepErr;
        }
      }
      currentTaskImage = undefined;

      pendingUserMessageByChat.delete(chatId);

      if (!upiQrDeliveredInTurn) {
        const fallbackUpi = extractFirstUpiUri(summary) || extractFirstUpiUri(currentTask);
        if (fallbackUpi) {
          await sendStandaloneUpiQrCard(bot, chatId, fallbackUpi, desktop);
          upiQrDeliveredInTurn = true;
        }
      }

      if (context.stop) {
        if (!(context as any).isReset && !(context as any).isCleanApiStop) {
          await safeSendMessage(bot, chatId, `🛑 Task Stopped.\nStatus: ${summary}`);
        }
        break;
      } else if (summary.startsWith('Task stopped:')) {
        await saveMessage(chatId, 'assistant', `Task Stopped. Status: ${summary}`);
        emitChatSseEvent(chatId, 'message', {
          role: 'assistant',
          text: `Task Stopped. Status: ${summary}`,
          content: `Task Stopped. Status: ${summary}`,
        });
        await safeSendMessage(bot, chatId, `⚠️ ${summary}`);
      } else {
        await saveMessage(chatId, 'assistant', summary);
        emitChatSseEvent(chatId, 'message', {
          role: 'assistant',
          text: summary,
          content: summary,
        });
        if (!upiQrDeliveredInTurn) {
          await safeSendMessage(bot, chatId, summary);
        }
      }

      // Refresh thread preview cache asynchronously so SSE `done` fires immediately for mobile/web clients
      void getSupabaseContextSnapshot(chatId)
        .then((updatedSnap) => syncChatThreadWithMessages(chatId, updatedSnap.messages))
        .catch(() => {});

      const queue = messageQueues.get(chatId);
      const imgQueue = queuedTaskImagesByChat.get(chatId);
      const savedQueue = queuedTaskAlreadySavedByChat.get(chatId);
      if (queue && queue.length > 0 && !context.stop) {
        currentTask = queue.shift();
        currentTaskImage = imgQueue && imgQueue.length > 0 ? imgQueue.shift() : undefined;
        currentTaskAlreadySaved = savedQueue && savedQueue.length > 0 ? Boolean(savedQueue.shift()) : false;
      } else {
        currentTask = undefined;
        currentTaskImage = undefined;
        currentTaskAlreadySaved = false;
      }
    }
  } catch (err: any) {
    if (context.stop) {
      if (!(context as any).isReset && !(context as any).isCleanApiStop) {
        await safeSendMessage(bot, chatId, `🛑 Task was stopped and session paused.`);
      }
    } else {
      const rawIssue = String(err?.message || err || '').trim();
      const isLlmFailure =
        /llm\s+call\s+failed|ai_apicallerror|ai_retryerror|all\s+accounts\s+are\s+invalid|account\s+banned|gemini\s+disabled|terms\s+of\s+service|visit\s+the\s+webui|failed\s+after\s+\d+\s+attempts|antigravity/i.test(
          rawIssue
        ) || String(err?.name || '').startsWith('AI_');
      const errMsg = isLlmFailure
        ? rawIssue && rawIssue.startsWith('LLM call failed (')
          ? `❌ ${rawIssue}`
          : `❌ LLM call failed.`
        : `❌ Task Failed.\nIssue: ${rawIssue || 'Unknown error occurred.'}`;
      if (pendingUserMessageByChat.has(chatId)) {
        await saveMessage(chatId, 'user', text);
        pendingUserMessageByChat.delete(chatId);
      }
      await saveMessage(chatId, 'assistant', errMsg);
      emitChatSseEvent(chatId, 'message', {
        role: 'assistant',
        text: errMsg,
        content: errMsg,
        isError: true,
      });
      await safeSendMessage(bot, chatId, errMsg);
    }
  } finally {
    setLatestUserSharedImage(undefined);
    messageQueues.delete(chatId);
    queuedTaskImagesByChat.delete(chatId);
    activeTaskByChat.delete(chatId);
    clearMidTaskSteering(chatId);
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      resolver('Task concluded.');
    }
    pendingUserMessageByChat.delete(chatId);
    liveStepLogsByChat.delete(chatId);
    pendingQuestionTextByChat.delete(chatId);
    pendingAskUserByChat.delete(chatId);
    latestStatusByChat.delete(chatId);
    activeUsers.delete(chatId);
    stopFlags.delete(chatId);
    lastActivityByChat.delete(chatId);

    if (!(context as any).isCleanApiStop) {
      emitChatSseEvent(chatId, 'status', {
        isRunning: false,
        status: '',
        activeTask: '',
      });
      emitChatSseEvent(chatId, 'done', {
        stopped: Boolean(context.stop),
        isRunning: false,
      });
    }

    if (context.stop) {
      const b = activeBrowsers.get(chatId);
      if (b) {
        await Promise.race([
          b.checkpointSessionBeforePause().catch(() => {}),
          new Promise((r) => setTimeout(r, 3000))
        ]);
        await Promise.race([
          b.disconnect().catch(() => {}),
          new Promise((r) => setTimeout(r, 1500))
        ]);
        activeBrowsers.delete(chatId);
      }
      const d = activeDesktops.get(chatId);
      if (d) {
        try { await d.pause(); } catch (e) {}
        activeDesktops.delete(chatId);
      }
      stopHeartbeat(chatId);
      clearIdleTimeout(chatId);
    } else {
      const b = activeBrowsers.get(chatId);
      if (b) {
        await Promise.race([
          b.checkpointSessionBeforePause().catch(() => {}),
          new Promise((r) => setTimeout(r, 3500))
        ]);
      }
      if (activeDesktops.has(chatId) || activeBrowsers.has(chatId)) {
        startIdleTimeout(chatId);
      }
    }
  }
}

const lastTelegramAskOptionsByChat = new Map<number, string[]>();

bot.on('callback_query', async (query) => {
  try {
    const chatId = query.message?.chat?.id;
    const data = String(query.data || '');
    if (!chatId || !data.startsWith('askopt:')) return;

    const idx = Number(data.slice('askopt:'.length));
    const activeOptions =
      pendingAskUserByChat.get(chatId)?.options ||
      lastTelegramAskOptionsByChat.get(chatId) ||
      [];
    const chosenOption = activeOptions[idx];
    if (!chosenOption) {
      await bot.answerCallbackQuery(query.id).catch(() => {});
      return;
    }

    await bot
      .answerCallbackQuery(query.id, {
        text: `Selected: ${chosenOption.slice(0, 48)}`,
      })
      .catch(() => {});

    await processIncomingUserMessage(chatId, chosenOption, query.message?.message_id);
  } catch (err: any) {
    console.error('[Telegram] callback_query error:', err?.message || err);
  }
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const rawText = msg.text || msg.caption || '';
  const hasPhotoOrImageDoc =
    (Array.isArray(msg.photo) && msg.photo.length > 0) ||
    Boolean(
      msg.document &&
        (msg.document.mime_type?.startsWith('image/') ||
          /\.(?:png|jpe?g|webp)$/i.test(msg.document.file_name || ''))
    );

  if (!rawText.trim() && !hasPhotoOrImageDoc) return;

  if (
    !claimIncomingTelegramMessage(
      chatId,
      msg.message_id,
      (msg as any).media_group_id,
      rawText,
      hasPhotoOrImageDoc
    )
  ) {
    return;
  }

  let incomingImage: IncomingChatImage | undefined = undefined;
  if (hasPhotoOrImageDoc) {
    incomingImage = await downloadTelegramImageAttachment(msg);
  }

  await processIncomingUserMessage(chatId, rawText, msg.message_id, incomingImage, true);
});

let proactiveCheckInFlight = false;
let lastUserInteractionTimestampMs = Date.now();

export function getIstDateAndTime(): { dateKey: string; hhmm: string; dayOfWeek: number; minutesOfDay: number } {
  const now = new Date();
  const istFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = istFormatter.formatToParts(now);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }
  const year = partMap.year || '2026';
  const month = partMap.month || '01';
  const day = partMap.day || '01';
  const hourNum = parseInt(partMap.hour || '0', 10) % 24;
  const minNum = parseInt(partMap.minute || '0', 10);
  const hhmm = `${String(hourNum).padStart(2, '0')}:${String(minNum).padStart(2, '0')}`;
  const wk = (partMap.weekday || 'Mon').toLowerCase();
  const wkMap: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  return {
    dateKey: `${year}-${month}-${day}`,
    hhmm,
    dayOfWeek: wkMap[wk.slice(0, 3)] ?? now.getDay(),
    minutesOfDay: hourNum * 60 + minNum,
  };
}

export async function evaluateAndSendProactiveCheckIn(
  slot: 'morning' | 'afternoon' | 'evening' | 'manual',
  forceSend = false
): Promise<{ sent: boolean; message: string; contextSources: string[]; actionSuggested?: string }> {
  if (proactiveCheckInFlight) {
    return {
      sent: false,
      message: 'A proactive context check is already in progress.',
      contextSources: [],
    };
  }
  proactiveCheckInFlight = true;
  try {
    const primaryChatId = await getPrimaryChatId();
    const targetChatId = getActiveWebChatId(primaryChatId) || primaryChatId;
    const { dateKey, hhmm } = getIstDateAndTime();

    if (!forceSend && activeUsers.size > 0) {
      return {
        sent: false,
        message: 'Skipped proactive check because a task is currently running.',
        contextSources: [],
      };
    }

    await Promise.all([
      syncAgentMemoryWithSupabase().catch(() => {}),
      syncWebsiteLoginsWithSupabase().catch(() => {}),
      syncNudgesWithSupabase().catch(() => {}),
    ]);

    const memoryObj = getAgentMemory();
    const connectedApps = getEnrichedIntegrationsList().filter((i) => i.status === 'connected');
    const websiteLogins = buildWebsiteLoginItems(getHostBrowserCheckpoint()).filter(
      (l) => l.loginStatus === 'logged_in'
    );
    const activeNudges = getAgentNudges().filter((n) => n.status === 'active');
    const recentMsgs = await getMessages(targetChatId);
    const recentHistoryText = formatRecentHistory(recentMsgs, 10);

    const contextSources: string[] = [];
    if ((memoryObj.content || '').trim()) contextSources.push('Persistent Agent Memory');
    if (connectedApps.length > 0) {
      contextSources.push(`Composio Apps (${connectedApps.map((a) => a.name).join(', ')})`);
    }
    if (websiteLogins.length > 0) {
      contextSources.push(`Saved Logins (${websiteLogins.map((l) => l.siteName).slice(0, 5).join(', ')})`);
    }
    if (activeNudges.length > 0) {
      contextSources.push(`Daily Nudges (${activeNudges.length} active)`);
    }
    if (recentHistoryText.trim()) {
      contextSources.push('Recent Chat Context');
    }

    const slotLabel =
      slot === 'morning'
        ? 'Morning Check-In (1 of 3 daily)'
        : slot === 'afternoon'
        ? 'Afternoon Check-In (2 of 3 daily)'
        : slot === 'evening'
        ? 'Evening Check-In (3 of 3 daily)'
        : 'Proactive Context Check-In';

    const prompt = `You are Windface, the user's proactive personal AI agent.
You run a 3-times-a-day proactive background check (${slotLabel} at ${hhmm} IST on ${dateKey}) when the user is not actively interacting.
Your job is to inspect all the context you have access to below, spot 1–2 genuinely meaningful, practical, specific things you can help the user with right now (for example: following up on a recent train/IRCTC booking or PNR check, reordering groceries/essentials on Blinkit/Zepto/Amazon, running one of their scheduled daily nudges, checking unread priority emails/calendar events via connected integrations, or completing an unfinished task from recent chat), and ask the user warmly and concisely if they would like you to do it.

[Context Sources Available to You]:
1. Persistent Agent Memory:
${(memoryObj.content || '(empty)').slice(0, 1500)}

2. Connected Composio Integrations (${connectedApps.length}):
${connectedApps.length > 0 ? connectedApps.map((a) => `- ${a.name} (${a.category})`).join('\n') : '(none)'}

3. Logged-In Websites in Control Center (${websiteLogins.length}):
${websiteLogins.length > 0 ? websiteLogins.map((l) => `- ${l.siteName} (${l.domain})`).join('\n') : '(none)'}

4. Active Daily Repetitive Nudges (${activeNudges.length}):
${
  activeNudges.length > 0
    ? activeNudges
        .map((n) => `- "${n.title}" (${n.frequency} at ${n.timesOfDay.join(', ')}): ${n.instruction}`)
        .join('\n')
    : '(none)'
}

5. Recent Conversation History:
${recentHistoryText || '(no recent messages)'}

Return ONLY valid JSON with this exact shape:
{
  "meaningful": true,
  "actionSuggested": "Short 4-8 word label of the suggested action",
  "message": "Friendly, concise 2-4 sentence proactive message to the user referencing specific context from above and asking if they want you to run/handle it right now."
}`;

    const llmRes = await generateTextWithFallback({
      model: routerModel,
      prompt,
    });

    const rawText = String(llmRes.text || '').trim();
    let parsed: { meaningful?: boolean; actionSuggested?: string; message?: string } = {};
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    } catch {}

    const finalMsg =
      String(parsed.message || '').trim() ||
      `👋 Hey! Just doing my ${slot === 'manual' ? 'proactive' : slot} check-in across your Memory, Connected Apps, and recent chats. Would you like me to run any of your daily routines, check an order/train status, or help with anything right now?`;
    const actionSuggested = String(parsed.actionSuggested || 'Proactive Daily Check-In').trim();

    if (!forceSend && parsed.meaningful === false) {
      if (slot !== 'manual') {
        markProactiveSlotEvaluated(slot, dateKey);
      }
      return {
        sent: false,
        message: 'Evaluated context; nothing urgent to interrupt the user with.',
        contextSources,
      };
    }

    const formattedProactiveMessage = `✨ **Proactive Check-In (${slotLabel})**\n\n${finalMsg}`;
    await saveMessage(targetChatId, 'assistant', formattedProactiveMessage);
    if (primaryChatId && primaryChatId !== targetChatId) {
      await saveMessage(primaryChatId, 'assistant', formattedProactiveMessage).catch(() => {});
    }
    await safeSendMessage(bot, primaryChatId, formattedProactiveMessage);

    const updatedSnap = await getSupabaseContextSnapshot(targetChatId);
    syncChatThreadWithMessages(targetChatId, updatedSnap.messages, primaryChatId);

    recordProactiveCheckIn({
      slot,
      dateKey,
      message: finalMsg,
      contextSources: contextSources.length > 0 ? contextSources : ['Agent Memory & Workspace Context'],
      actionSuggested,
    });

    return {
      sent: true,
      message: finalMsg,
      contextSources,
      actionSuggested,
    };
  } catch (err: any) {
    const rawErr = String(err?.message || err || '');
    console.error('[Proactive Engine] Error during proactive check-in:', rawErr);
    const isLlmFailure =
      /llm\s+call\s+failed|ai_apicallerror|ai_retryerror|all\s+accounts\s+are\s+invalid|account\s+banned|gemini\s+disabled|terms\s+of\s+service|visit\s+the\s+webui|failed\s+after\s+\d+\s+attempts/i.test(
        rawErr
      ) || String(err?.name || '').startsWith('AI_');
    return {
      sent: false,
      message: isLlmFailure ? 'LLM call failed.' : (rawErr || 'Proactive check failed.'),
      contextSources: [],
    };
  } finally {
    proactiveCheckInFlight = false;
  }
}

function parseHhMmToMinutes(hhmm: string): number | null {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

if (!isTest && !isBotStopped) {
  setInterval(async () => {
    try {
      if (activeUsers.size > 0 || proactiveCheckInFlight) {
        lastUserInteractionTimestampMs = Date.now();
        return;
      }

      const { dateKey, dayOfWeek, minutesOfDay } = getIstDateAndTime();
      const primaryChatId = await getPrimaryChatId();
      const targetChatId = getActiveWebChatId(primaryChatId) || primaryChatId;

      // 1. Check due Nudges (One-Time Fixed Kairos Dispatches + Daily & Weekly Repetitive Nudges)
      const nudges = getAgentNudges().filter((n) => n.status === 'active');
      for (const nudge of nudges) {
        // 1a. One-Time Fixed-Schedule Task ("Kairos Dispatch") — Expires upon completion
        if (nudge.nudgeType === 'one_time' || nudge.frequency === 'once') {
          if (!nudge.scheduledAt) continue;
          const m = nudge.scheduledAt.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
          if (!m) continue;
          const schedDateKey = m[1];
          const schedTimeStr = m[2];
          if (schedDateKey !== dateKey) continue;
          const schedMins = parseHhMmToMinutes(schedTimeStr);
          if (schedMins === null) continue;
          const runKey = `once:${schedDateKey}:${schedTimeStr}`;
          if (
            minutesOfDay >= schedMins &&
            minutesOfDay <= schedMins + 30 &&
            nudge.lastRunDateKey !== runKey
          ) {
            console.log(
              `[Nudges Scheduler] Triggering & completing fixed-time Nudge Schedule "${nudge.title}" (${runKey})`
            );
            recordAgentNudgeRun(
              nudge.id,
              `Executed at scheduled time (${nudge.scheduledDateLabel || `${schedDateKey} ${schedTimeStr} IST`}) — completed & expired.`,
              runKey,
              true
            );
            const taskPrompt = `[Nudge Schedule — ${nudge.title} (${nudge.scheduledDateLabel || schedTimeStr})]: ${nudge.instruction}`;
            await processIncomingUserMessage(targetChatId, taskPrompt);
            return;
          }
          continue;
        }

        // 1b. Weekly / Weekdays / Daily Recurring Nudges
        if (nudge.frequency === 'weekdays' && (dayOfWeek === 0 || dayOfWeek === 6)) {
          continue;
        }
        if (nudge.frequency === 'weekly') {
          const allowedDays =
            Array.isArray(nudge.daysOfWeek) && nudge.daysOfWeek.length > 0
              ? nudge.daysOfWeek
              : [1];
          if (!allowedDays.includes(dayOfWeek)) {
            continue;
          }
        }
        const times =
          Array.isArray(nudge.timesOfDay) && nudge.timesOfDay.length > 0
            ? nudge.timesOfDay
            : ['09:00'];
        for (const tStr of times) {
          const schedMins = parseHhMmToMinutes(tStr);
          if (schedMins === null) continue;
          const runKey = `${dateKey}:${tStr}`;
          if (
            minutesOfDay >= schedMins &&
            minutesOfDay <= schedMins + 20 &&
            nudge.lastRunDateKey !== runKey
          ) {
            console.log(
              `[Nudges Scheduler] Triggering scheduled ${nudge.frequency} nudge "${nudge.title}" (${runKey})`
            );
            recordAgentNudgeRun(
              nudge.id,
              `Automatically triggered at scheduled time (${tStr} IST on ${dateKey}).`,
              runKey
            );
            const cadenceLabel = nudge.frequency === 'weekly' ? 'Weekly' : 'Daily';
            const taskPrompt = `[Scheduled ${cadenceLabel} Nudge — ${nudge.title} (${tStr})]: ${nudge.instruction}`;
            await processIncomingUserMessage(targetChatId, taskPrompt);
            return;
          }
        }
      }

      // 2. Check 3×/Day Proactive Check-In Windows when user is idle
      const proactive = getProactiveConfig();
      if (!proactive.enabled) return;

      const idleMinutes = (Date.now() - lastUserInteractionTimestampMs) / 60000;
      if (idleMinutes < (proactive.minIdleMinutesBeforeProactive || 25)) {
        return;
      }

      const completedToday = proactive.completedSlotsByDate?.[dateKey] || [];
      for (const slotObj of proactive.slots || []) {
        if (completedToday.includes(slotObj.id)) continue;
        const slotMins = parseHhMmToMinutes(slotObj.time);
        if (slotMins === null) continue;
        // If current time is within 90 minutes after the scheduled slot time
        if (minutesOfDay >= slotMins && minutesOfDay <= slotMins + 90) {
          console.log(`[Proactive Scheduler] Running ${slotObj.id} proactive context check-in (${dateKey})...`);
          await evaluateAndSendProactiveCheckIn(slotObj.id, false);
          return;
        }
      }
    } catch (schedErr) {
      console.warn('[Nudges & Proactive Scheduler] Tick warning:', schedErr);
    }
  }, 60 * 1000);
}


