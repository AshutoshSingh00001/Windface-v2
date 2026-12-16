import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

for (const rel of ['.env', '../.env', 'e2b-agent/.env']) {
  const full = path.resolve(process.cwd(), rel);
  if (fs.existsSync(full)) {
    dotenv.config({ path: full, override: false, quiet: true } as any);
  }
}

const RETIRED_SUPABASE_REFS = ['yypetxdjvwmelsocgfec', 'xjscwwacvabcvuphjxia'];
const DEFAULT_PUBLIC_SUPABASE_URL = 'https://cdhegveheydnzrxwoewi.supabase.co';
const DEFAULT_PUBLIC_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNkaGVndmVoZXlkbnpyeHdvZXdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3Njg3MDQsImV4cCI6MjExMTM0NDcwNH0.9uxsK4YrBSFsD3dvpWJQrb9uzQGq-0a32w7CaRrhF-M';

const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
const isRetiredUrl = RETIRED_SUPABASE_REFS.some((ref) => rawSupabaseUrl.includes(ref));
const SUPABASE_URL =
  /^https?:\/\//i.test(rawSupabaseUrl) && !isRetiredUrl
    ? rawSupabaseUrl
    : DEFAULT_PUBLIC_SUPABASE_URL;

const rawSupabaseKey = (process.env.SUPABASE_KEY || '').trim();
const isRetiredKey =
  !rawSupabaseKey ||
  rawSupabaseKey.startsWith('your_') ||
  RETIRED_SUPABASE_REFS.some((ref) => rawSupabaseKey.includes(ref)) ||
  rawSupabaseKey.includes('1pqgGTnDfizNsLXj2zB9fUgDZxkrsklQxzibWoYUBcc') ||
  rawSupabaseKey.includes('X1es8vUPJeR5tMHI7v5-HfjgZAsk_Xwe2pAEJHbQHYI') ||
  isRetiredUrl;
const SUPABASE_KEY = isRetiredKey ? DEFAULT_PUBLIC_SUPABASE_ANON_KEY : rawSupabaseKey;

import { normalizeModelMessages } from './messages';
import type { ModelMessage } from 'ai';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ============================================================================
// SUPABASE CIRCUIT BREAKER & PERSISTENT LOCAL FALLBACK STORE
// Guarantees 0ms read/write chat persistence even when Supabase is restricted
// (e.g. exceed_egress_quota) or unreachable, and prevents repeated slow timeouts.
// ============================================================================
const LOCAL_MESSAGES_STORE_PATH = path.resolve(process.cwd(), '.windface-messages-store.json');
const DASHBOARD_STORE_PATH = path.resolve(process.cwd(), '.windface-dashboard-store.json');

interface LocalMessageRow {
  id: number;
  chat_id: number;
  role: string;
  content: any;
  created_at: string;
}

interface LocalUserRow {
  chat_id: number;
  sandbox_id: string | null;
  created_at: string;
}

interface PersistedLocalSupabaseStore {
  nextId: number;
  users: Record<string, LocalUserRow>;
  messagesByChatId: Record<string, LocalMessageRow[]>;
}

let supabaseCircuitOpenUntil = 0;
let lastSupabaseCircuitLogAt = 0;
let cachedPrimaryChatId: number | null = null;

export function isSupabaseCircuitOpen(): boolean {
  return Date.now() < supabaseCircuitOpenUntil;
}

let cachedSupabaseHealth: { summary: string; checkedAt: number } | null = null;

export async function getSupabaseHealthSummary(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedSupabaseHealth && Date.now() - cachedSupabaseHealth.checkedAt < 15_000) {
    return cachedSupabaseHealth.summary;
  }
  const host = (() => {
    try {
      return new URL(SUPABASE_URL).hostname;
    } catch {
      return SUPABASE_URL;
    }
  })();
  let summary = '';
  try {
    const { error } = await Promise.race([
      supabase.from('telegram_users').select('chat_id').limit(1),
      new Promise<{ error: any }>((resolve) =>
        setTimeout(() => resolve({ error: { message: 'timeout' } }), 3500)
      ),
    ]);
    if (!error) {
      summary = `CONNECTED (${host})`;
    } else {
      const code = String(error?.code || '');
      const msg = String(error?.message || error || '');
      if (code === 'PGRST205' || msg.includes('Could not find the table')) {
        summary = `MISSING_TABLES (${host} - run supabase_migration.sql)`;
      } else {
        summary = `ERROR (${host}: ${(code || msg).slice(0, 80)})`;
      }
    }
  } catch (err: any) {
    summary = `ERROR (${host}: ${String(err?.message || err).slice(0, 80)})`;
  }
  cachedSupabaseHealth = { summary, checkedAt: Date.now() };
  return summary;
}

function recordSupabaseError(context: string, err: any): void {
  const code = String(err?.code || '');
  const msg = String(err?.message || err?.details || JSON.stringify(err || '') || '');
  const isMissingSchemaTable = code === 'PGRST205' || msg.includes('Could not find the table');
  const isQuotaOrRestriction =
    msg.includes('exceed_egress_quota') ||
    msg.includes('restricted') ||
    msg.includes('fetch failed') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('ETIMEDOUT');

  if (isMissingSchemaTable) {
    // Brief 30s backoff so the app automatically starts syncing right after supabase_migration.sql is run
    supabaseCircuitOpenUntil = Date.now() + 30 * 1000;
    if (Date.now() - lastSupabaseCircuitLogAt > 60_000) {
      lastSupabaseCircuitLogAt = Date.now();
      console.warn(
        `[Supabase Fallback] Required tables are not created yet (${msg.slice(0, 120)}). Run supabase_migration.sql in Supabase SQL Editor; using local store in the meantime.`
      );
    }
  } else if (isQuotaOrRestriction) {
    // Open circuit breaker for 5 minutes so we don't stall every request on a restricted Supabase project
    supabaseCircuitOpenUntil = Date.now() + 5 * 60 * 1000;
    if (Date.now() - lastSupabaseCircuitLogAt > 60_000) {
      lastSupabaseCircuitLogAt = Date.now();
      console.warn(
        `[Supabase Fallback] Supabase project is restricted/unreachable (${msg.slice(0, 120)}). Using fast local persistence store.`
      );
    }
  } else {
    console.error(`[Supabase] ${context}:`, err);
  }
}

const localStore: PersistedLocalSupabaseStore = {
  nextId: 1000,
  users: {},
  messagesByChatId: {},
};

let saveLocalStoreTimer: NodeJS.Timeout | null = null;

function flushLocalStoreToDiskSync(): void {
  try {
    fs.writeFileSync(LOCAL_MESSAGES_STORE_PATH, JSON.stringify(localStore), 'utf-8');
  } catch (err) {
    console.warn('[Supabase Fallback] Failed to write local messages store:', err);
  }
}

