import 'dotenv/config';
process.env.AI_SDK_LOG_WARNINGS = 'false';
import TelegramBot from 'node-telegram-bot-api';
import { runAgentStep } from './agent';
import { Sandbox } from '@e2b/desktop';
import { BrowserManager } from './browser';
import { getSession, createSession, resetSession, saveMessage, getMessages } from './supabase';
import { normalizeModelMessages } from './messages';
import { generateText, type ModelMessage } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';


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

const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
const token = process.env.TELEGRAM_BOT_TOKEN || (isTest ? 'test-bot-token' : '');

if (!token) {
  console.error('Missing TELEGRAM_BOT_TOKEN in .env file');
  process.exit(1);
}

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
    try {
      return await botInstance.sendPhoto(chatId, photo, safeOptions);
    } catch (photoErr: any) {
      if (typeof (botInstance as any).sendDocument === 'function') {
        try {
          return await (botInstance as any).sendDocument(chatId, photo, safeOptions, {
            filename: 'screenshot.jpg',
            contentType: 'image/jpeg',
          });
        } catch {}
      }
      throw photoErr;
    }
  } catch (err: any) {
    console.error(`[Telegram] safeSendPhoto error (chatId: ${chatId}):`, err?.message || err);
    return null;
  }
}

// Create a bot that uses 'polling' to fetch new updates
export const bot = new TelegramBot(token, { polling: !isTest });

if (!isTest) {
  console.log('Telegram Bot is running...');
}

export const IDLE_CUTOFF_MS = 5 * 60 * 1000; // 5 minutes idle cutoff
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
    console.log(`[Idle] 5 minutes reached without activity for chatId ${chatId}. Pausing sandbox.`);
    const d = activeDesktops.get(chatId);
    if (d) {
      await safeSendMessage(bot, chatId, 'Session paused due to 5 minutes of inactivity to save compute costs. Send a message anytime to resume.');
      try { await d.pause(); } catch (e) {}
      activeDesktops.delete(chatId);
    }
    const b = activeBrowsers.get(chatId);
    if (b) {
      try { await b.disconnect(); } catch (e) {}
      activeBrowsers.delete(chatId);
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
  const chatId = msg.chat.id;
  const text = msg.text;

  if (!text) return;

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
    if (pendingUserAnswers.has(chatId)) {
      const resolver = pendingUserAnswers.get(chatId)!;
      pendingUserAnswers.delete(chatId);
      resolver('Task stopped by user.');
    }
    clearIdleTimeout(chatId);
    stopHeartbeat(chatId);
    const flag = stopFlags.get(chatId);
    let taskStopped = false;
    if (flag && !flag.stop) {
      flag.stop = true;
      taskStopped = true;
      await safeSendMessage(bot, chatId, '🛑 Stopping current task and pausing E2B session immediately...');
    }

    const desktop = activeDesktops.get(chatId);
    if (desktop) {
      try {
        await desktop.pause();
        await safeSendMessage(bot, chatId, '⏸️ E2B session paused immediately.');
      } catch (err: any) {
        console.error('[Telegram] Failed to pause sandbox on /stop:', err);
      }
      activeDesktops.delete(chatId);
    } else if (!taskStopped) {
      await safeSendMessage(bot, chatId, 'No active task or running E2B session to pause.');
    }

    const browser = activeBrowsers.get(chatId);
    if (browser) {
      try { await browser.disconnect(); } catch (e) {}
      activeBrowsers.delete(chatId);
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

  // If a task is currently executing, acknowledge with 👍 and push to user queue
  if (activeUsers.has(chatId)) {
    await reactThumbsUp(chatId, msg.message_id);
    let queue = messageQueues.get(chatId);
    if (!queue) {
      queue = [];
      messageQueues.set(chatId, queue);
    }
    queue.push(text);
    return;
  }

  activeUsers.add(chatId);
  const context = { stop: false };
  stopFlags.set(chatId, context);

  try {
    clearIdleTimeout(chatId);

    // ROUTER STEP - Context-Aware Reasoner
    await safeSendMessage(bot, chatId, 'Thinking...');
    const messages = await getMessages(chatId);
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
    });

    let routerDecision: { type: 'CONVERSATION' | 'TASK'; reasoning?: string; reply?: string } = {
      type: 'TASK',
    };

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
        });
        finalReply = replyResponse.text.trim();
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
          desktop = await Sandbox.create({ timeoutMs: 30 * 60 * 1000 });
          await createSession(chatId, desktop.sandboxId);
        }
      } else {
        await safeSendMessage(bot, chatId, 'Spawning new E2B Desktop Sandbox... this might take a few seconds.');
        desktop = await Sandbox.create({ timeoutMs: 30 * 60 * 1000 });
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

    let browserManager = activeBrowsers.get(chatId);
    if (!browserManager) {
      browserManager = new BrowserManager({
        desktop,
        onScreenshot: async (buf: Buffer) => {
          const sent = await safeSendPhoto(bot, chatId, buf, { caption: '📸 Browser Screenshot' });
          if (!sent) throw new Error('Telegram did not accept the browser screenshot.');
        }
      });
      activeBrowsers.set(chatId, browserManager);
    } else {
      browserManager.setDesktop(desktop);
    }

    // Process tasks sequentially from queue
    let currentTask: string | undefined = text;

    while (currentTask && !context.stop) {
      await safeSendMessage(bot, chatId, `🚀 Starting task: "${currentTask}"...\n(Send /stop to interrupt)`);

      // Stream readable status updates to user
      const onProgress = (statusMsg: string) => {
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

      if (context.stop) {
        if (!(context as any).isReset) {
          await safeSendMessage(bot, chatId, `🛑 Task Stopped.\nStatus: ${summary}`);
        }
        break;
      } else if (summary.startsWith('Task stopped:')) {
        await saveMessage(chatId, 'assistant', `Task Stopped. Status: ${summary}`);
        await safeSendMessage(bot, chatId, `⚠️ ${summary}`);
      } else {
        await saveMessage(chatId, 'assistant', `Task Completed. Status: ${summary}`);
        await safeSendMessage(bot, chatId, `✅ Task Completed!\nStatus: ${summary}`);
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

    if (context.stop) {
      // Ensure any lingering desktop or browser is paused/closed immediately
      const d = activeDesktops.get(chatId);
      if (d) {
        try { await d.pause(); } catch (e) {}
        activeDesktops.delete(chatId);
      }
      const b = activeBrowsers.get(chatId);
      if (b) {
        try { await b.disconnect(); } catch (e) {}
        activeBrowsers.delete(chatId);
      }
      stopHeartbeat(chatId);
      clearIdleTimeout(chatId);
    } else {
      // Sandbox runs continuously! Background heartbeat keeps renewing lease every 10 min.
      // Establish 2-hour idle safety cutoff to avoid forgotten sessions running indefinitely.
      if (activeDesktops.has(chatId) || activeBrowsers.has(chatId)) {
        startIdleTimeout(chatId);
      }
    }
  }
});
