import dotenv from 'dotenv';
import path from 'node:path';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'e2b-agent/.env') });
process.env.AI_SDK_LOG_WARNINGS = 'false';
import TelegramBot from 'node-telegram-bot-api';
import { runAgentStep } from './agent';
import { Sandbox } from '@e2b/desktop';
import {
  BrowserManager,
  buildUpiDeepLinkUrls,
  ensureE2bUpiGateway,
  formatUpiPhotoCaption,
  generateStandaloneQrPng,
  parseUpiDetails,
  type ScreenshotMeta,
} from './browser';
import { getSession, createSession, resetSession, saveMessage, getMessages } from './supabase';
import { normalizeModelMessages } from './messages';
import { renderWindfaceUpiPageHtml } from './upi_page';
import { generateText, type ModelMessage } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import http from 'node:http';
import fs from 'node:fs';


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
      dotenv.config({ path: full, override: true, quiet: true } as any);
    }
  }
}

const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
if (!isTest) {
  process.env.TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '8951679306:AAHMRjDfp_aDrxot2irHZhiaY2_tH2UE3xw').trim();
  process.env.E2B_API_KEY = (process.env.E2B_API_KEY || 'e2b_a77b1607746ac0ace885387281c19a6e20315582').trim();
  process.env.SUPABASE_URL = (process.env.SUPABASE_URL || 'https://yypetxdjvwmelsocgfec.supabase.co').trim();
  process.env.SUPABASE_KEY = (process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cGV0eGRqdndtZWxzb2NnZmVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyNzUwMjIsImV4cCI6MjEwNjg1MTAyMn0.1pqgGTnDfizNsLXj2zB9fUgDZxkrsklQxzibWoYUBcc').trim();
  process.env.ANTHROPIC_API_KEY = (process.env.ANTHROPIC_API_KEY || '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').trim();
  process.env.PROXY_ENABLED = (process.env.PROXY_ENABLED || 'true').trim();
  process.env.PROXY_HOST = (process.env.PROXY_HOST || 'pr.oxylabs.io:7777').trim();
  process.env.PROXY_USERNAME = (process.env.PROXY_USERNAME || 'resi_cf6b9efa').trim();
  process.env.PROXY_PASSWORD = (process.env.PROXY_PASSWORD || 'AtsA1C4kpJ2_').trim();
  process.env.PROXY_COUNTRY = (process.env.PROXY_COUNTRY || 'in').trim();
  process.env.PROXY_CITY = (process.env.PROXY_CITY || 'patna').trim();
  process.env.PROXY_SESSION_ID = (process.env.PROXY_SESSION_ID || '7510343863').trim();
  process.env.PROXY_SESSTIME = (process.env.PROXY_SESSTIME || '30').trim();
}
let token = (process.env.TELEGRAM_BOT_TOKEN || (isTest ? 'test-bot-token' : '')).trim();

/**
 * Safe Telegram sendMessage wrapper that truncates text to 3,950 characters
 * (enforcing Telegram's character limits) and guards against rejected promises.
 */
export async function safeSendMessage(
  botInstance: TelegramBot,
  chatId: number,
  text: string,
  options?: TelegramBot.SendMessageOptions
): Promise<TelegramBot.Message | null> {
  try {
    const rawText = String(text ?? '');
    if (!rawText.trim()) {
      return null;
    }
    // Enforce Telegram character limit: truncate text to 3,950 characters
    const safeText = rawText.length > 3950 ? rawText.slice(0, 3947) + '...' : rawText;
    return await botInstance.sendMessage(chatId, safeText, options);
  } catch (err: any) {
    console.error(`[Telegram] safeSendMessage error (chatId: ${chatId}):`, err?.message || err);
    return null;
  }
}

/**
 * Safe Telegram sendPhoto wrapper that truncates photo captions to 1,000 characters
 * and guards against rejected promises.
 */
export async function safeSendPhoto(
  botInstance: TelegramBot,
  chatId: number,
  photo: string | Buffer | NodeJS.ReadableStream,
  options?: TelegramBot.SendPhotoOptions
): Promise<TelegramBot.Message | null> {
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

    return await safeSendPhoto(botInstance, chatId, qrBuffer, {
      caption,
    });
  } catch (err: any) {
    console.error('[Telegram] sendStandaloneUpiQrCard error:', err?.message || err);
    return null;
  }
}