function scheduleLocalStoreSave(): void {
  if (saveLocalStoreTimer) return;
  saveLocalStoreTimer = setTimeout(() => {
    saveLocalStoreTimer = null;
    flushLocalStoreToDiskSync();
  }, 120);
}

function seedLocalStoreFromDashboardStoreIfNeeded(): void {
  try {
    if (!fs.existsSync(DASHBOARD_STORE_PATH)) return;
    const rawDash = JSON.parse(fs.readFileSync(DASHBOARD_STORE_PATH, 'utf-8'));
    const threads = Array.isArray(rawDash?.chatThreads) ? rawDash.chatThreads : [];
    const richEvents = Array.isArray(rawDash?.richEvents) ? rawDash.richEvents : [];
    let seededAny = false;

    for (const thread of threads) {
      const cid = Number(thread?.chatId);
      if (!cid || cid <= 0) continue;
      const existingMsgs = localStore.messagesByChatId[String(cid)] || [];
      if (existingMsgs.length > 0) continue;

      const threadEvents = richEvents
        .filter((e: any) => Number(e?.chatId) === cid)
        .sort((a: any, b: any) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());

      const hasTitle = thread.title && thread.title !== 'New Conversation';
      const hasPreview = thread.preview && thread.preview !== 'Ask Windface any task...';
      if (!hasTitle && !hasPreview && threadEvents.length === 0) continue;

      const reconstructed: LocalMessageRow[] = [];
      const baseTimeMs = thread.createdAt ? new Date(thread.createdAt).getTime() : Date.now() - 3600_000;

      // 1. Initial user prompt inferred from thread title
      if (hasTitle) {
        reconstructed.push({
          id: localStore.nextId++,
          chat_id: cid,
          role: 'user',
          content: thread.title,
          created_at: new Date(baseTimeMs).toISOString(),
        });
      }

      // 2. Reconstruct rich events (photos, UPI QR cards, status updates) as assistant messages
      for (let i = 0; i < threadEvents.length; i++) {
        const ev = threadEvents[i];
        const evIso = ev.createdAt || new Date(baseTimeMs + (i + 1) * 5000).toISOString();
        if (ev.type === 'upi_qr' && ev.imageDataUrl) {
          reconstructed.push({
            id: localStore.nextId++,
            chat_id: cid,
            role: 'assistant',
            content: [
              {
                type: 'assistant_upi_qr',
                imageDataUrl: ev.imageDataUrl,
                caption: ev.caption || 'UPI Payment QR',
                upiUri: ev.upiUri || '',
                payUrl: ev.payUrl || '',
                gpayUrl: ev.gpayUrl || '',
                phonepeUrl: ev.phonepeUrl || '',
                paytmUrl: ev.paytmUrl || '',
                payeeName: ev.payeeName || '',
                payeeVpa: ev.payeeVpa || '',
                amount: ev.amount || '',
              },
            ],
            created_at: evIso,
          });
        } else if (ev.type === 'photo' && ev.imageDataUrl) {
          const parts: any[] = [
            {
              type: 'assistant_image',
              dataUrl: ev.imageDataUrl,
              fileName: 'screenshot.jpg',
              caption: ev.caption || '',
            },
          ];
          if (ev.caption) {
            parts.unshift({ type: 'text', text: ev.caption });
          }
          reconstructed.push({
            id: localStore.nextId++,
            chat_id: cid,
            role: 'assistant',
            content: parts,
            created_at: evIso,
          });
        } else if (ev.type === 'status' && ev.text) {
          reconstructed.push({
            id: localStore.nextId++,
            chat_id: cid,
            role: 'assistant',
            content: ev.text,
            created_at: evIso,
          });
        }
      }

      // 3. Final assistant summary if preview exists and isn't already the last message
      if (hasPreview) {
        const lastMsg = reconstructed[reconstructed.length - 1];
        const lastTxt = typeof lastMsg?.content === 'string' ? lastMsg.content : '';
        if (!lastTxt || !lastTxt.includes(thread.preview.slice(0, 30))) {
          reconstructed.push({
            id: localStore.nextId++,
            chat_id: cid,
            role: 'assistant',
            content: thread.preview,
            created_at: thread.updatedAt || new Date().toISOString(),
          });
        }
      }

      if (reconstructed.length > 0) {
        localStore.messagesByChatId[String(cid)] = reconstructed;
        if (!localStore.users[String(cid)]) {
          localStore.users[String(cid)] = {
            chat_id: cid,
            sandbox_id: null,
            created_at: thread.createdAt || new Date().toISOString(),
          };
        }
        seededAny = true;
      }
    }

    if (seededAny) {
      flushLocalStoreToDiskSync();
    }
  } catch (err) {
    console.warn('[Supabase Fallback] Seed from dashboard store warning:', err);
  }
}

(function initLocalSupabaseStore() {
  try {
    if (fs.existsSync(LOCAL_MESSAGES_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_MESSAGES_STORE_PATH, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.nextId === 'number' && parsed.nextId > localStore.nextId) {
          localStore.nextId = parsed.nextId;
        }
        if (parsed.users && typeof parsed.users === 'object') {
          localStore.users = parsed.users;
        }
        if (parsed.messagesByChatId && typeof parsed.messagesByChatId === 'object') {
          localStore.messagesByChatId = parsed.messagesByChatId;
        }
      }
    }
  } catch {}
  seedLocalStoreFromDashboardStoreIfNeeded();
})();

function getLocalMessagesForChat(chatId: number): LocalMessageRow[] {
  return localStore.messagesByChatId[String(chatId)] || [];
}

function appendLocalMessage(chatId: number, role: string, content: any): LocalMessageRow {
  const key = String(chatId);
  if (!localStore.messagesByChatId[key]) {
    localStore.messagesByChatId[key] = [];
  }
  if (!localStore.users[key]) {
    localStore.users[key] = {
      chat_id: chatId,
      sandbox_id: null,
      created_at: new Date().toISOString(),
    };
  }
  const row: LocalMessageRow = {
    id: localStore.nextId++,
    chat_id: chatId,
    role,
    content,
    created_at: new Date().toISOString(),
  };
  localStore.messagesByChatId[key].push(row);
  if (localStore.messagesByChatId[key].length > 350) {
    localStore.messagesByChatId[key] = localStore.messagesByChatId[key].slice(-350);
  }
  scheduleLocalStoreSave();
  return row;
}

