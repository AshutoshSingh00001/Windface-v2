import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_URL = /^https?:\/\//i.test(rawSupabaseUrl)
  ? rawSupabaseUrl
  : 'https://yypetxdjvwmelsocgfec.supabase.co';
const rawSupabaseKey = (process.env.SUPABASE_KEY || '').trim();
const SUPABASE_KEY =
  rawSupabaseKey && !rawSupabaseKey.startsWith('your_')
    ? rawSupabaseKey
    : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cGV0eGRqdndtZWxzb2NnZmVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyNzUwMjIsImV4cCI6MjEwNjg1MTAyMn0.1pqgGTnDfizNsLXj2zB9fUgDZxkrsklQxzibWoYUBcc';

import { normalizeModelMessages } from './messages';
import type { ModelMessage } from 'ai';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function getSession(chatId: number): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('telegram_users')
      .select('sandbox_id')
      .eq('chat_id', chatId)
      .maybeSingle();

    if (error) {
      console.error('[Supabase] Error getting session:', error);
      return null;
    }
    return data?.sandbox_id || null;
  } catch (err) {
    console.error('[Supabase] getSession exception:', err);
    return null;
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
  try {
    invalidateSupabaseContextCache(chatId);
    const { error } = await supabase
      .from('telegram_users')
      .upsert({ chat_id: chatId, sandbox_id: sandboxId }, { onConflict: 'chat_id' });

    if (error) {
      console.error('[Supabase] Error creating session in telegram_users:', error);
    }
  } catch (err) {
    console.error('[Supabase] createSession exception:', err);
  }
}

export async function clearSandboxSession(chatId: number): Promise<void> {
  try {
    invalidateSupabaseContextCache(chatId);
    await supabase.from('telegram_users').update({ sandbox_id: null }).eq('chat_id', chatId);
  } catch (err) {
    console.error('[Supabase] clearSandboxSession exception:', err);
  }
}

function sortMessagesDeterministically<T extends { id?: number | string; created_at?: string }>(
  chronologicalRows: T[]
): T[] {
  return chronologicalRows.slice().sort((a, b) => {
    const idA = a?.id !== undefined && a?.id !== null ? Number(a.id) : NaN;
    const idB = b?.id !== undefined && b?.id !== null ? Number(b.id) : NaN;
    if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) {
      return idA - idB;
    }
    const tA = a?.created_at ? new Date(a.created_at).getTime() : 0;
    const tB = b?.created_at ? new Date(b.created_at).getTime() : 0;
    if (tA !== tB) {
      return tA - tB;
    }
    return 0;
  });
}

export async function getMessages(chatId: number): Promise<ModelMessage[]> {
  if (chatId <= 0) return [];
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, role, content, created_at')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('[Supabase] Error retrieving messages:', error);
      return [];
    }
    const chronological = sortMessagesDeterministically((data || []).slice().reverse());
    return normalizeModelMessages(chronological);
  } catch (err) {
    console.error('[Supabase] getMessages exception:', err);
    return [];
  }
}

const chatSaveQueues = new Map<number, Promise<void>>();
const ensuredUserChatIds = new Set<number>();