const isBotStopped = process.env.BOT_STOPPED === 'true';

// Create a bot that uses fast, resilient polling to fetch new updates when token is configured
export const bot = new TelegramBot(token || '000000000:unconfigured-token', {
  polling:
    !isTest && Boolean(token) && !isBotStopped
      ? {
          interval: 300,
          autoStart: true,
          params: { timeout: 10 },
        }
      : false,
});
let isPollingActive = !isTest && Boolean(token) && !isBotStopped;
let lastUpdateReceivedAt = Date.now();
let isRestartingPolling = false;

async function restartBotPolling(reason: string): Promise<void> {
  if (isTest || !token || isRestartingPolling || process.env.BOT_STOPPED === 'true') return;
  isRestartingPolling = true;
  try {
    console.log(`[Telegram Watchdog] Restarting polling (${reason})...`);
    await bot.stopPolling().catch(() => {});
    await new Promise((r) => setTimeout(r, 2500));
    if (process.env.BOT_STOPPED === 'true') return;
    if (!bot.isPolling()) {
      await bot.startPolling();
    }
    isPollingActive = true;
    lastUpdateReceivedAt = Date.now();
    console.log('[Telegram Watchdog] Polling restarted successfully.');
  } catch (err: any) {
    console.error('[Telegram Watchdog] Failed to restart polling:', err?.message || err);
  } finally {
    isRestartingPolling = false;
  }
}

if (!isTest) {
  bot.on('polling_error', (err: any) => {
    if (process.env.BOT_STOPPED === 'true') return;
    const code = String(err?.code || '');
    const msg = String(err?.message || err || '');
    console.error('[Telegram Polling Error]:', code, msg);
    if (msg.includes('409 Conflict')) {
      // Back off cleanly so any stale request settles instead of spawning overlapping pollers
      return;
    }
    if (code === 'EFATAL' || msg.includes('ETIMEDOUT') || msg.includes('ECONNRESET')) {
      setTimeout(() => {
        if (!bot.isPolling()) {
          restartBotPolling(`polling_error: ${code || msg.slice(0, 60)}`).catch(() => {});
        }
      }, 3000);
    }
  });

  // Self-healing watchdog: verify polling stays active if it ever drops
  const watchdogInterval = setInterval(async () => {
    if (!token || !isPollingActive || isRestartingPolling || process.env.BOT_STOPPED === 'true') return;
    try {
      if (!bot.isPolling()) {
        await restartBotPolling('bot.isPolling() returned false');
      }
    } catch {}
  }, 15000);
  if (watchdogInterval.unref) watchdogInterval.unref();

  if (isBotStopped) {
    console.log('[Telegram Bot] BOT_STOPPED is true — Telegram bot polling is STOPPED.');
  } else if (token) {
    console.log('Telegram Bot is running and polling for updates...');
  } else {
    console.error('[Telegram Startup] Missing TELEGRAM_BOT_TOKEN in .env — waiting for TELEGRAM_BOT_TOKEN and E2B_API_KEY...');
  }

  // Watch for .env changes so proxy credentials & bot stop/start state hot-reload automatically
  const envWatchInterval = setInterval(async () => {
    reloadEnvFiles();
    if (process.env.BOT_STOPPED === 'true') {
      if (isPollingActive) {
        isPollingActive = false;
        await bot.stopPolling().catch(() => {});
        console.log('[Telegram Bot] BOT_STOPPED=true detected — stopped Telegram polling.');
      }
      return;
    }
    if (isPollingActive) return;
    const freshToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    if (freshToken) {
      token = freshToken;
      (bot as any).token = freshToken;
      isPollingActive = true;
      console.log('TELEGRAM_BOT_TOKEN detected! Starting Telegram Bot polling...');
      try {
        if (!bot.isPolling()) {
          await bot.startPolling();
        }
        console.log('Telegram Bot is running and polling for updates...');
      } catch (err: any) {
        isPollingActive = false;
        console.error('[Telegram] Failed to start polling:', err?.message || err);
      }
    }
  }, 3000);
  if (envWatchInterval.unref) envWatchInterval.unref();

  const appPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  const healthServer = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const acceptHeader = String(req.headers?.accept || '');
      if (reqUrl.pathname === '/pay' || (reqUrl.pathname === '/' && acceptHeader.includes('text/html'))) {
        const encodedUpi = reqUrl.searchParams.get('u') || '';
        const appChoice = (reqUrl.searchParams.get('app') || 'upi').toLowerCase();
        let upiUri = '';
        if (encodedUpi) {
          try {
            upiUri = Buffer.from(encodedUpi, 'base64url').toString('utf-8').trim();
          } catch {}
        } else if (reqUrl.pathname === '/') {
          upiUri =
            'upi://pay?pa=blinkit.payu@hdfcbank&pn=Blink%20Commerce%20Private%20Limited&tr=31400926414&tid=PPPL314009264142010262026086ad78108&am=74.00&cu=INR&tn=UPIIntent';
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
            autoRedirect: reqUrl.pathname === '/pay',
          })
        );
        return;
      }
    } catch {}
    const hasE2b = Boolean((process.env.E2B_API_KEY || '').trim());
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(
      process.env.BOT_STOPPED === 'true'
        ? `Windface Telegram Bot is STOPPED (Telegram Polling: STOPPED, E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}).\n`
        : isPollingActive
        ? `Windface Telegram Bot is running on port ${appPort} (Telegram Polling: ACTIVE, E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}).\n`
        : `Windface Server is listening on port ${appPort}, but TELEGRAM_BOT_TOKEN is missing from .env (E2B Key: ${hasE2b ? 'LOADED' : 'MISSING'}).\n`
    );
  });
  healthServer.on('error', (err) => {
    console.error('[HealthServer Error]:', err);
  });
  healthServer.listen(appPort, '0.0.0.0', () => {
    console.log(`Health server listening on port ${appPort}`);
  });
}