export async function getSession(chatId: number): Promise<string | null> {
  const localSandbox = localStore.users[String(chatId)]?.sandbox_id || null;
  if (isSupabaseCircuitOpen()) {
    return localSandbox;
  }
  try {
    const { data, error } = await supabase
      .from('telegram_users')
      .select('sandbox_id')
      .eq('chat_id', chatId)
      .maybeSingle();

    if (error) {
      recordSupabaseError('Error getting session', error);
      return localSandbox;
    }
    const resolved = data?.sandbox_id || localSandbox;
    if (resolved) {
      localStore.users[String(chatId)] = {
        chat_id: chatId,
        sandbox_id: resolved,
        created_at: localStore.users[String(chatId)]?.created_at || new Date().toISOString(),
      };
    }
    return resolved;
  } catch (err) {
    recordSupabaseError('getSession exception', err);
    return localSandbox;
  }
}

const contextSnapshotCacheByChatId = new Map<
  number,
  {
    fetchedAt: number;
    snapshot: {
      activeChatId: number;
      totalMessageCount?: number;
      users: Array<{ chat_id: number; sandbox_id: string | null; created_at?: string }>;
      messages: Array<{ id?: number | string; chat_id: number; role: string; content: any; created_at?: string }>;
    };
  }
>();

export function invalidateSupabaseContextCache(chatId?: number): void {
  if (chatId && Number(chatId) > 0) {
    contextSnapshotCacheByChatId.delete(Number(chatId));
  } else {
    contextSnapshotCacheByChatId.clear();
  }
}

export async function createSession(chatId: number, sandboxId: string): Promise<void> {
  localStore.users[String(chatId)] = {
    chat_id: chatId,
    sandbox_id: sandboxId,
    created_at: localStore.users[String(chatId)]?.created_at || new Date().toISOString(),
  };
  scheduleLocalStoreSave();
  invalidateSupabaseContextCache(chatId);

  if (isSupabaseCircuitOpen()) return;
  try {
    const { error } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: chatId, sandbox_id: sandboxId }, { onConflict: 'chat_id' });

    if (error) {
      recordSupabaseError('Error creating session in telegram_users', error);
    }
  } catch (err) {
    recordSupabaseError('createSession exception', err);
  }
}

export async function clearSandboxSession(chatId: number): Promise<void> {
  if (localStore.users[String(chatId)]) {
    localStore.users[String(chatId)].sandbox_id = null;
    scheduleLocalStoreSave();
  }
  invalidateSupabaseContextCache(chatId);
  if (isSupabaseCircuitOpen()) return;
  try {
    await supabase.from('telegram_users').update({ sandbox_id: null }).eq('chat_id', chatId);
  } catch (err) {
    recordSupabaseError('clearSandboxSession exception', err);
  }
}

function sortMessagesDeterministically<T extends { id?: number | string; created_at?: string }>(
  chronologicalRows: T[]
): T[] {
  return chronologicalRows.slice().sort((a, b) => {
    const tA = a?.created_at ? new Date(a.created_at).getTime() : 0;
    const tB = b?.created_at ? new Date(b.created_at).getTime() : 0;
    if (tA > 0 && tB > 0 && Math.abs(tA - tB) > 5) {
      return tA - tB;
    }
    const idA = a?.id !== undefined && a?.id !== null ? Number(a.id) : NaN;
    const idB = b?.id !== undefined && b?.id !== null ? Number(b.id) : NaN;
    if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) {
      return idA - idB;
    }
    return tA - tB;
  });
}

export async function getMessages(chatId: number): Promise<ModelMessage[]> {
  if (chatId <= 0) return [];
  const localRows = getLocalMessagesForChat(chatId);
  if (isSupabaseCircuitOpen()) {
    return normalizeModelMessages(sortMessagesDeterministically(localRows));
  }
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, role, content, created_at')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      recordSupabaseError('Error retrieving messages', error);
      return normalizeModelMessages(sortMessagesDeterministically(localRows));
    }
    const remoteRows = (data || []).slice().reverse();
    if (remoteRows.length > 0) {
      localStore.messagesByChatId[String(chatId)] = remoteRows as LocalMessageRow[];
      scheduleLocalStoreSave();
      return normalizeModelMessages(sortMessagesDeterministically(remoteRows));
    }
    return normalizeModelMessages(sortMessagesDeterministically(localRows));
  } catch (err) {
    recordSupabaseError('getMessages exception', err);
    return normalizeModelMessages(sortMessagesDeterministically(localRows));
  }
}

const chatSaveQueues = new Map<number, Promise<void>>();
const ensuredUserChatIds = new Set<number>();

export async function saveMessage(chatId: number, role: string, content: any): Promise<void> {
  if (chatId <= 0) return;

  const MAX_SAVED_TOOL_CHARS = 15000;
  const clampSavedText = (s: string): string =>
    s.length > MAX_SAVED_TOOL_CHARS
      ? `${s.slice(0, MAX_SAVED_TOOL_CHARS)}\n...[truncated tool output from ${s.length} chars]`
      : s;

  let cleanContent = content;
  if (Array.isArray(content)) {
    cleanContent = content
      .filter((c: any) => c && c.type !== 'image')
      .map((c: any) => {
        if (c && c.type === 'tool-result') {
          if (!c.output || typeof c.output !== 'object' || !c.output.type) {
            const val =
              c.output !== undefined
                ? c.output
                : c.result !== undefined
                ? c.result
                : c.error !== undefined
                ? c.error
                : '';
            return {
              type: 'tool-result',
              toolCallId: c.toolCallId,
              toolName: c.toolName,
              output:
                typeof val === 'string'
                  ? { type: 'text', value: clampSavedText(val) }
                  : { type: 'json', value: val !== undefined ? val : null },
            };
          } else if (c.output.type === 'text') {
            return {
              ...c,
              output: { type: 'text', value: clampSavedText(String(c.output.value ?? '')) },
            };
          }
        }
        return c;
      });
  }

  // 1. Always append to local in-memory + disk store IMMEDIATELY (0ms latency)
  appendLocalMessage(chatId, role, cleanContent);
  invalidateSupabaseContextCache(chatId);

  // 2. If Supabase circuit breaker is open, return immediately without network delay
  if (isSupabaseCircuitOpen()) {
    return;
  }

  const prevPromise = chatSaveQueues.get(chatId) || Promise.resolve();
  const nextPromise = prevPromise
    .catch(() => {})
    .then(async () => {
      if (isSupabaseCircuitOpen()) return;
      try {
        if (!ensuredUserChatIds.has(chatId)) {
          const { error: uErr } = await supabase
            .from('telegram_users')
            .upsert({ chat_id: chatId }, { onConflict: 'chat_id', ignoreDuplicates: true });
          if (uErr) {
            recordSupabaseError('Error upserting telegram_users', uErr);
            if (isSupabaseCircuitOpen()) return;
          } else {
            ensuredUserChatIds.add(chatId);
          }
        }

        const { error } = await supabase
          .from('telegram_messages')
          .insert({ chat_id: chatId, role, content: cleanContent });

        if (error) {
          recordSupabaseError('Failed to insert message', error);
        }
        invalidateSupabaseContextCache(chatId);
      } catch (err) {
        recordSupabaseError('saveMessage exception', err);
      }
    });

  chatSaveQueues.set(chatId, nextPromise);
  return nextPromise;
}