export async function saveMessage(chatId: number, role: string, content: any): Promise<void> {
  if (chatId <= 0) return;
  invalidateSupabaseContextCache(chatId);

  const prevPromise = chatSaveQueues.get(chatId) || Promise.resolve();
  const nextPromise = prevPromise
    .catch(() => {})
    .then(async () => {
      try {
        invalidateSupabaseContextCache(chatId);
        // Ensure telegram_users row exists to satisfy foreign key constraint
        if (!ensuredUserChatIds.has(chatId)) {
          await supabase
            .from('telegram_users')
            .upsert({ chat_id: chatId }, { onConflict: 'chat_id', ignoreDuplicates: true });
          ensuredUserChatIds.add(chatId);
        }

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

        const { error } = await supabase
          .from('telegram_messages')
          .insert({ chat_id: chatId, role, content: cleanContent });

        if (error) {
          // If foreign key failed because telegram_users row was deleted, re-upsert and retry once
          ensuredUserChatIds.delete(chatId);
          await supabase
            .from('telegram_users')
            .upsert({ chat_id: chatId }, { onConflict: 'chat_id', ignoreDuplicates: true });
          const retry = await supabase
            .from('telegram_messages')
            .insert({ chat_id: chatId, role, content: cleanContent });
          if (retry.error) {
            // If payload was too large due to an inline base64 dataUrl, strip oversized dataUrl and retry so the message never disappears
            if (Array.isArray(cleanContent)) {
              const slimContent = cleanContent.map((part: any) => {
                if (part && typeof part === 'object' && typeof part.dataUrl === 'string' && part.dataUrl.length > 200_000) {
                  return {
                    ...part,
                    dataUrl: typeof part.url === 'string' && part.url.startsWith('/api/uploads/') ? part.url : '',
                  };
                }
                return part;
              });
              const slimRetry = await supabase
                .from('telegram_messages')
                .insert({ chat_id: chatId, role, content: slimContent });
              if (slimRetry.error) {
                console.error('[Supabase] Failed to insert message:', slimRetry.error);
              } else {
                ensuredUserChatIds.add(chatId);
              }
            } else {
              console.error('[Supabase] Failed to insert message:', retry.error);
            }
          } else {
            ensuredUserChatIds.add(chatId);
          }
        }
        invalidateSupabaseContextCache(chatId);
      } catch (err) {
        console.error('[Supabase] saveMessage exception:', err);
      }
    });

  chatSaveQueues.set(chatId, nextPromise);
  return nextPromise;
}

export async function resetSession(chatId: number): Promise<void> {
  try {
    invalidateSupabaseContextCache(chatId);
    ensuredUserChatIds.delete(chatId);
    await supabase.from('telegram_messages').delete().eq('chat_id', chatId);
    await supabase.from('telegram_users').delete().eq('chat_id', chatId);
  } catch (err) {
    console.error('[Supabase] resetSession exception:', err);
  }
}

export const VAULT_STORAGE_CHAT_ID = 999999;
export const VAULT_STORAGE_ROLE = 'vault_card';

export const MEMORY_STORAGE_CHAT_ID = 999998;
export const MEMORY_STORAGE_ROLE = 'agent_memory';

export const CONVERSATIONS_STORAGE_CHAT_ID = 999997;
export const CONVERSATIONS_STORAGE_ROLE = 'conversation_thread';

export const WEBSITE_LOGINS_STORAGE_CHAT_ID = 999996;
export const WEBSITE_LOGINS_STORAGE_ROLE = 'website_login_cred';

export const NUDGES_STORAGE_CHAT_ID = 999995;
export const NUDGES_STORAGE_ROLE = 'agent_nudge';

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
  try {
    const { data: msgRow } = await supabase
      .from('telegram_messages')
      .select('chat_id')
      .neq('chat_id', VAULT_STORAGE_CHAT_ID)
      .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .neq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .neq('role', VAULT_STORAGE_ROLE)
      .neq('role', MEMORY_STORAGE_ROLE)
      .neq('role', CONVERSATIONS_STORAGE_ROLE)
      .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .neq('role', NUDGES_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (msgRow?.chat_id && Number(msgRow.chat_id) > 0) {
      return Number(msgRow.chat_id);
    }

    const { data: userRow } = await supabase
      .from('telegram_users')
      .select('chat_id')
      .neq('chat_id', VAULT_STORAGE_CHAT_ID)
      .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .neq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .limit(1)
      .maybeSingle();
    if (userRow?.chat_id && Number(userRow.chat_id) > 0) {
      return Number(userRow.chat_id);
    }
  } catch (err) {
    console.error('[Supabase] getPrimaryChatId exception:', err);
  }
  return 6101507807;
}

