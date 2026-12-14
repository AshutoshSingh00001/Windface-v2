-- ============================================================================
-- Windface Supabase Schema Migration (Full Fresh Project Setup)
-- ============================================================================
-- Run this SQL once in your Supabase SQL Editor to create all tables used by Windface.

CREATE TABLE IF NOT EXISTS public.telegram_users (
  chat_id BIGINT PRIMARY KEY,
  sandbox_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.telegram_messages (
  id BIGSERIAL PRIMARY KEY,
  chat_id BIGINT NOT NULL REFERENCES public.telegram_users(chat_id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.windface_conversations (
  chat_id BIGINT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  custom_title BOOLEAN NOT NULL DEFAULT FALSE,
  ai_generated_title BOOLEAN NOT NULL DEFAULT FALSE,
  preview TEXT NOT NULL DEFAULT 'Ask Windface any task...',
  tag TEXT NOT NULL DEFAULT 'General',
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  message_count INTEGER NOT NULL DEFAULT 0,
  rich_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_windface_conversations_updated_at
  ON public.windface_conversations (pinned DESC, updated_at DESC);

-- Ensure deterministic ordering index on telegram_messages per conversation
CREATE INDEX IF NOT EXISTS idx_telegram_messages_chat_id_seq
  ON public.telegram_messages (chat_id, created_at ASC, id ASC);

-- Dedicated table for storing fixed website login credentials (excluding ephemeral OTPs)
CREATE TABLE IF NOT EXISTS public.windface_website_logins (
  domain TEXT PRIMARY KEY,
  site_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Website Login',
  auth_method TEXT NOT NULL DEFAULT 'password',
  login_url TEXT,
  username TEXT,
  email TEXT,
  phone TEXT,
  password TEXT,
  account_name TEXT,
  user_id TEXT,
  notes TEXT,
  auto_relogin BOOLEAN NOT NULL DEFAULT TRUE,
  login_status TEXT NOT NULL DEFAULT 'logged_in',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_windface_website_logins_updated_at
  ON public.windface_website_logins (updated_at DESC);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.telegram_users, public.telegram_messages, public.windface_conversations, public.windface_website_logins TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';