export async function resetSession(chatId: number): Promise<void> {
  delete localStore.messagesByChatId[String(chatId)];
  delete localStore.users[String(chatId)];
  scheduleLocalStoreSave();
  invalidateSupabaseContextCache(chatId);
  ensuredUserChatIds.delete(chatId);
  if (isSupabaseCircuitOpen()) return;
  try {
    await supabase.from('telegram_messages').delete().eq('chat_id', chatId);
    await supabase.from('telegram_users').delete().eq('chat_id', chatId);
  } catch (err) {
    recordSupabaseError('resetSession exception', err);
  }
}

export const MEMORY_STORAGE_CHAT_ID = 999998;
export const MEMORY_STORAGE_ROLE = 'agent_memory';

export const CONVERSATIONS_STORAGE_CHAT_ID = 999997;
export const CONVERSATIONS_STORAGE_ROLE = 'conversation_thread';

export const WEBSITE_LOGINS_STORAGE_CHAT_ID = 999996;
export const WEBSITE_LOGINS_STORAGE_ROLE = 'website_login_cred';

export const NUDGES_STORAGE_CHAT_ID = 999995;
export const NUDGES_STORAGE_ROLE = 'agent_nudge';

export const MASCOT_STORAGE_CHAT_ID = 999994;
export const MASCOT_STORAGE_ROLE = 'dashboard_mascot';

export interface SupabaseDashboardMascotRecord {
  id: string;
  name: string;
  updatedAt: string;
}

export interface SupabaseNudgeRecord {
  id: string;
  title: string;
  instruction: string;
  nudgeType?: 'recurring' | 'one_time';
  frequency: 'daily' | 'weekly' | '3x_daily' | 'weekdays' | 'once';
  daysOfWeek?: number[];
  timesOfDay: string[];
  scheduledAt?: string;
  scheduledDateLabel?: string;
  category: string;
  status: 'active' | 'paused' | 'completed';
  completedAt?: string;
  lastRunAt?: string;
  lastRunDateKey?: string;
  lastRunSummary?: string;
  runCount?: number;
  createdBy?: 'user' | 'agent';
  createdAt: string;
  updatedAt: string;
}

export interface SupabaseConversationRecord {
  chatId: number;
  title: string;
  customTitle?: boolean;
  aiGeneratedTitle?: boolean;
  preview: string;
  tag: string;
  pinned?: boolean;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  richEvents?: any[];
}

export interface SupabaseWebsiteLoginRecord {
  domain: string;
  siteName: string;
  category?: string;
  authMethod: 'password' | 'otp_only' | 'session';
  loginUrl?: string;
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  accountName?: string;
  userId?: string;
  notes?: string;
  autoRelogin?: boolean;
  loginStatus?: 'logged_in' | 'logged_out' | 'revoked';
  updatedAt: string;
}

let dedicatedConversationsTableState: 'unknown' | 'available' | 'unavailable' = 'unknown';
let dedicatedWebsiteLoginsTableState: 'unknown' | 'available' | 'unavailable' = 'unknown';