export async function getSupabaseContextSnapshot(chatId?: number): Promise<{
  activeChatId: number;
  totalMessageCount?: number;
  users: Array<{ chat_id: number; sandbox_id: string | null; created_at?: string }>;
  messages: Array<{ id?: number | string; chat_id: number; role: string; content: any; created_at?: string }>;
}> {
  const resolvedChatId = chatId && chatId > 0 ? chatId : await getPrimaryChatId();
  try {
    // Wait for any in-flight message saves for this chatId before reading snapshot
    const pendingSave = chatSaveQueues.get(resolvedChatId);
    if (pendingSave) {
      await Promise.race([pendingSave.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    } else {
      const cached = contextSnapshotCacheByChatId.get(resolvedChatId);
      if (cached && Date.now() - cached.fetchedAt < 15000) {
        return cached.snapshot;
      }
    }

    const [usersRes, msgsRes] = await Promise.all([
      supabase
        .from('telegram_users')
        .select('*')
        .neq('chat_id', VAULT_STORAGE_CHAT_ID)
        .neq('chat_id', MEMORY_STORAGE_CHAT_ID)
        .neq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
        .neq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
        .neq('chat_id', NUDGES_STORAGE_CHAT_ID),
      supabase
        .from('telegram_messages')
        .select('*', { count: 'exact' })
        .eq('chat_id', resolvedChatId)
        .neq('role', VAULT_STORAGE_ROLE)
        .neq('role', MEMORY_STORAGE_ROLE)
        .neq('role', CONVERSATIONS_STORAGE_ROLE)
        .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
        .neq('role', NUDGES_STORAGE_ROLE)
        .order('created_at', { ascending: false })
        .limit(300),
    ]);

    const chronologicalMessages = sortMessagesDeterministically(
      ((msgsRes.data || []) as any[]).slice().reverse()
    );

    const snapshot = {
      activeChatId: resolvedChatId,
      totalMessageCount: typeof msgsRes.count === 'number' ? msgsRes.count : chronologicalMessages.length,
      users: (usersRes.data || []) as any[],
      messages: chronologicalMessages,
    };
    contextSnapshotCacheByChatId.set(resolvedChatId, {
      fetchedAt: Date.now(),
      snapshot,
    });
    return snapshot;
  } catch (err) {
    console.error('[Supabase] getSupabaseContextSnapshot exception:', err);
    return {
      activeChatId: resolvedChatId,
      totalMessageCount: 0,
      users: [],
      messages: [],
    };
  }
}

export async function fetchConversationsFromSupabase(): Promise<SupabaseConversationRecord[]> {
  const byChatId = new Map<number, SupabaseConversationRecord>();

  // 1. Try dedicated windface_conversations table first if not known unavailable
  if (dedicatedConversationsTableState !== 'unavailable') {
    try {
      const { data, error } = await supabase
        .from('windface_conversations')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100);
      if (!error && Array.isArray(data)) {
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
      } else if (error && (error.code === '42P01' || String(error.message || '').includes('does not exist') || String(error.message || '').includes('schema cache'))) {
        dedicatedConversationsTableState = 'unavailable';
      }
    } catch {
      dedicatedConversationsTableState = 'unavailable';
    }
  }

  // 2. Also load from telegram_messages (CONVERSATIONS_STORAGE_CHAT_ID)
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(150);

    if (!error && Array.isArray(data)) {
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
    console.warn('[Supabase Conversations] fetchConversationsFromSupabase warning:', err);
  }

  return Array.from(byChatId.values());
}

export async function saveConversationToSupabase(record: SupabaseConversationRecord): Promise<boolean> {
  if (!record || !record.chatId || Number(record.chatId) <= 0) return false;
  const cid = Number(record.chatId);
  const boundedRichEvents = Array.isArray(record.richEvents) ? record.richEvents.slice(-20) : [];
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
    // Ensure both the conversation's own chat_id and the metadata storage chat_id exist in telegram_users
    await supabase.from('telegram_users').upsert(
      [
        { chat_id: cid },
        { chat_id: CONVERSATIONS_STORAGE_CHAT_ID },
      ],
      { onConflict: 'chat_id', ignoreDuplicates: true }
    );
    ensuredUserChatIds.add(cid);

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
        }
      } catch {
        dedicatedConversationsTableState = 'unavailable';
      }
    }

    // Remove previous metadata rows for this chatId in CONVERSATIONS_STORAGE_CHAT_ID
    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE);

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
      console.error('[Supabase Conversations] Error saving conversation metadata:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase Conversations] saveConversationToSupabase exception:', err);
    return false;
  }
}