export const IDLE_CUTOFF_MS = 10 * 60 * 1000; // 10 minutes idle cutoff
export const HEARTBEAT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes heartbeat lease renewal

export const activeUsers = new Set<number>();
export const idleTimeouts = new Map<number, NodeJS.Timeout>();
export const heartbeats = new Map<number, NodeJS.Timeout>();
export const activeDesktops = new Map<number, Sandbox>();
export const activeBrowsers = new Map<number, BrowserManager>();
export const messageQueues = new Map<number, string[]>();
export const pendingUserAnswers = new Map<number, (answer: string) => void>();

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
    console.log(`[Idle] 10 minutes reached without activity for chatId ${chatId}. Checkpointing browser & pausing sandbox.`);
    const b = activeBrowsers.get(chatId);
    if (b) {
      try { await b.checkpointSessionBeforePause(); } catch (e) {}
      try { await b.disconnect(); } catch (e) {}
      activeBrowsers.delete(chatId);
    }
    const d = activeDesktops.get(chatId);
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

const anthropic = createAnthropic({
  baseURL: 'https://antigravity-claude-proxy-3.onrender.com/v1',
  apiKey: process.env.ANTHROPIC_API_KEY || 'dummy-key',
});
const routerModel = anthropic('gemini-3.8-flash-tiered');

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