export async function getPrimaryChatId(): Promise<number> {
  if (cachedPrimaryChatId && cachedPrimaryChatId > 0) {
    return cachedPrimaryChatId;
  }
  const localChatIds = Object.keys(localStore.messagesByChatId)
    .map((k) => Number(k))
    .filter((id) => id > 0 && id < 999990);
  if (isSupabaseCircuitOpen()) {
    cachedPrimaryChatId = localChatIds[0] || 6101507807;
    return cachedPrimaryChatId;
  }
  try {
    const { data: msgRow, error: msgErr } = await supabase
      .from('telegram_messages')
      .select('chat_id')
      .neq('chat_id', 999999)
      .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .neq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .neq('chat_id', MASCOT_STORAGE_CHAT_ID)
      .neq('role', MEMORY_STORAGE_ROLE)
      .neq('role', CONVERSATIONS_STORAGE_ROLE)
      .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .neq('role', NUDGES_STORAGE_ROLE)
      .neq('role', MASCOT_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (msgErr) {
      recordSupabaseError('getPrimaryChatId msgRow error', msgErr);
      cachedPrimaryChatId = localChatIds[0] || 6101507807;
      return cachedPrimaryChatId;
    }
    if (msgRow?.chat_id && Number(msgRow.chat_id) > 0) {
      cachedPrimaryChatId = Number(msgRow.chat_id);
      return cachedPrimaryChatId;
    }

    const { data: userRow, error: uErr } = await supabase
      .from('telegram_users')
      .select('chat_id')
      .neq('chat_id', 999999)
      .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .neq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .neq('chat_id', MASCOT_STORAGE_CHAT_ID)
      .limit(1)
      .maybeSingle();
    if (uErr) {
      recordSupabaseError('getPrimaryChatId userRow error', uErr);
    } else if (userRow?.chat_id && Number(userRow.chat_id) > 0) {
      cachedPrimaryChatId = Number(userRow.chat_id);
      return cachedPrimaryChatId;
    }
  } catch (err) {
    recordSupabaseError('getPrimaryChatId exception', err);
  }
  cachedPrimaryChatId = localChatIds[0] || 6101507807;
  return cachedPrimaryChatId;
}

export async function getSupabaseContextSnapshot(chatId?: number): Promise<{
  activeChatId: number;
  totalMessageCount?: number;
  users: Array<{ chat_id: number; sandbox_id: string | null; created_at?: string }>;
  messages: Array<{ id?: number | string; chat_id: number; role: string; content: any; created_at?: string }>;
}> {
  const resolvedChatId = chatId && chatId > 0 ? chatId : await getPrimaryChatId();
  const buildLocalSnapshot = () => {
    const localMsgs = sortMessagesDeterministically(getLocalMessagesForChat(resolvedChatId));
    const localUsers = Object.values(localStore.users);
    return {
      activeChatId: resolvedChatId,
      totalMessageCount: localMsgs.length,
      users: localUsers,
      messages: localMsgs,
    };
  };

  if (isSupabaseCircuitOpen()) {
    return buildLocalSnapshot();
  }

  try {
    const pendingSave = chatSaveQueues.get(resolvedChatId);
    if (pendingSave) {
      await Promise.race([pendingSave.catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
    } else {
      const cached = contextSnapshotCacheByChatId.get(resolvedChatId);
      if (cached && Date.now() - cached.fetchedAt < 45000) {
        return cached.snapshot;
      }
    }

    if (isSupabaseCircuitOpen()) {
      return buildLocalSnapshot();
    }

    const [usersRes, msgsRes] = await Promise.all([
      supabase
        .from('telegram_users')
        .select('*')
        .neq('chat_id', 999999)
        .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
        .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
        .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
        .neq('chat_id', NUDGES_STORAGE_CHAT_ID)
        .neq('chat_id', MASCOT_STORAGE_CHAT_ID),
      supabase
        .from('telegram_messages')
        .select('*', { count: 'exact' })
        .eq('chat_id', resolvedChatId)
        .neq('role', MEMORY_STORAGE_ROLE)
        .neq('role', CONVERSATIONS_STORAGE_ROLE)
        .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
        .neq('role', NUDGES_STORAGE_ROLE)
        .neq('role', MASCOT_STORAGE_ROLE)
        .order('created_at', { ascending: false })
        .limit(150),
    ]);

    if (usersRes.error || msgsRes.error) {
      recordSupabaseError('getSupabaseContextSnapshot query error', usersRes.error || msgsRes.error);
      return buildLocalSnapshot();
    }

    const remoteMessages = sortMessagesDeterministically(
      ((msgsRes.data || []) as any[]).slice().reverse()
    );
    const localMessages = getLocalMessagesForChat(resolvedChatId);
    const effectiveMessages = remoteMessages.length >= localMessages.length ? remoteMessages : localMessages;
    if (remoteMessages.length > 0 && remoteMessages.length >= localMessages.length) {
      localStore.messagesByChatId[String(resolvedChatId)] = remoteMessages as LocalMessageRow[];
      scheduleLocalStoreSave();
    }

    const snapshot = {
      activeChatId: resolvedChatId,
      totalMessageCount:
        typeof msgsRes.count === 'number' && msgsRes.count > effectiveMessages.length
          ? msgsRes.count
          : effectiveMessages.length,
      users: ((usersRes.data || []) as any[]).length > 0 ? ((usersRes.data || []) as any[]) : Object.values(localStore.users),
      messages: effectiveMessages,
    };
    contextSnapshotCacheByChatId.set(resolvedChatId, {
      fetchedAt: Date.now(),
      snapshot,
    });
    return snapshot;
  } catch (err) {
    recordSupabaseError('getSupabaseContextSnapshot exception', err);
    return buildLocalSnapshot();
  }
}

export async function fetchConversationsFromSupabase(): Promise<SupabaseConversationRecord[]> {
  if (isSupabaseCircuitOpen()) return [];
  const byChatId = new Map<number, SupabaseConversationRecord>();

  // 1. Try dedicated windface_conversations table first if not known unavailable
  if (dedicatedConversationsTableState !== 'unavailable') {
    try {
      const { data, error } = await supabase
        .from('windface_conversations')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100);
      if (error) {
        recordSupabaseError('fetchConversationsFromSupabase windface_conversations', error);
        if (isSupabaseCircuitOpen()) return [];
        if (
          error.code === '42P01' ||
          String(error.message || '').includes('does not exist') ||
          String(error.message || '').includes('schema cache')
        ) {
          dedicatedConversationsTableState = 'unavailable';
        }
      } else if (Array.isArray(data)) {
        dedicatedConversationsTableState = 'available';
        for (const row of data) {
          const cid = Number(row.chat_id);
          if (!cid || cid <= 0) continue;
          byChatId.set(cid, {
            chatId: cid,
            title: String(row.title || 'New Conversation'),
            customTitle: Boolean(row.custom_title),
            aiGeneratedTitle: Boolean(row.ai_generated_title),
            preview: String(row.preview || 'Ask Windface any task...'),
            tag: String(row.tag || 'General'),
            pinned: Boolean(row.pinned),
            messageCount: Number(row.message_count || 0),
            createdAt: row.created_at || new Date().toISOString(),
            updatedAt: row.updated_at || new Date().toISOString(),
            richEvents: Array.isArray(row.rich_events) ? row.rich_events : [],
          });
        }
      }
    } catch {
      dedicatedConversationsTableState = 'unavailable';
    }
  }

  if (isSupabaseCircuitOpen()) return Array.from(byChatId.values());

  // 2. Also load from telegram_messages (CONVERSATIONS_STORAGE_CHAT_ID)
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) {
      recordSupabaseError('fetchConversationsFromSupabase telegram_messages', error);
      return Array.from(byChatId.values());
    }
    if (Array.isArray(data)) {
      for (const row of data) {
        const rec = row?.content;
        const cid = Number(rec?.chatId);
        if (!cid || cid <= 0 || byChatId.has(cid)) continue;
        byChatId.set(cid, {
          chatId: cid,
          title: String(rec.title || 'New Conversation'),
          customTitle: Boolean(rec.customTitle),
          aiGeneratedTitle: Boolean(rec.aiGeneratedTitle),
          preview: String(rec.preview || 'Ask Windface any task...'),
          tag: String(rec.tag || 'General'),
          pinned: Boolean(rec.pinned),
          messageCount: Number(rec.messageCount || 0),
          createdAt: rec.createdAt || row.created_at || new Date().toISOString(),
          updatedAt: rec.updatedAt || row.created_at || new Date().toISOString(),
          richEvents: Array.isArray(rec.richEvents) ? rec.richEvents : [],
        });
      }
    }
  } catch (err) {
    recordSupabaseError('fetchConversationsFromSupabase warning', err);
  }

  return Array.from(byChatId.values());
}