export async function deleteConversationFromSupabase(chatId: number): Promise<boolean> {
  if (!chatId || Number(chatId) <= 0) return false;
  const cid = Number(chatId);
  try {
    if (dedicatedConversationsTableState !== 'unavailable') {
      try {
        await supabase.from('windface_conversations').delete().eq('chat_id', cid);
      } catch {}
    }

    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', CONVERSATIONS_STORAGE_CHAT_ID)
      .eq('role', CONVERSATIONS_STORAGE_ROLE);

    const matchingIds = (existingRows || [])
      .filter((r: any) => Number(r?.content?.chatId) === cid)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }

    await clearChatHistoryFromSupabase(cid);
    return true;
  } catch (err) {
    console.error('[Supabase Conversations] deleteConversationFromSupabase exception:', err);
    return false;
  }
}

export async function fetchAgentMemoryFromSupabase(): Promise<{ content: string; updatedAt: string } | null> {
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
      console.error('[Supabase Memory] Error fetching agent memory:', error);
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
    console.error('[Supabase Memory] fetchAgentMemoryFromSupabase exception:', err);
    return null;
  }
}

export async function saveAgentMemoryToSupabase(content: string, updatedAt?: string): Promise<boolean> {
  const ts = updatedAt || new Date().toISOString();
  try {
    await supabase
      .from('telegram_users')
      .upsert({ chat_id: MEMORY_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });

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
      console.error('[Supabase Memory] Error saving agent memory:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase Memory] saveAgentMemoryToSupabase exception:', err);
    return false;
  }
}

export async function clearAgentMemoryFromSupabase(): Promise<boolean> {
  try {
    await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', MEMORY_STORAGE_CHAT_ID)
      .eq('role', MEMORY_STORAGE_ROLE);
    return true;
  } catch (err) {
    console.error('[Supabase Memory] clearAgentMemoryFromSupabase exception:', err);
    return false;
  }
}

export async function clearChatHistoryFromSupabase(chatId: number): Promise<boolean> {
  try {
    invalidateSupabaseContextCache(chatId);
    await supabase
      .from('telegram_messages')
      .delete()
      .eq('chat_id', chatId)
      .neq('role', VAULT_STORAGE_ROLE)
      .neq('role', MEMORY_STORAGE_ROLE)
      .neq('role', CONVERSATIONS_STORAGE_ROLE)
      .neq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .neq('role', NUDGES_STORAGE_ROLE);
    return true;
  } catch (err) {
    console.error('[Supabase] clearChatHistoryFromSupabase exception:', err);
    return false;
  }
}

export async function fetchVaultCardsFromSupabase(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', VAULT_STORAGE_CHAT_ID)
      .eq('role', VAULT_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('[Supabase Vault] Error fetching vault cards:', error);
      return [];
    }

    const cardsById = new Map<string, any>();
    for (const row of data || []) {
      const card = row?.content;
      if (card && typeof card === 'object' && card.id) {
        if (!cardsById.has(card.id)) {
          cardsById.set(card.id, {
            ...card,
            supabaseRowId: row.id,
          });
        }
      }
    }
    return Array.from(cardsById.values());
  } catch (err) {
    console.error('[Supabase Vault] fetchVaultCardsFromSupabase exception:', err);
    return [];
  }
}

export async function saveVaultCardToSupabase(card: any): Promise<boolean> {
  if (!card || !card.id) return false;
  try {
    await supabase
      .from('telegram_users')
      .upsert({ chat_id: VAULT_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });

    // Remove any older duplicate rows for this card.id in Supabase
    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', VAULT_STORAGE_CHAT_ID)
      .eq('role', VAULT_STORAGE_ROLE);

    const matchingIds = (existingRows || [])
      .filter((r: any) => r?.content?.id === card.id)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }

    const { error } = await supabase.from('telegram_messages').insert({
      chat_id: VAULT_STORAGE_CHAT_ID,
      role: VAULT_STORAGE_ROLE,
      content: card,
    });

    if (error) {
      console.error('[Supabase Vault] Error saving vault card:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase Vault] saveVaultCardToSupabase exception:', err);
    return false;
  }
}

export async function deleteVaultCardFromSupabase(cardId: string): Promise<boolean> {
  if (!cardId) return false;
  try {
    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', VAULT_STORAGE_CHAT_ID)
      .eq('role', VAULT_STORAGE_ROLE);

    const matchingIds = (existingRows || [])
      .filter((r: any) => r?.content?.id === cardId)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    console.error('[Supabase Vault] deleteVaultCardFromSupabase exception:', err);
    return false;
  }
}