bot.on('message', async (msg) => {
  lastUpdateReceivedAt = Date.now();
  const chatId = msg.chat.id;
  const text = msg.text;

  if (!text) return;
  console.log(`[Telegram] Incoming message (chatId: ${chatId}): "${text}"`);

  if (text.startsWith('/start')) {
    await safeSendMessage(bot, chatId, 'Hello! Send me a task to execute on the E2B Desktop Sandbox, or just chat with me.');
    return;
  }

  if (text.startsWith('/reset')) {
    await safeSendMessage(bot, chatId, 'Resetting your memory and shutting down any active sandbox...');
    messageQueues.delete(chatId);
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

  if (text.startsWith('/stop')) {
    messageQueues.delete(chatId);
    activeUsers.delete(chatId); // Immediately free activeUsers so the user is never stuck in thumbs-up loop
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

  // If the agent is actively waiting on an ask_user question from this user, resolve it directly
  if (pendingUserAnswers.has(chatId)) {
    const resolver = pendingUserAnswers.get(chatId)!;
    pendingUserAnswers.delete(chatId);
    await reactThumbsUp(chatId, msg.message_id);
    await safeSendMessage(bot, chatId, `Got it! Continuing task with your response...`);
    resolver(text);
    return;
  }

  // If a task is currently executing, check whether it is a real active task or stalled (>65s without step activity)
  if (activeUsers.has(chatId)) {
    const flag = stopFlags.get(chatId);
    const lastActive = lastActivityByChat.get(chatId) || 0;
    const isStalled = Date.now() - lastActive > 65000 && !pendingUserAnswers.has(chatId);
    if (!flag || flag.stop || isStalled) {
      console.warn(`[Telegram] Clearing stale/stalled activeUsers lock for chatId: ${chatId} (stalled=${isStalled})`);
      if (flag) flag.stop = true;
      activeUsers.delete(chatId);
      stopFlags.delete(chatId);
      messageQueues.delete(chatId);
    } else {
      await reactThumbsUp(chatId, msg.message_id);
      let queue = messageQueues.get(chatId);
      if (!queue) {
        queue = [];
        messageQueues.set(chatId, queue);
      }
      queue.push(text);
      return;
    }
  }

  activeUsers.add(chatId);
  lastActivityByChat.set(chatId, Date.now());
  const context = { stop: false };
  stopFlags.set(chatId, context);

  try {
    clearIdleTimeout(chatId);

    // ROUTER STEP - Fast-Path Action Check + Context-Aware Reasoner
    await safeSendMessage(bot, chatId, 'Thinking...');
    const messages = await getMessages(chatId);

    const isObviousActionTask =
      /^(?:go\s+to|open|navigate|visit|add|buy|order|search|find|click|scroll|login|log\s+in|sign\s+in|checkout|pay|share\s+screenshot|take\s+screenshot|show\s+me|render|create|generate|run)\b/i.test(
        text.trim()
      ) ||
      /\b(?:screenshot|qr\s*code|upi\s*link|add\s+.*\s+to\s+cart|go\s+to\s+cart|go\s+to\s+payment)\b/i.test(text);

    let routerDecision: { type: 'CONVERSATION' | 'TASK'; reasoning?: string; reply?: string } = {
      type: 'TASK',
    };

    if (!isObviousActionTask) {
      const recentHistoryText = formatRecentHistory(messages, 10);

      const routerPrompt = `You are the intelligent reasoning and routing engine for Windface AI.
You have two capabilities:
1. CONVERSATION: Chatting with the user, answering questions, or reasoning over facts/products/prices/results already discovered and stored in the Recent Conversation Context.
2. TASK: Controlling a virtual Linux desktop and Playwright web browser to execute physical actions (navigate to new URLs, click buttons, add to cart, fill forms, run bash commands).

Incoming User Message: "${text}"

Recent Conversation Context:
${recentHistoryText || '(No previous messages in this conversation)'}

Decision guidelines:
- If the user's message can be completely answered using information, products, prices, or details already present in the Recent Conversation Context (e.g. asking which product or milk was cheapest among those previously searched, asking for details, summaries, greetings, or clarifications):
  -> Classify as "CONVERSATION", and provide the full, friendly, accurate answer in "reply".
- If the user's message requires actively taking action in the computer or browser (e.g. "open blinkit", "add to cart", "click checkout", "take a screenshot", or if the requested details are not in context and require checking a live webpage):
  -> Classify as "TASK", and leave "reply" as "".

Respond in strict JSON format:
{
  "type": "CONVERSATION" | "TASK",
  "reasoning": "brief explanation",
  "reply": "string (only if CONVERSATION)"
}`;

      const routerResponse = await generateText({
        model: routerModel,
        prompt: routerPrompt,
        maxOutputTokens: 4096,
        abortSignal: AbortSignal.timeout(20000),
      });

      try {
        const cleanJson = routerResponse.text
          .replace(/```(?:json)?/gi, '')
          .replace(/```/g, '')
          .trim();
        const match = cleanJson.match(/\{[\s\S]*\}/);
        if (match) {
          routerDecision = JSON.parse(match[0]);
        } else if (cleanJson.includes('CONVERSATION')) {
          routerDecision = { type: 'CONVERSATION', reply: '' };
        }
      } catch {
        if (routerResponse.text.includes('CONVERSATION')) {
          routerDecision = { type: 'CONVERSATION', reply: '' };
        }
      }
    }

    if (routerDecision.type === 'CONVERSATION') {
      let finalReply = routerDecision.reply?.trim();
      if (!finalReply) {
        const replyResponse = await generateText({
          model: routerModel,
          messages: normalizeModelMessages([
            ...messages,
            { role: 'user', content: text },
          ]),
          system:
            'You are Windface AI, a helpful, precise conversational assistant. Answer the user concisely and accurately using conversation context.',
          maxOutputTokens: 4096,
          abortSignal: AbortSignal.timeout(25000),
        });
        finalReply = replyResponse.text.trim();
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

      await saveMessage(chatId, 'user', text);
      await saveMessage(chatId, 'assistant', finalReply);
      await safeSendMessage(bot, chatId, finalReply);
      return;
    }

    // IT IS A TASK - Boot Sandbox
    let desktop = activeDesktops.get(chatId);

    if (!desktop) {
      const sandboxId = await getSession(chatId);
      if (sandboxId) {
        await safeSendMessage(bot, chatId, 'Resuming your paused Sandbox session...');
        try {
          desktop = await Sandbox.connect(sandboxId, { timeoutMs: 30 * 60 * 1000 });
          // Verify the resumed sandbox's command server is actually usable.
          let ready = false;
          let readinessError: unknown;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              await desktop.commands.run('true', { timeoutMs: 10_000 });
              ready = true;
              break;
            } catch (err) {
              readinessError = err;
              if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 1000));
            }
          }
          if (!ready) throw readinessError || new Error('Saved sandbox command server is unavailable.');
        } catch (e) {
          await safeSendMessage(bot, chatId, 'Failed to resume. Spawning a new Sandbox instead...');
          desktop = await Sandbox.create({
            timeoutMs: 30 * 60 * 1000,
            lifecycle: { onTimeout: 'pause', autoResume: true },
          } as any);
          await createSession(chatId, desktop.sandboxId);
        }
      } else {
        await safeSendMessage(bot, chatId, 'Spawning new E2B Desktop Sandbox... this might take a few seconds.');
        desktop = await Sandbox.create({
          timeoutMs: 30 * 60 * 1000,
          lifecycle: { onTimeout: 'pause', autoResume: true },
        } as any);
        await createSession(chatId, desktop.sandboxId);
      }
      activeDesktops.set(chatId, desktop);
      startHeartbeat(chatId, desktop);
      
      // Stream setup is optional convenience and must never throw or crash the task
      let liveUrl: string | null = null;
      if (desktop.stream) {
        try {
          const isRunning = await (desktop.stream as any).checkVNCRunning?.().catch(() => false);
          if (!isRunning) {
            await desktop.stream.start();
          }
          liveUrl = desktop.stream.getUrl();
        } catch {
          // If getUrl() throws "Server is not running" or start() failed, fallback to host URL
          try {
            const host = desktop.getHost(6080);
            if (host) {
              liveUrl = `https://${host}/vnc.html?autoconnect=true&resize=scale`;
            }
          } catch {}
        }
      }

      if (liveUrl) {
        await safeSendMessage(bot, chatId, `🖥️ Watch the desktop live: ${liveUrl}`);
      }
    } else {
      // Ensure heartbeat is running for existing active desktop
      startHeartbeat(chatId, desktop);
    }

    let upiQrDeliveredInTurn = false;

    const screenshotHandler = async (buf: Buffer, meta?: ScreenshotMeta) => {
      if (meta?.upiUri) {
        upiQrDeliveredInTurn = true;
        const gatewayBaseUrl = meta.gatewayBaseUrl || (await ensureE2bUpiGateway(desktop));
        const sent = await safeSendPhoto(bot, chatId, buf, {
          caption: meta.caption || formatUpiPhotoCaption(meta.upiUri, gatewayBaseUrl),
        });
        if (!sent) throw new Error('Telegram did not accept the browser screenshot.');
        return;
      }
      const sent = await safeSendPhoto(bot, chatId, buf, { caption: meta?.caption || '📸 Browser Screenshot' });
      if (!sent) throw new Error('Telegram did not accept the browser screenshot.');
    };

    let browserManager = activeBrowsers.get(chatId);
    if (!browserManager) {
      browserManager = new BrowserManager({
        desktop,
        onScreenshot: screenshotHandler,
      });
      activeBrowsers.set(chatId, browserManager);
    } else {
      browserManager.setDesktop(desktop);
      browserManager.setOnScreenshot(screenshotHandler);
    }

    // Process tasks sequentially from queue
    let currentTask: string | undefined = text;

    while (currentTask && !context.stop) {
      upiQrDeliveredInTurn = false;
      await safeSendMessage(bot, chatId, `🚀 Starting task: "${currentTask}"...\n(Send /stop to interrupt)`);

      // Stream readable status updates to user (filtering internal [Agent] logs and consecutive duplicates)
      let lastSentStatus = '';
      const onProgress = (statusMsg: string) => {
        lastActivityByChat.set(chatId, Date.now());
        if (!statusMsg || statusMsg.startsWith('[Agent]')) return;
        if (statusMsg === lastSentStatus) return;
        lastSentStatus = statusMsg;
        safeSendMessage(bot, chatId, statusMsg);
      };

      const onSendImage = async (buf: Buffer, caption?: string) => {
        try {
          const sent = await safeSendPhoto(bot, chatId, buf, { caption: caption || '🖼️ Rendered Image' });
          if (!sent) throw new Error('Telegram did not accept the image.');
        } catch (e) {
          console.error('[Telegram] Failed to send image photo:', e);
          throw e;
        }
      };

      // Handler when agent gets stuck or needs user input (e.g. login, OTP, captcha)
      const onAskUser = async (question: string, shareScreenshot: boolean): Promise<string> => {
        if (shareScreenshot) {
          try {
            let screenshotBuf: Buffer | null = null;
            if (browserManager && browserManager.isOpen()) {
              screenshotBuf = await browserManager.takeScreenshot(false, undefined, false);
            } else if (desktop) {
              const bytes = await desktop.screenshot('bytes');
              screenshotBuf = Buffer.from(bytes);
            }
            if (screenshotBuf) {
              await safeSendPhoto(bot, chatId, screenshotBuf, {
                caption: `❓ ${question}\n\n(Reply directly to this message to help the agent proceed)`,
              });
            } else {
              await safeSendMessage(bot, chatId, `❓ ${question}\n\n(Reply directly to help the agent proceed)`);
            }
          } catch {
            await safeSendMessage(bot, chatId, `❓ ${question}\n\n(Reply directly to help the agent proceed)`);
          }
        } else {
          await safeSendMessage(bot, chatId, `❓ ${question}\n\n(Reply directly to help the agent proceed)`);
        }

        return new Promise<string>((resolve) => {
          pendingUserAnswers.set(chatId, resolve);
        });
      };

      const summary = await runAgentStep(
        desktop,
        chatId,
        currentTask,
        context,
        onProgress,
        browserManager,
        onSendImage,
        onAskUser
      );

      if (!upiQrDeliveredInTurn) {
        const fallbackUpi = extractFirstUpiUri(summary) || extractFirstUpiUri(currentTask);
        if (fallbackUpi) {
          await sendStandaloneUpiQrCard(bot, chatId, fallbackUpi, desktop);
          upiQrDeliveredInTurn = true;
        }
      }

      if (context.stop) {
        if (!(context as any).isReset) {
          await safeSendMessage(bot, chatId, `🛑 Task Stopped.\nStatus: ${summary}`);
        }
        break;
      } else if (summary.startsWith('Task stopped:')) {
        await saveMessage(chatId, 'assistant', `Task Stopped. Status: ${summary}`);
        await safeSendMessage(bot, chatId, `⚠️ ${summary}`);
      } else {
        await saveMessage(chatId, 'assistant', summary);
        if (!upiQrDeliveredInTurn) {
          await safeSendMessage(bot, chatId, summary);
        }
      }

      // Check if more tasks are queued for this user
      const queue = messageQueues.get(chatId);
      if (queue && queue.length > 0 && !context.stop) {
        currentTask = queue.shift();
      } else {
        currentTask = undefined;
      }
    }

  } catch (err: any) {
    if (context.stop) {
      if (!(context as any).isReset) {
        await safeSendMessage(bot, chatId, `🛑 Task was stopped and session paused.`);
      }
    } else {
      await safeSendMessage(bot, chatId, `❌ Task Failed.\nIssue: ${err.message || 'Unknown error occurred.'}`);
    }
  } finally {
    messageQueues.delete(chatId);
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      resolver('Task concluded.');
    }
    activeUsers.delete(chatId);
    stopFlags.delete(chatId);
    lastActivityByChat.delete(chatId);

    if (context.stop) {
      // User sent /stop -> checkpoint browser state first, disconnect, then pause VM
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
      // Normal completion or failure -> checkpoint browser state to VM disk and start 10-minute idle timer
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
});