export async function saveConversationToSupabase(record: SupabaseConversationRecord): Promise<boolean> {
  if (!record || !record.chatId || Number(record.chatId) <= 0) return false;
  if (isSupabaseCircuitOpen()) return true;
  const cid = Number(record.chatId);
  const boundedRichEvents = Array.isArray(record.richEvents) ? record.richEvents.slice(-10) : [];
  const normalizedRecord: SupabaseConversationRecord = {
    chatId: cid,
    title: String(record.title || 'New Conversation').trim(),
    customTitle: Boolean(record.customTitle),
    aiGeneratedTitle: Boolean(record.aiGeneratedTitle),
    preview: String(record.preview || 'Ask Windface any task...').trim(),
    tag: String(record.tag || 'General').trim(),
    pinned: Boolean(record.pinned),
    messageCount: Number(record.messageCount || 0),
    createdAt: record.createdAt || new Date().toISOString(),
    updatedAt: record.updatedAt || new Date().toISOString(),
    richEvents: boundedRichEvents,
  };

  try {
    const { error: uErr } = await supabase.from('telegram_users').upsert(
      [
        { chat_id: cid },
        { chat_id: CONVERSATIONS_STORAGE_CHAT_ID },
      ],
      { onConflict: 'chat_id', ignoreDuplicates: true }
    );
    if (uErr) {
      recordSupabaseError('saveConversationToSupabase upsert users', uErr);
      if (isSupabaseCircuitOpen()) return false;
    } else {
      ensuredUserChatIds.add(cid);
    }

    if (dedicatedConversationsTableState !== 'unavailable') {
      try {
        const { error: tblErr } = await supabase.from('windface_conversations').upsert(
          {
            chat_id: cid,
            title: normalizedRecord.title,
            custom_title: normalizedRecord.customTitle,
            ai_generated_title: normalizedRecord.aiGeneratedTitle,
            preview: normalizedRecord.preview,
            tag: normalizedRecord.tag,
            pinned: normalizedRecord.pinned,
            message_count: normalizedRecord.messageCount,
            rich_events: boundedRichEvents,
            created_at: normalizedRecord.createdAt,
            updated_at: normalizedRecord.updatedAt,
          },
          { onConflict: 'chat_id' }
        );
        if (!tblErr) {
          dedicatedConversationsTableState = 'available';
        } else if (
          tblErr.code === '42P01' ||
          String(tblErr.message || '').includes('does not exist') ||
          String(tblErr.message || '').includes('schema cache')
        ) {
          dedicatedConversationsTableState = 'unavailable';
        } else {
          recordSupabaseError('saveConversationToSupabase windface_conversations', tblErr);
          if (isSupabaseCircuitOpen()) return false;
        }
      } catch {
        dedicatedConversationsTableState = 'unavailable';
      }
    }

    const { data: existingRows, error: selErr } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE);

    if (selErr) {
      recordSupabaseError('saveConversationToSupabase select', selErr);
      return false;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => Number(r?.content?.chatId) === cid)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: CONVERSATIONS_STORAGE_CHAT_ID,
      role: CONVERSATIONS_STORAGE_ROLE,
      content: normalizedRecord,
    });

    if (error) {
      recordSupabaseError('Error saving conversation metadata', error);
      return false;
    }
    return true;
  } catch (err) {
    recordSupabaseError('saveConversationToSupabase exception', err);
    return false;
  }
}

export async function deleteConversationFromSupabase(chatId: number): Promise<boolean> {
  if (!chatId || Number(chatId) <= 0) return false;
  const cid = Number(chatId);
  await clearChatHistoryFromSupabase(cid);
  if (isSupabaseCircuitOpen()) return true;
  try {
    if (dedicatedConversationsTableState !== 'unavailable') {
      try {
        await supabase.from('windface_conversations').delete().eq('chat_id', cid);
      } catch {}
    }

    const { data: existingRows, error } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE);

    if (error) {
      recordSupabaseError('deleteConversationFromSupabase select', error);
      return true;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => Number(r?.content?.chatId) === cid)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    recordSupabaseError('deleteConversationFromSupabase exception', err);
    return false;
  }
}

export async function fetchAgentMemoryFromSupabase(): Promise<{ content: string; updatedAt: string } | null> {
  if (isSupabaseCircuitOpen()) return null;
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .eq('role', MEMORY_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      recordSupabaseError('Error fetching agent memory', error);
      return null;
    }
    if (!data) return null;

    const raw = data.content;
    if (typeof raw === 'string') {
      return {
        content: raw,
        updatedAt: data.created_at || new Date().toISOString(),
      };
    }
    if (raw && typeof raw === 'object' && typeof (raw as any).text === 'string') {
      return {
        content: (raw as any).text,
        updatedAt: (raw as any).updatedAt || data.created_at || new Date().toISOString(),
      };
    }
    return null;
  } catch (err) {
    recordSupabaseError('fetchAgentMemoryFromSupabase exception', err);
    return null;
  }
}

export async function saveAgentMemoryToSupabase(content: string, updatedAt?: string): Promise<boolean> {
  if (isSupabaseCircuitOpen()) return true;
  const ts = updatedAt || new Date().toISOString();
  try {
    const { error: uErr } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: MEMORY_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });
    if (uErr) {
      recordSupabaseError('saveAgentMemoryToSupabase upsert user', uErr);
      if (isSupabaseCircuitOpen()) return false;
    }

    await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .eq('role', MEMORY_STORAGE_ROLE);

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: MEMORY_STORAGE_CHAT_ID,
      role: MEMORY_STORAGE_ROLE,
      content: { text: content, updatedAt: ts },
    });

    if (error) {
      recordSupabaseError('Error saving agent memory', error);
      return false;
    }
    return true;
  } catch (err) {
    recordSupabaseError('saveAgentMemoryToSupabase exception', err);
    return false;
  }
}

export async function clearAgentMemoryFromSupabase(): Promise<boolean> {
  if (isSupabaseCircuitOpen()) return true;
  try {
    await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .eq('role', MEMORY_STORAGE_ROLE);
    return true;
  } catch (err) {
    recordSupabaseError('clearAgentMemoryFromSupabase exception', err);
    return false;
  }
}

export async function clearChatHistoryFromSupabase(chatId: number): Promise<boolean> {
  delete localStore.messagesByChatId[String(chatId)];
  scheduleLocalStoreSave();
  invalidateSupabaseContextCache(chatId);
  if (isSupabaseCircuitOpen()) return true;
  try {
    const { error } = await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', chatId)
      .neq('role', MEMORY_STORAGE_ROLE)
      .neq('role', CONVERSATIONS_STORAGE_ROLE)
      .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .neq('role', NUDGES_STORAGE_ROLE)
      .neq('role', MASCOT_STORAGE_ROLE);
    if (error) {
      recordSupabaseError('clearChatHistoryFromSupabase error', error);
    }
    return true;
  } catch (err) {
    recordSupabaseError('clearChatHistoryFromSupabase exception', err);
    return false;
  }
}