export async function fetchWebsiteLoginsFromSupabase(): Promise<SupabaseWebsiteLoginRecord[]> {
  const byDomain = new Map<string, SupabaseWebsiteLoginRecord>();

  // 1. Try dedicated windface_website_logins table first if not known unavailable
  if (dedicatedWebsiteLoginsTableState !== 'unavailable') {
    try {
      const { data, error } = await supabase
        .from('windface_website_logins')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(200);

      if (!error && Array.isArray(data)) {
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
      } else if (
        error &&
        (error.code === '42P01' ||
          String(error.message || '').includes('does not exist') ||
          String(error.message || '').includes('schema cache'))
      ) {
        dedicatedWebsiteLoginsTableState = 'unavailable';
      }
    } catch {
      dedicatedWebsiteLoginsTableState = 'unavailable';
    }
  }

  // 2. Also load from telegram_messages (WEBSITE_LOGINS_STORAGE_CHAT_ID)
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && Array.isArray(data)) {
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
    console.warn('[Supabase Website Logins] fetchWebsiteLoginsFromSupabase warning:', err);
  }

  return Array.from(byDomain.values());
}

export async function saveWebsiteLoginToSupabase(record: SupabaseWebsiteLoginRecord): Promise<boolean> {
  const dom = String(record?.domain || '').trim().toLowerCase();
  if (!dom) return false;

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
    await supabase
      .from('telegram_users')
      .upsert({ chat_id: WEBSITE_LOGINS_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });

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

    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE);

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
      console.error('[Supabase Website Logins] Error saving website login credential:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase Website Logins] saveWebsiteLoginToSupabase exception:', err);
    return false;
  }
}

export async function deleteWebsiteLoginFromSupabase(domain: string): Promise<boolean> {
  const dom = String(domain || '').trim().toLowerCase();
  if (!dom) return false;
  try {
    if (dedicatedWebsiteLoginsTableState !== 'unavailable') {
      try {
        await supabase.from('windface_website_logins').delete().eq('domain', dom);
      } catch {}
    }

    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', WEBSITE_LOGINS_STORAGE_CHAT_ID)
      .eq('role', WEBSITE_LOGINS_STORAGE_ROLE);

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.domain || '').trim().toLowerCase() === dom)
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    console.error('[Supabase Website Logins] deleteWebsiteLoginFromSupabase exception:', err);
    return false;
  }
}

export async function fetchNudgesFromSupabase(): Promise<SupabaseNudgeRecord[]> {
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('id, content, created_at')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('[Supabase Nudges] Error fetching nudges:', error);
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
    console.error('[Supabase Nudges] fetchNudgesFromSupabase exception:', err);
    return [];
  }
}

export async function saveNudgeToSupabase(nudge: SupabaseNudgeRecord): Promise<boolean> {
  if (!nudge || !nudge.id) return false;
  try {
    await supabase
      .from('telegram_users')
      .upsert({ chat_id: NUDGES_STORAGE_CHAT_ID }, { onConflict: 'chat_id', ignoreDuplicates: true });

    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE);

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
      console.error('[Supabase Nudges] Error saving nudge:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase Nudges] saveNudgeToSupabase exception:', err);
    return false;
  }
}

export async function deleteNudgeFromSupabase(nudgeId: string): Promise<boolean> {
  if (!nudgeId) return false;
  try {
    const { data: existingRows } = await supabase
      .from('telegram_messages')
      .select('id, content')
      .eq('chat_id', NUDGES_STORAGE_CHAT_ID)
      .eq('role', NUDGES_STORAGE_ROLE);

    const matchingIds = (existingRows || [])
      .filter((r: any) => String(r?.content?.id || '') === String(nudgeId))
      .map((r: any) => r.id);

    if (matchingIds.length > 0) {
      await supabase.from('telegram_messages').delete().in('id', matchingIds);
    }
    return true;
  } catch (err) {
    console.error('[Supabase Nudges] deleteNudgeFromSupabase exception:', err);
    return false;
  }
}

