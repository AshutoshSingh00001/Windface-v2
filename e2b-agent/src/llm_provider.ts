import { GoogleGenAI } from '@google/genai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createAnthropic } from '@ai-sdk/anthropic';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

function isPlaceholderApiKey(val?: string): boolean {
  const clean = String(val || '').trim();
  return !clean || /^__AISTUDIO_/i.test(clean) || /^your_/i.test(clean);
}

// Ensure local .env files populate GEMINI_API_KEY / GEMINI_MODEL when unset or placeholder,
// without overwriting real production env vars or unrelated keys like BOT_STOPPED.
for (const rel of ['.env', '../.env', 'e2b-agent/.env']) {
  const full = path.resolve(process.cwd(), rel);
  if (fs.existsSync(full)) {
    try {
      const parsed = dotenv.parse(fs.readFileSync(full, 'utf8'));
      if (isPlaceholderApiKey(process.env.GEMINI_API_KEY) && !isPlaceholderApiKey(parsed.GEMINI_API_KEY)) {
        process.env.GEMINI_API_KEY = parsed.GEMINI_API_KEY.trim();
      }
      if (!process.env.GEMINI_MODEL && parsed.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = parsed.GEMINI_MODEL.trim();
      }
    } catch {}
  }
}

export const ANTIGRAVITY_PROXY_ORIGIN = (
  process.env.ANTIGRAVITY_PROXY_URL || 'https://antigravity-claude-proxy-6.onrender.com'
).replace(/\/+$/, '');

export function getGeminiApiKey(): string {
  const primary = (process.env.GEMINI_API_KEY || '').trim();
  if (!isPlaceholderApiKey(primary)) return primary;
  const secondary = (process.env.GOOGLE_GENERATIVE_AI_API_KEY || '').trim();
  if (!isPlaceholderApiKey(secondary)) return secondary;
  return '';
}

export function hasGeminiApiKey(): boolean {
  return getGeminiApiKey().length > 0;
}

/**
 * Shared server-side @google/genai client (initialized lazily when GEMINI_API_KEY is present).
 */
let cachedGenAiClient: GoogleGenAI | null = null;
let cachedGenAiKey = '';

export function getGoogleGenAIClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!cachedGenAiClient || cachedGenAiKey !== apiKey) {
    cachedGenAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedGenAiKey = apiKey;
  }
  return cachedGenAiClient;
}

let cachedGoogleProvider: ReturnType<typeof createGoogleGenerativeAI> | null = null;
let cachedGoogleProviderKey = '';

function getGoogleProvider() {
  const apiKey = getGeminiApiKey();
  if (!cachedGoogleProvider || cachedGoogleProviderKey !== apiKey) {
    cachedGoogleProvider = createGoogleGenerativeAI({
      apiKey,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    });
    cachedGoogleProviderKey = apiKey;
  }
  return cachedGoogleProvider;
}

function getAntigravityAnthropicProvider() {
  return createAnthropic({
    baseURL: `${ANTIGRAVITY_PROXY_ORIGIN}/v1`,
    apiKey: process.env.ANTHROPIC_API_KEY || 'dummy-key',
  });
}

/**
 * Maps proxy-style aliases (e.g. gemini-4-hydrogen-medium) to official Gemini API model IDs.
 */
function normalizeDirectGeminiModelId(raw: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return 'gemini-4-hydrogen';
  if (/^gemini-4-hydrogen(?:-(?:low|medium|high|xhigh))?$/i.test(clean)) {
    return 'gemini-4-hydrogen';
  }
  if (/^gemini-4-neon(?:-(?:low|medium|high|xhigh))?$/i.test(clean)) {
    return 'gemini-4-neon';
  }
  if (/^gemini-4-carbon(?:-(?:low|medium|high|xhigh))?$/i.test(clean)) {
    return 'gemini-4-carbon';
  }
  if (/^gemini-4-argon(?:-(?:low|medium|high|xhigh))?$/i.test(clean)) {
    return 'gemini-4-argon';
  }
  if (/^gemini-3\.5-flash-lite$/i.test(clean)) {
    return 'gemini-3.5-flash-lite';
  }
  if (/^gemini-3-flash-preview$/i.test(clean)) {
    return 'gemini-3-flash-preview';
  }
  // Default unsupported/legacy proxy names to gemini-4-hydrogen on the official Gemini API
  return 'gemini-4-hydrogen';
}

export type AgentReasoningTier = 'low' | 'medium' | 'high';

export interface LlmModelCandidate {
  id: string;
  provider: 'gemini' | 'antigravity_proxy';
  instance: any;
  providerOptions?: Record<string, any>;
}

/**
 * Returns ordered candidate models for the autonomous agent loop (`agent.ts`)
 * and router/assistant calls (`telegram_bot.ts`).
 *
 * Uses fast `low` thinking by default for snappy per-step latency, and dynamically
 * escalates to `medium` or `high` when the agent encounters errors, complex blockers,
 * or stagnation/loop recovery.
 */
export function getLlmCandidateModels(
  mode: 'agent' | 'router' = 'agent',
  reasoningTier?: AgentReasoningTier
): LlmModelCandidate[] {
  const effectiveTier: AgentReasoningTier =
    reasoningTier === 'high' || reasoningTier === 'medium' || reasoningTier === 'low'
      ? reasoningTier
      : 'low';

  if (hasGeminiApiKey()) {
    const google = getGoogleProvider();
    const rawPrimary = (process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-4-hydrogen').trim();
    const primaryId = normalizeDirectGeminiModelId(rawPrimary);
    const modelIds = Array.from(
      new Set([
        primaryId,
        'gemini-4-hydrogen',
        'gemini-3-flash-preview',
        'gemini-3.5-flash-lite',
      ])
    );

    return modelIds.map((id) => ({
      id,
      provider: 'gemini',
      instance: google(id),
      providerOptions: id.startsWith('gemini-4-')
        ? {
            google: {
              thinkingConfig: {
                thinkingLevel: effectiveTier,
              },
            },
          }
        : undefined,
    }));
  }

  // Fallback to Antigravity proxy only when GEMINI_API_KEY is not configured
  const anthropic = getAntigravityAnthropicProvider();
  const tierProxyDefault =
    effectiveTier === 'high'
      ? 'gemini-4-hydrogen-high'
      : effectiveTier === 'medium'
      ? 'gemini-4-hydrogen-medium'
      : 'gemini-4-hydrogen-low';
  const primaryProxyId = (
    process.env.ANTIGRAVITY_MODEL ||
    process.env.LLM_MODEL ||
    tierProxyDefault
  ).trim();
  const proxyModelIds = Array.from(
    new Set([
      mode === 'agent' && reasoningTier ? tierProxyDefault : primaryProxyId,
      primaryProxyId,
      'gemini-4-hydrogen-low',
      'gemini-4-hydrogen-medium',
      'gemini-4-hydrogen-high',
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash-tiered',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ])
  );
  return proxyModelIds.map((id) => ({
    id,
    provider: 'antigravity_proxy',
    instance: anthropic(id),
  }));
}

export function getActiveLlmProviderSummary(): string {
  if (hasGeminiApiKey()) {
    const primary = normalizeDirectGeminiModelId(
      (process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-4-hydrogen').trim()
    );
    return `Direct Gemini API (${primary})`;
  }
  return `Antigravity Proxy (${ANTIGRAVITY_PROXY_ORIGIN})`;
}