export async function fetchWebsiteLoginsFromSupabase(): Promise<SupabaseWebsiteLoginRecord[]> {
  if (isSupabaseCircuitOpen()) return [];
  const byDomain = new Map<string, SupabaseWebsiteLoginRecord>();

  if (dedicatedWebsiteLoginsTableState !== 'unavailable') {
    try {
      const { data, error } = await supabase
        .from('windface_website_logins')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(200);

      if (error) {
        recordSupabaseError('fetchWebsiteLoginsFromSupabase table', error);
        if (isSupabaseCircuitOpen()) return [];
        if (
          error.code === '42P01' ||
          String(error.message || '').includes('does not exist') ||
          String(error.message || '').includes('schema cache')
        ) {
          dedicatedWebsiteLoginsTableState = 'unavailable';
        }
      } else if (Array.isArray(data)) {
        dedicatedWebsiteLoginsTableState = 'available';
        for (const row of data) {
          const dom = String(row.domain || '').trim().toLowerCase();
          if (!dom) continue;
          byDomain.set(dom, {
            domain: dom,
            siteName: String(row.site_name || dom),
            category: row.category ? String(row.category) : undefined,
            authMethod:
              row.auth_method === 'otp_only' || row.auth_method === 'session'
                ? row.auth_method
                : 'password',
            loginUrl: row.login_url ? String(row.login_url) : undefined,
            username: row.username ? String(row.username) : undefined,
            email: row.email ? String(row.email) : undefined,
            phone: row.phone ? String(row.phone) : undefined,
            password: row.password ? String(row.password) : undefined,
            accountName: row.account_name ? String(row.account_name) : undefined,
            userId: row.user_id ? String(row.user_id) : undefined,
            notes: row.notes ? String(row.notes) : undefined,
            autoRelogin: row.auto_relogin !== false,
            loginStatus:
              row.login_status === 'revoked' || row.login_status === 'logged_out'
                ? row.login_status
                : 'logged_in',
            updatedAt: row.updated_at || new Date().toISOString(),
          });
        }
      }
    } catch {
      dedicatedWebsiteLoginsTableState = 'unavailable';
    }
  }

  if (isSupabaseCircuitOpen()) return Array.from(byDomain.values());

  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      recordSupabaseError('fetchWebsiteLoginsFromSupabase telegram_messages', error);
      return Array.from(byDomain.values());
    }
    if (Array.isArray(data)) {
      for (const row of data) {
        const rec = row?.content;
        const dom = String(rec?.domain || '').trim().toLowerCase();
        if (!dom || byDomain.has(dom)) continue;
        byDomain.set(dom, {
          domain: dom,
          siteName: String(rec.siteName || dom),
          category: rec.category ? String(rec.category) : undefined,
          authMethod:
            rec.authMethod === 'otp_only' || rec.authMethod === 'session'
              ? rec.authMethod
              : 'password',
          loginUrl: rec.loginUrl ? String(rec.loginUrl) : undefined,
          username: rec.username ? String(rec.username) : undefined,
          email: rec.email ? String(rec.email) : undefined,
          phone: rec.phone ? String(rec.phone) : undefined,
          password: rec.password ? String(rec.password) : undefined,
          accountName: rec.accountName ? String(rec.accountName) : undefined,
          userId: rec.userId ? String(rec.userId) : undefined,
          notes: rec.notes ? String(rec.notes) : undefined,
          autoRelogin: rec.autoRelogin !== false,
          loginStatus:
            rec.loginStatus === 'revoked' || rec.loginStatus === 'logged_out'
              ? rec.loginStatus
              : 'logged_in',
          updatedAt: rec.updatedAt || row.created_at || new Date().toISOString(),
        });
      }
    }
  } catch (err) {
    recordSupabaseError('fetchWebsiteLoginsFromSupabase warning', err);
  }

  return Array.from(byDomain.values());
}

export async function saveWebsiteLoginToSupabase(record: SupabaseWebsiteLoginRecord): Promise<boolean> {
  const dom = String(record?.domain || '').trim().toLowerCase();
  if (!dom) return false;
  if (isSupabaseCircuitOpen()) return true;

  const normalized: SupabaseWebsiteLoginRecord = {
    domain: dom,
    siteName: String(record.siteName || dom).trim(),
    category: record.category ? String(record.category).trim() : 'Website Login',
    authMethod:
      record.authMethod === 'otp_only' || record.authMethod === 'session'
        ? record.authMethod
        : 'password',
    loginUrl: record.loginUrl ? String(record.loginUrl).trim() : undefined,
    username: record.username ? String(record.username).trim() : undefined,
    email: record.email ? String(record.email).trim() : undefined,
    phone: record.phone ? String(record.phone).trim() : undefined,
    password:
      record.authMethod === 'otp_only'
        ? undefined
        : record.password
        ? String(record.password)
        : undefined,
    accountName: record.accountName ? String(record.accountName).trim() : undefined,
    userId: record.userId ? String(record.userId).trim() : undefined,
    notes: record.notes ? String(record.notes).trim() : undefined,
    autoRelogin: record.autoRelogin !== false,
    loginStatus: record.loginStatus || 'logged_in',
    updatedAt: record.updatedAt || new Date().toISOString(),
  };

  try {
    const { error: uErr } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: WEBSITE_LOGINS_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });
    if (uErr) {
      recordSupabaseError('saveWebsiteLoginToSupabase upsert user', uErr);
      if (isSupabaseCircuitOpen()) return false;
    }

    if (dedicatedWebsiteLoginsTableState !== 'unavailable') {
      try {
        const { error: tblErr } = await supabase.from('windface_website_logins').upsert(
          {
            domain: normalized.domain,
            site_name: normalized.siteName,
            category: normalized.category || 'Website Login',
            auth_method: normalized.authMethod,
            login_url: normalized.loginUrl || null,
            username: normalized.username || null,
            email: normalized.email || null,
            phone: normalized.phone || null,
            password: normalized.password || null,
            account_name: normalized.accountName || null,
            user_id: normalized.userId || null,
            notes: normalized.notes || null,
            auto_relogin: normalized.autoRelogin !== false,
            login_status: normalized.loginStatus || 'logged_in',
            updated_at: normalized.updatedAt,
          },
          { onConflict: 'domain' }
        );
        if (!tblErr) {
          dedicatedWebsiteLoginsTableState = 'available';
        } else if (
          tblErr.code === '42P01' ||
          String(tblErr.message || '').includes('does not exist') ||
          String(tblErr.message || '').includes('schema cache')
        ) {
          dedicatedWebsiteLoginsTableState = 'unavailable';
        }
      } catch {
        dedicatedWebsiteLoginsTableState = 'unavailable';
      }
    }

    const { data: existingRows, error: selErr } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE);
    if (selErr) {
      recordSupabaseError('saveWebsiteLoginToSupabase select', selErr);
      return false;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.domain || '').trim().toLowerCase() === dom)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: WEBSITE_LOGINS_STORAGE_CHAT_ID,
      role: WEBSITE_LOGINS_STORAGE_ROLE,
      content: normalized,
    });

    if (error) {
      recordSupabaseError('Error saving website login credential', error);
      return false;
    }
    return true;
  } catch (err) {
    recordSupabaseError('saveWebsiteLoginToSupabase exception', err);
    return false;
  }
}

