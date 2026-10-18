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

export async function createSession(chatId: number, sandboxId: string): Promise<void> {
  try {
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
    await supabase.from('telegram_users').update({ sandbox_id: null }).eq('chat_id', chatId);
  } catch (err) {
    console.error('[Supabase] clearSandboxSession exception:', err);
  }
}

export async function getMessages(chatId: number): Promise<ModelMessage[]> {
  if (chatId <= 0) return [];
  try {
    const { data, error } = await supabase
      .from('telegram_messages')
      .select('role, content')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[Supabase] Error retrieving messages:', error);
      return [];
    }
    return normalizeModelMessages(data || []);
  } catch (err) {
    console.error('[Supabase] getMessages exception:', err);
    return [];
  }
}

export async function saveMessage(chatId: number, role: string, content: any): Promise<void> {
  if (chatId <= 0) return;
  try {
    // Ensure telegram_users row exists to satisfy foreign key constraint
    await supabase
      .from('telegram_users')
      .upsert({ chat_id: chatId }, { onConflict: 'chat_id', ignoreDuplicates: true });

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
                output: typeof val === 'string' ? { type: 'text', value: val } : { type: 'json', value: val !== undefined ? val : null },
              };
            } else if (c.output.type === 'text' && typeof c.output.value !== 'string') {
              return {
                ...c,
                output: { type: 'text', value: String(c.output.value ?? '') }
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
      console.error('[Supabase] Failed to insert message:', error);
    }
  } catch (err) {
    console.error('[Supabase] saveMessage exception:', err);
  }
}

export async function resetSession(chatId: number): Promise<void> {
  try {
    await supabase.from('telegram_messages').delete().eq('chat_id', chatId);
    await supabase.from('telegram_users').delete().eq('chat_id', chatId);
  } catch (err) {
    console.error('[Supabase] resetSession exception:', err);
  }
}