export async function deleteWebsiteLoginFromSupabase(domain: string): Promise<boolean> {
  const dom = String(domain || '').trim().toLowerCase();
  if (!dom) return false;
  if (isSupabaseCircuitOpen()) return true;
  try {
    if (dedicatedWebsiteLoginsTableState !== 'unavailable') {
      try {
        await supabase.from('windface_website_logins').delete().eq('domain', dom);
      } catch {}
    }

    const { data: existingRows, error } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE);

    if (error) {
      recordSupabaseError('deleteWebsiteLoginFromSupabase select', error);
      return false;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.domain || '').trim().toLowerCase() === dom)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    recordSupabaseError('deleteWebsiteLoginFromSupabase exception', err);
    return false;
  }
}

export async function fetchNudgesFromSupabase(): Promise<SupabaseNudgeRecord[]> {
  if (isSupabaseCircuitOpen()) return [];
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      recordSupabaseError('Error fetching nudges', error);
      return [];
    }

    const nudgesById = new Map<string, SupabaseNudgeRecord>();
    for (const row of data || []) {
      const rec = row?.content;
      if (rec && typeof rec === 'object' && rec.id && !nudgesById.has(rec.id)) {
        const freq =
          rec.frequency === 'weekly' ||
          rec.frequency === '3x_daily' ||
          rec.frequency === 'weekdays' ||
          rec.frequency === 'once'
            ? rec.frequency
            : 'daily';
        const nudgeType =
          rec.nudgeType === 'one_time' || freq === 'once' || Boolean(rec.scheduledAt)
            ? 'one_time'
            : 'recurring';
        nudgesById.set(String(rec.id), {
          id: String(rec.id),
          title: String(rec.title || 'Daily Task').trim(),
          instruction: String(rec.instruction || '').trim(),
          nudgeType,
          frequency: nudgeType === 'one_time' ? 'once' : freq,
          daysOfWeek: Array.isArray(rec.daysOfWeek)
            ? rec.daysOfWeek.map((d: any) => Number(d)).filter((d: number) => d >= 0 && d <= 6)
            : undefined,
          timesOfDay:
            Array.isArray(rec.timesOfDay) && rec.timesOfDay.length > 0
              ? rec.timesOfDay.map((t: any) => String(t).trim())
              : ['09:00'],
          scheduledAt: rec.scheduledAt ? String(rec.scheduledAt) : undefined,
          scheduledDateLabel: rec.scheduledDateLabel ? String(rec.scheduledDateLabel) : undefined,
          category: String(rec.category || 'Daily Routine').trim(),
          status:
            rec.status === 'completed'
              ? 'completed'
              : rec.status === 'paused'
              ? 'paused'
              : 'active',
          completedAt: rec.completedAt ? String(rec.completedAt) : undefined,
          lastRunAt: rec.lastRunAt ? String(rec.lastRunAt) : undefined,
          lastRunDateKey: rec.lastRunDateKey ? String(rec.lastRunDateKey) : undefined,
          lastRunSummary: rec.lastRunSummary ? String(rec.lastRunSummary) : undefined,
          runCount: Number(rec.runCount || 0),
          createdBy: rec.createdBy === 'agent' ? 'agent' : 'user',
          createdAt: rec.createdAt || row.created_at || new Date().toISOString(),
          updatedAt: rec.updatedAt || row.created_at || new Date().toISOString(),
        });
      }
    }
    return Array.from(nudgesById.values());
  } catch (err) {
    recordSupabaseError('fetchNudgesFromSupabase exception', err);
    return [];
  }
}

export async function saveNudgeToSupabase(nudge: SupabaseNudgeRecord): Promise<boolean> {
  if (!nudge || !nudge.id) return false;
  if (isSupabaseCircuitOpen()) return true;
  try {
    const { error: uErr } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: NUDGES_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });
    if (uErr) {
      recordSupabaseError('saveNudgeToSupabase upsert user', uErr);
      if (isSupabaseCircuitOpen()) return false;
    }

    const { data: existingRows, error: selErr } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE);
    if (selErr) {
      recordSupabaseError('saveNudgeToSupabase select', selErr);
      return false;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.id || '') === String(nudge.id))
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: NUDGES_STORAGE_CHAT_ID,
      role: NUDGES_STORAGE_ROLE,
      content: nudge,
    });

    if (error) {
      recordSupabaseError('Error saving nudge', error);
      return false;
    }
    return true;
  } catch (err) {
    recordSupabaseError('saveNudgeToSupabase exception', err);
    return false;
  }
}

export async function deleteNudgeFromSupabase(nudgeId: string): Promise<boolean> {
  if (!nudgeId) return false;
  if (isSupabaseCircuitOpen()) return true;
  try {
    const { data: existingRows, error } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE);

    if (error) {
      recordSupabaseError('deleteNudgeFromSupabase select', error);
      return false;
    }

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.id || '') === String(nudgeId))
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    recordSupabaseError('deleteNudgeFromSupabase exception', err);
    return false;
  }
}

export async function fetchDashboardMascotFromSupabase(): Promise<SupabaseDashboardMascotRecord | null> {
  if (isSupabaseCircuitOpen()) return null;
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', MASCOT_STORAGE_CHAT_ID)
      .eq('role', MASCOT_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      recordSupabaseError('Error fetching dashboard mascot', error);
      return null;
    }
    if (!data || !data.content || typeof data.content !== 'object') {
      return null;
    }
    const raw = data.content as any;
    const id = String(raw.id || '').trim().toLowerCase();
    const name = String(raw.name || '').trim();
    if (!id || !name) return null;
    return {
      id,
      name,
      updatedAt: String(raw.updatedAt || data.created_at || new Date().toISOString()),
    };
  } catch (err) {
    recordSupabaseError('fetchDashboardMascotFromSupabase exception', err);
    return null;
  }
}

export async function saveDashboardMascotToSupabase(
  record: SupabaseDashboardMascotRecord
): Promise<boolean> {
  if (!record || !record.id || !record.name) return false;
  if (isSupabaseCircuitOpen()) return false;
  const payload: SupabaseDashboardMascotRecord = {
    id: String(record.id).trim().toLowerCase(),
    name: String(record.name).trim().slice(0, 32),
    updatedAt: record.updatedAt || new Date().toISOString(),
  };
  try {
    const { error: uErr } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: MASCOT_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });
    if (uErr) {
      recordSupabaseError('saveDashboardMascotToSupabase upsert user', uErr);
      if (isSupabaseCircuitOpen()) return false;
    }

    await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', MASCOT_STORAGE_CHAT_ID)
      .eq('role', MASCOT_STORAGE_ROLE);

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: MASCOT_STORAGE_CHAT_ID,
      role: MASCOT_STORAGE_ROLE,
      content: payload,
    });

    if (error) {
      recordSupabaseError('Error saving dashboard mascot', error);
      return false;
    }
    return true;
  } catch (err) {
    recordSupabaseError('saveDashboardMascotToSupabase exception', err);
    return false;
  }
}



