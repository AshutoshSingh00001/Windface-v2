import fs from 'node:fs';
import path from 'node:path';
import {
  fetchVaultCardsFromSupabase,
  saveVaultCardToSupabase,
  deleteVaultCardFromSupabase,
  fetchAgentMemoryFromSupabase,
  saveAgentMemoryToSupabase,
  clearAgentMemoryFromSupabase,
  fetchConversationsFromSupabase,
  saveConversationToSupabase,
  deleteConversationFromSupabase,
  fetchWebsiteLoginsFromSupabase,
  saveWebsiteLoginToSupabase,
  deleteWebsiteLoginFromSupabase,
  type SupabaseWebsiteLoginRecord,
  fetchNudgesFromSupabase,
  saveNudgeToSupabase,
  deleteNudgeFromSupabase,
  type SupabaseNudgeRecord,
} from './supabase';

export type VaultPermission = 'allowed' | 'ask_first' | 'blocked';
export type VaultCategory =
  | 'government_id'
  | 'address'
  | 'personal_info'
  | 'financial'
  | 'official_record'
  | 'important';

export interface VaultDocument {
  id: string;
  heading: string;
  description: string;
  category: VaultCategory;
  docType: string;
  title: string;
  holderName: string;
  identifierNumber: string;
  issuedBy?: string;
  validUntil?: string;
  notes?: string;
  fields?: Record<string, string>;
  sourceImageDataUrl?: string;
  agentPermission: VaultPermission;
  createdBy?: 'agent' | 'user';
  createdAt?: string;
  updatedAt: string;
}

let latestUserSharedImageDataUrl: string | undefined = undefined;

export function setLatestUserSharedImage(dataUrl?: string): void {
  latestUserSharedImageDataUrl = dataUrl;
}

export function getLatestUserSharedImage(): string | undefined {
  return latestUserSharedImageDataUrl;
}

export interface OAuthIntegrationItem {
  id: string;
  provider: string;
  name: string;
  category: string;
  authMode?: 'OAUTH2' | 'API_KEY';
  iconUrl?: string;
  fallbackIconUrl?: string;
  description: string;
  scopes: string[];
  authUrl: string;
  status: 'connected' | 'disconnected';
  connectedAccount?: string;
  connectedAt?: string;
  accessTokenPreview?: string;
  connectedAccountId?: string;
  actionCount?: number;
}

export interface WebsiteLoginItem {
  domain: string;
  siteName: string;
  category: string;
  loginStatus: 'logged_in' | 'revoked' | 'logged_out';
  accountHint: string;
  cookieCount: number;
  authCookies: string[];
  hasLocalStorage: boolean;
  lastActiveAt: string;
  revokedAt?: string;
  authMethod?: 'password' | 'otp_only' | 'session';
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  hasPassword?: boolean;
  accountName?: string;
  userId?: string;
  loginUrl?: string;
  notes?: string;
  autoRelogin?: boolean;
  storedInSupabase?: boolean;
}

export interface WebChatRichEvent {
  id: string;
  chatId: number;
  type: 'status' | 'photo' | 'upi_qr' | 'ask_user' | 'file';
  text?: string;
  question?: string;
  options?: string[];
  allowMultiple?: boolean;
  customInputPlaceholder?: string;
  contextTitle?: string;
  answered?: boolean;
  userAnswer?: string;
  imageDataUrl?: string;
  caption?: string;
  upiUri?: string;
  payUrl?: string;
  gpayUrl?: string;
  phonepeUrl?: string;
  paytmUrl?: string;
  payeeName?: string;
  payeeVpa?: string;
  amount?: string;
  fileDataUrl?: string;
  fileName?: string;
  fileSize?: string;
  fileType?: string;
  mimeType?: string;
  createdAt: string;
}

export interface BrowserCheckpointSnapshot {
  updatedAt: string;
  cookies: any[];
  origins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }>;
}

export interface DomainAccountMeta {
  phone?: string;
  email?: string;
  username?: string;
  password?: string;
  accountName?: string;
  userId?: string;
  siteName?: string;
  category?: string;
  authMethod?: 'password' | 'otp_only' | 'session';
  loginUrl?: string;
  notes?: string;
  autoRelogin?: boolean;
  storedInSupabase?: boolean;
  agentVerifiedLogin?: boolean;
  updatedAt: string;
}

export interface ChatThreadItem {
  chatId: number;
  title: string;
  customTitle?: boolean;
  aiGeneratedTitle?: boolean;
  preview: string;
  tag: string;
  pinned?: boolean;
  userPinned?: boolean;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentNudgeItem {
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
  runCount: number;
  createdBy: 'user' | 'agent';
  createdAt: string;
  updatedAt: string;
}

export interface ProactiveCheckInLog {
  id: string;
  slot: 'morning' | 'afternoon' | 'evening' | 'manual';
  dateKey: string;
  sentAt: string;
  message: string;
  contextSources: string[];
  actionSuggested?: string;
}

export interface ProactiveNudgeConfig {
  enabled: boolean;
  dailyCheckCount: 3;
  slots: Array<{
    id: 'morning' | 'afternoon' | 'evening';
    label: string;
    time: string;
    description: string;
  }>;
  minIdleMinutesBeforeProactive: number;
  completedSlotsByDate: Record<string, string[]>;
  lastEvaluatedAt?: string;
  lastProactiveSentAt?: string;
  recentLogs: ProactiveCheckInLog[];
}

interface PersistedDashboardData {
  vault: VaultDocument[];
  integrations: OAuthIntegrationItem[];
  revokedDomains: Record<string, { revokedAt: string; siteName?: string }>;
  knownDomains: Record<string, { siteName: string; accountHint: string; lastActiveAt: string }>;
  domainAccountMetadata: Record<string, DomainAccountMeta>;
  browserCheckpoint?: BrowserCheckpointSnapshot;
  agentMemory?: string;
  agentMemoryUpdatedAt?: string;
  chatThreads?: ChatThreadItem[];
  activeWebChatId?: number;
  richEvents?: WebChatRichEvent[];
  nudges?: AgentNudgeItem[];
  proactiveConfig?: ProactiveNudgeConfig;
}

const STORE_FILE_PATH = path.resolve(process.cwd(), '.windface-dashboard-store.json');

const LEGACY_DUMMY_VAULT_IDS = new Set([
  'vault-aadhaar',
  'vault-pan',
  'vault-dl',
  'vault-passport',
  'vault-address',
  'vault-user-login-phone',
  'vault-1792853041207-eqwx',
]);

/**
 * Determines whether a proposed or stored Vault card is actually just a lightweight
 * single-value detail (such as a standalone phone/mobile number or standalone email)
 * that belongs in Persistent Agent Memory rather than as a card in the Personal Vault.
 */
export function isSinglePhoneOrLightweightFactCard(
  doc: Partial<VaultDocument> & { heading?: string; title?: string; docType?: string }
): { isLightweight: boolean; memoryFact?: string } {
  if (!doc) return { isLightweight: false };
  if (doc.sourceImageDataUrl) return { isLightweight: false };
  const id = String(doc.id || '').trim();
  const heading = String(doc.heading || doc.title || '').trim();
  const docType = String(doc.docType || '').trim();
  const cat = String(doc.category || '').trim();

  if (cat === 'government_id' || cat === 'address' || cat === 'financial' || cat === 'official_record') {
    return { isLightweight: false };
  }

  const fields = doc.fields && typeof doc.fields === 'object' ? doc.fields : {};
  const fieldEntries = Object.entries(fields).filter(
    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
  );

  const isPhoneHeadingOrType =
    id === 'vault-user-login-phone' ||
    /^(?:primary\s+|personal\s+|contact\s*&?\s*|login\s+|user(?:'s)?\s+|mobile\s+|phone\s+)*(?:phone|mobile|contact)\s*(?:number|no\.?|phone|info|details)?$/i.test(
      heading
    ) ||
    /^(?:mobile\s+|primary\s+|login\s+|contact\s+)*(?:phone|mobile)\s*(?:number|no\.?)?$/i.test(docType);

  const allFieldsArePhoneOnly =
    fieldEntries.length > 0 &&
    fieldEntries.every(([k]) =>
      /^(?:phone|mobile|phone\s*number|mobile\s*number|contact|contact\s*number|formatted|whatsapp|country\s*code|primary\s*phone)$/i.test(
        k.trim()
      )
    );

  if (isPhoneHeadingOrType || allFieldsArePhoneOnly) {
    const combinedText = [
      doc.identifierNumber || '',
      doc.description || '',
      ...fieldEntries.map(([, v]) => String(v)),
    ].join(' ');
    const phoneMatch = combinedText.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
    const phone = phoneMatch?.[1] || String(doc.identifierNumber || '').trim();
    return {
      isLightweight: true,
      memoryFact: phone ? `User's login phone number: ${phone}` : undefined,
    };
  }

  return { isLightweight: false };
}

const DEFAULT_VAULT_DOCUMENTS: VaultDocument[] = [];

const DEFAULT_OAUTH_INTEGRATIONS: OAuthIntegrationItem[] = [
  {
    id: 'gmail',
    provider: 'google',
    name: 'Gmail',
    category: 'Google Workspace',
    description: 'Direct OAuth connection to read OTP emails, order receipts, and compose messages.',
    scopes: ['gmail.readonly', 'gmail.send'],
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    status: 'disconnected',
  },
  {
    id: 'google_calendar',
    provider: 'google',
    name: 'Google Calendar',
    category: 'Google Workspace',
    description: 'Direct OAuth connection to view upcoming meetings, schedule reminders, and create events.',
    scopes: ['calendar.events', 'calendar.readonly'],
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    status: 'disconnected',
  },
  {
    id: 'google_drive',
    provider: 'google',
    name: 'Google Drive',
    category: 'Google Workspace',
    description: 'Direct OAuth connection to search, read, and save PDFs, invoices, and documents.',
    scopes: ['drive.file', 'drive.readonly'],
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    status: 'disconnected',
  },
  {
    id: 'google_docs',
    provider: 'google',
    name: 'Google Docs & Sheets',
    category: 'Google Workspace',
    description: 'Direct OAuth connection to create structured notes, spreadsheets, and reports.',
    scopes: ['documents', 'spreadsheets'],
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    status: 'disconnected',
  },
  {
    id: 'notion',
    provider: 'notion',
    name: 'Notion',
    category: 'Productivity',
    description: 'OAuth 2.0 workspace connection to query databases and update personal pages.',
    scopes: ['read_content', 'update_content', 'insert_content'],
    authUrl: 'https://api.notion.com/v1/oauth/authorize',
    status: 'disconnected',
  },
  {
    id: 'github',
    provider: 'github',
    name: 'GitHub',
    category: 'Developer',
    description: 'OAuth 2.0 connection for repositories, pull requests, issues, and gists.',
    scopes: ['repo', 'read:user'],
    authUrl: 'https://github.com/login/oauth/authorize',
    status: 'disconnected',
  },
  {
    id: 'slack',
    provider: 'slack',
    name: 'Slack',
    category: 'Communication',
    description: 'OAuth 2.0 connection to read workspace channels and send notifications.',
    scopes: ['channels:history', 'chat:write'],
    authUrl: 'https://slack.com/oauth/v2/authorize',
    status: 'disconnected',
  },
  {
    id: 'spotify',
    provider: 'spotify',
    name: 'Spotify',
    category: 'Media',
    description: 'OAuth 2.0 connection to control playback and manage playlists.',
    scopes: ['user-modify-playback-state', 'playlist-read-private'],
    authUrl: 'https://accounts.spotify.com/authorize',
    status: 'disconnected',
  },
];

const SITE_LABELS: Record<string, { name: string; category: string }> = {
  'blinkit.com': { name: 'Blinkit', category: 'Quick Commerce' },
  'zomato.com': { name: 'Zomato / Zpaykit', category: 'Food & Payments' },
  'swiggy.com': { name: 'Swiggy', category: 'Food & Instamart' },
  'zeptonow.com': { name: 'Zepto', category: 'Quick Commerce' },
  'amazon.in': { name: 'Amazon India', category: 'E-Commerce' },
  'amazon.com': { name: 'Amazon', category: 'E-Commerce' },
  'flipkart.com': { name: 'Flipkart', category: 'E-Commerce' },
  'bigbasket.com': { name: 'BigBasket', category: 'Grocery' },
  'jiomart.com': { name: 'JioMart', category: 'Grocery & Retail' },
  'myntra.com': { name: 'Myntra', category: 'Fashion & Apparel' },
  'ajio.com': { name: 'AJIO', category: 'Fashion & Apparel' },
  'nykaa.com': { name: 'Nykaa', category: 'Beauty & Personal Care' },
  'meesho.com': { name: 'Meesho', category: 'E-Commerce' },
  'google.com': { name: 'Google Account', category: 'Identity & Search' },
  'youtube.com': { name: 'YouTube', category: 'Video & Streaming' },
  'github.com': { name: 'GitHub', category: 'Developer Platform' },
  'x.com': { name: 'X (Twitter)', category: 'Social Media' },
  'twitter.com': { name: 'X (Twitter)', category: 'Social Media' },
  'instagram.com': { name: 'Instagram', category: 'Social Media' },
  'facebook.com': { name: 'Facebook', category: 'Social Media' },
  'linkedin.com': { name: 'LinkedIn', category: 'Professional Network' },
  'reddit.com': { name: 'Reddit', category: 'Community & Forums' },
  'netflix.com': { name: 'Netflix', category: 'Streaming' },
  'makemytrip.com': { name: 'MakeMyTrip', category: 'Travel & Bookings' },
  'irctc.co.in': { name: 'IRCTC', category: 'Railways & Travel' },
  'paytm.com': { name: 'Paytm', category: 'Payments' },
  'razorpay.com': { name: 'Razorpay Checkout', category: 'Payments' },
};

export function normalizeBaseDomain(rawDomain: string): string {
  const clean = String(rawDomain || '')
    .trim()
    .toLowerCase()
    .replace(/^\.+/, '')
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];
  if (!clean) return '';
  const parts = clean.split('.');
  if (parts.length >= 3 && (parts[parts.length - 2] === 'co' || parts[parts.length - 2] === 'com')) {
    return parts.slice(-3).join('.');
  }
  if (parts.length >= 2) {
    return parts.slice(-2).join('.');
  }
  return clean;
}

const IGNORED_TRACKER_DOMAINS = new Set<string>([
  'doubleclick.net',
  'demdex.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'googletagservices.com',
  'gstatic.com',
  'googleapis.com',
  'facebook.net',
  'fbcdn.net',
  'clarity.ms',
  'bing.com',
  'criteo.com',
  'criteo.net',
  'adnxs.com',
  'rubiconproject.com',
  'pubmatic.com',
  'taboola.com',
  'outbrain.com',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'segment.com',
  'amplitude.com',
  'sentry.io',
  'newrelic.com',
  'nr-data.net',
  'cloudflare.com',
  'grofers.com',
  'licdn.com',
  'adsymptotic.com',
  'casalemedia.com',
  'openx.net',
  'smartadserver.com',
  'branch.io',
  'app.link',
  'appsflyer.com',
  'adjust.com',
  'clevertap.com',
  'moengage.com',
  'webengage.com',
  'onesignal.com',
  'akamaihd.net',
  'akamaized.net',
  'flixcart.com',
  'creativecdn.com',
  'gssprt.jp',
  'appsflyersdk.com',
  'onelink.me',
  'relianceretail.com',
]);

function isTrackerOrInfraDomain(baseDomain: string): boolean {
  if (!baseDomain) return true;
  if (IGNORED_TRACKER_DOMAINS.has(baseDomain)) return true;
  if (
    baseDomain.endsWith('.doubleclick.net') ||
    baseDomain.endsWith('.demdex.net') ||
    baseDomain.endsWith('.googlesyndication.com') ||
    baseDomain.endsWith('.google-analytics.com')
  ) {
    return true;
  }
  return false;
}

function normalizeIndianPhone(candidate: unknown): string | null {
  if (candidate === null || candidate === undefined) return null;
  const raw = String(candidate).trim();
  // Reject timestamps (11+ digits without +91) or decimal coordinates
  if (!raw || raw.includes('.')) return null;
  const m = raw.match(/^(?:\+?91[\s-]?)?([6-9]\d{9})$/);
  return m?.[1] ? m[1] : null;
}

function normalizeEmail(candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  const raw = candidate.trim();
  const m = raw.match(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/);
  return m?.[0] ? m[0] : null;
}

function parseJwtPayload(rawVal: string): Record<string, any> | null {
  const clean = String(rawVal || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/^Bearer\s+/i, '');
  const parts = clean.split('.');
  if (parts.length !== 3) return null;
  if (!parts[0].startsWith('eyJ') || !parts[1].startsWith('eyJ')) return null;
  try {
    const jsonStr = Buffer.from(parts[1], 'base64url').toString('utf-8');
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function inspectJwtClaims(rawVal: string): {
  isAuthenticatedJwt: boolean;
  isExplicitlyLoggedOut?: boolean;
  phone?: string;
  email?: string;
  name?: string;
  userId?: string;
} {
  const payload = parseJwtPayload(rawVal);
  if (!payload) return { isAuthenticatedJwt: false };

  const sub = String(payload.sub || '').trim().toLowerCase();
  const vs = String(payload.vs || '').trim().toUpperCase();
  const iss = String(payload.iss || '').trim().toLowerCase();
  const dom = String(payload.dom || '').trim().toLowerCase();

  // Reject anonymous/device/guest/logged-out JWTs (e.g. Flipkart ULSN has sub: "cookie", guest `at` has vs: "LO")
  if (
    vs === 'LO' ||
    payload.isLoggedIn === false ||
    payload.loggedIn === false
  ) {
    return { isAuthenticatedJwt: false, isExplicitlyLoggedOut: true };
  }

  if (
    sub === 'cookie' ||
    sub === 'guest' ||
    sub === 'anonymous' ||
    sub === 'anon' ||
    sub === 'null' ||
    sub === 'undefined' ||
    payload.isAnonymous === true ||
    payload.guest === true
  ) {
    return { isAuthenticatedJwt: false };
  }

  // Flipkart Kevlar tokens (`iss: "kevlar"` or `dom: "flipkart"`) are only authenticated when `vs === "LI"`
  if (iss === 'kevlar' || dom === 'flipkart') {
    return { isAuthenticatedJwt: vs === 'LI' };
  }

  const phone =
    normalizeIndianPhone(payload.phone) ||
    normalizeIndianPhone(payload.phone_number) ||
    normalizeIndianPhone(payload.phoneNumber) ||
    normalizeIndianPhone(payload.mobile) ||
    normalizeIndianPhone(payload.mobileNumber) ||
    undefined;

  const email =
    normalizeEmail(payload.email) ||
    normalizeEmail(payload.upn) ||
    normalizeEmail(payload.preferred_username) ||
    undefined;

  const rawName = payload.name || payload.fullName || payload.given_name || payload.username;
  const name = typeof rawName === 'string' && rawName.trim().length >= 2 ? rawName.trim() : undefined;

  const idCandidate = payload.user_id ?? payload.userId ?? payload.uid ?? payload.id ?? payload.accountId;
  const userId =
    typeof idCandidate === 'number' || (typeof idCandidate === 'string' && /^[a-zA-Z0-9_-]{3,24}$/.test(idCandidate))
      ? String(idCandidate)
      : undefined;

  // Device-fingerprint tokens (like Reliance Retail cra_access_token) without user claims are guest tokens
  if (payload.device_info && !phone && !email && !userId && !sub) {
    return { isAuthenticatedJwt: false };
  }

  const isAuthenticatedJwt = Boolean(
    vs === 'LI' ||
      phone ||
      email ||
      userId ||
      (sub.length >= 3 && !sub.startsWith('device') && !sub.startsWith('anon') && !sub.startsWith('guest'))
  );

  return { isAuthenticatedJwt, phone, email, name, userId };
}

export function inspectCookieAuth(
  cookieName: string,
  cookieValue: string,
  cookieDomain?: string
): {
  isAuth: boolean;
  isExplicitlyLoggedOut?: boolean;
  phone?: string;
  email?: string;
  name?: string;
  userId?: string;
} {
  const name = String(cookieName || '').trim().toLowerCase();
  const val = String(cookieValue || '').trim();
  const baseDomain = normalizeBaseDomain(cookieDomain || '');
  if (!name || val.length < 2) return { isAuth: false };

  const lowerVal = val.toLowerCase();
  if (
    lowerVal === 'null' ||
    lowerVal === 'undefined' ||
    lowerVal === 'false' ||
    lowerVal === '0' ||
    lowerVal === 'guest' ||
    lowerVal === 'anonymous' ||
    lowerVal === 'no'
  ) {
    const isLoginFlag =
      name === 'logged_in' || name === 'is_logged_in' || name === 'isloggedin' || name === '_is_logged_in';
    return { isAuth: false, isExplicitlyLoggedOut: isLoginFlag };
  }

  // 1. Domain-specific rules for Blinkit / Grofers
  if (name === 'gr_1_accesstoken' || name === 'gr_1_auth' || name === 'gr_1_auth_token') {
    return { isAuth: val.length >= 8 };
  }
  if (name.startsWith('gr_1_')) {
    return { isAuth: false };
  }

  // 2. Domain-specific rules for Flipkart
  // Flipkart sets T, vd, ULSN, S, ud, rt, and a guest `at` (vs: "LO") + `SN` (ending in ".LO") for every unauthenticated visitor.
  // A user is ONLY logged in on Flipkart when `SN` ends with ".LI" or `at` has JWT claim `vs === "LI"`.
  if (baseDomain === 'flipkart.com') {
    if (name === 'sn') {
      if (val.endsWith('.LO')) {
        return { isAuth: false, isExplicitlyLoggedOut: true };
      }
      return { isAuth: val.endsWith('.LI') };
    }
    if (name === 'at') {
      const jwtInfo = inspectJwtClaims(val);
      return {
        isAuth: jwtInfo.isAuthenticatedJwt,
        isExplicitlyLoggedOut: jwtInfo.isExplicitlyLoggedOut,
        phone: jwtInfo.phone,
        email: jwtInfo.email,
        name: jwtInfo.name,
        userId: jwtInfo.userId,
      };
    }
    if (name === 'isloggedin' || name === 'is_logged_in') {
      return {
        isAuth: lowerVal === 'true' || lowerVal === '1',
        isExplicitlyLoggedOut: lowerVal === 'false' || lowerVal === '0',
      };
    }
    return { isAuth: false };
  }

  // 3. Domain-specific rules for Amazon (amazon.in, amazon.com, etc.)
  if (baseDomain.startsWith('amazon.')) {
    if (
      name === 'session-id' ||
      name === 'session-id-time' ||
      name === 'session-token' ||
      name.startsWith('ubid-') ||
      name === 'i18n-prefs' ||
      name === 'csm-hit' ||
      name.startsWith('lc-')
    ) {
      return { isAuth: false };
    }
    if (
      name === 'x-acbin' ||
      name === 'at-acbin' ||
      name === 'sess-at-acbin' ||
      name === 'sst-acbin' ||
      name === 'x-main' ||
      name === 'at-main' ||
      name === 'sess-at-main' ||
      name === 'sst-main'
    ) {
      return { isAuth: val.length >= 8 };
    }
    return { isAuth: false };
  }

  // 4. Domain-specific rules for Swiggy, Zomato & JioMart
  if (baseDomain === 'swiggy.com') {
    if (name === '_session_tid' || name === '_guest_tid' || name === '_device_id' || name === 'userlocation') {
      return { isAuth: false };
    }
    if (name === '_is_logged_in') {
      return {
        isAuth: lowerVal === '1' || lowerVal === 'true',
        isExplicitlyLoggedOut: lowerVal === '0' || lowerVal === 'false',
      };
    }
    if (name === 'swgy_auth' || name === 'swgy_token') {
      return { isAuth: val.length >= 8 };
    }
    return { isAuth: false };
  }
  if (baseDomain === 'zomato.com') {
    if (name === 'zat' || name === 'zomato_user_id') {
      return { isAuth: val.length >= 4 };
    }
    return { isAuth: false };
  }
  if (baseDomain === 'jiomart.com') {
    if (name === 'r.session' || name === 'wzrk_g' || name === 'rt' || name === 'journey' || name === 'usergroups') {
      return { isAuth: false };
    }
  }

  // 5. Exclude analytics / CSRF / Cloudflare / device / location / guest cookies
  if (
    name.startsWith('_ga') ||
    name.startsWith('_gid') ||
    name.startsWith('_gat') ||
    name.startsWith('_fbp') ||
    name.startsWith('_fbc') ||
    name.startsWith('_gcl') ||
    name.startsWith('_uet') ||
    name.startsWith('_clck') ||
    name.startsWith('_clsk') ||
    name.startsWith('__cf') ||
    name.startsWith('cf_') ||
    name.startsWith('_dd_') ||
    name.startsWith('mp_') ||
    name.startsWith('ajs_') ||
    name.startsWith('utm_') ||
    name.startsWith('ak_') ||
    name.startsWith('bm_') ||
    name.startsWith('wzrk_') ||
    name === 'fr' ||
    name === 'datr' ||
    name === 'sb' ||
    name === 'wd' ||
    name === 'rt' ||
    name.includes('csrf') ||
    name.includes('xsrf') ||
    name.includes('device') ||
    name.includes('lat') ||
    name.includes('lon') ||
    name.includes('lng') ||
    name.includes('locality') ||
    name.includes('location') ||
    name.includes('city') ||
    name.includes('pincode') ||
    name.includes('consent') ||
    name.includes('gdpr') ||
    name.includes('theme') ||
    name.includes('lang') ||
    name.includes('locale') ||
    name.includes('guest') ||
    name.includes('anon') ||
    name.includes('track') ||
    name.includes('bandwidth') ||
    name.includes('fonts')
  ) {
    return { isAuth: false };
  }

  // 6. Inspect 3-part JWT cookie values on any domain
  if (val.startsWith('eyJ') && val.includes('.')) {
    const jwtInfo = inspectJwtClaims(val);
    if (jwtInfo.isAuthenticatedJwt) {
      return {
        isAuth: true,
        phone: jwtInfo.phone,
        email: jwtInfo.email,
        name: jwtInfo.name,
        userId: jwtInfo.userId,
      };
    }
    return { isAuth: false, isExplicitlyLoggedOut: jwtInfo.isExplicitlyLoggedOut };
  }

  // 7. Standard authenticated token cookie names (excluding generic anonymous server session IDs like PHPSESSID/JSESSIONID/session_id)
  const exactAuthNames = new Set([
    'hsid',
    'apisid',
    'sapisid',
    'lsid',
    '__secure-1psid',
    '__secure-3psid',
    'auth',
    'auth_token',
    'authtoken',
    'access_token',
    'accesstoken',
    'access-token',
    'refresh_token',
    'refreshtoken',
    'refresh-token',
    'id_token',
    'jwt',
    'bearer',
    'user_token',
    'login_token',
    'c_user',
    'xs',
    'li_at',
    'ds_user_id',
    'twid',
    'dotcom_user',
    'user_session',
    'reddit_session',
    'token_v2',
    'netflixid',
    'securenetflixid',
    'bbauthtoken',
    'uidx',
    'ma_session',
    'logged_in',
    'is_logged_in',
    'isloggedin',
  ]);

  if (exactAuthNames.has(name)) {
    if (name === 'logged_in' || name === 'is_logged_in' || name === 'isloggedin') {
      return { isAuth: lowerVal === 'true' || lowerVal === '1' || lowerVal === 'yes' };
    }
    return { isAuth: val.length >= 4 };
  }

  const matchesPattern =
    /(?:^|_|-)(?:access_token|auth_token|refresh_token|id_token|user_token|jwt_token|auth_session|login_session|sso_token|customer_token)(?:$|_|-)/i.test(
      name
    );

  return { isAuth: matchesPattern && val.length >= 6 };
}

export function isGenuineAuthCookie(cookieName: string, cookieValue: string, cookieDomain?: string): boolean {
  return inspectCookieAuth(cookieName, cookieValue, cookieDomain).isAuth;
}

export function inspectOriginAuthStorage(
  lsItems: Array<{ name: string; value: string }>,
  ssItems: Array<{ name: string; value: string }>
): { isAuthenticated: boolean; accountHint: string; authKeys: string[]; phone?: string; email?: string; name?: string; userId?: string } {
  const allItems = [...(Array.isArray(lsItems) ? lsItems : []), ...(Array.isArray(ssItems) ? ssItems : [])];
  let detectedPhone = '';
  let detectedEmail = '';
  let detectedUserId = '';
  let detectedName = '';
  let detectedAddressHint = '';
  let hasExplicitAuthToken = false;
  let explicitlyLoggedOut = false;
  const authKeys: string[] = [];

  for (const item of allItems) {
    const rawKey = String(item?.name || '').trim();
    const k = rawKey.toLowerCase();
    const v = String(item?.value || '').trim();
    if (!k || !v || v === 'null' || v === 'undefined' || v === '{}' || v === '[]') {
      continue;
    }

    // 0. Check explicit boolean login flags (e.g., Flipkart localStorage `isLoggedIn: "true"`)
    if (
      k === 'isloggedin' ||
      k === 'loggedin' ||
      k === 'is_logged_in' ||
      k === 'logged_in' ||
      k === 'isauthenticated' ||
      k === 'authenticated'
    ) {
      const lv = v.toLowerCase();
      if (lv === 'true' || lv === '1' || lv === 'yes') {
        hasExplicitAuthToken = true;
        if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
      } else if (lv === 'false' || lv === '0' || lv === 'no') {
        explicitlyLoggedOut = true;
      }
      continue;
    }

    if (v === 'false') continue;

    // 1. Check live DOM/SSR profile snapshot captured by BrowserManager
    if (k === '__windface_profile__' && v.startsWith('{')) {
      try {
        const prof = JSON.parse(v);
        if (prof && typeof prof === 'object' && prof.isLoggedIn === true) {
          const p = normalizeIndianPhone(prof.phone);
          if (p && !detectedPhone) detectedPhone = p;
          const em = normalizeEmail(prof.email);
          if (em && !detectedEmail) detectedEmail = em;
          if (typeof prof.name === 'string' && prof.name.trim().length >= 2 && !detectedName) {
            detectedName = prof.name.trim();
          }
          if (prof.userId && !detectedUserId) {
            detectedUserId = String(prof.userId);
          }
          hasExplicitAuthToken = true;
          if (!authKeys.includes('profile_session')) authKeys.push('profile_session');
        }
      } catch {}
      continue;
    }

    // 2. Check saved addresses (e.g., Blinkit addressesV2) for recipient/city context when logged in
    if (k === 'addressesv2' && v.startsWith('{')) {
      try {
        const parsedAddr = JSON.parse(v);
        const firstAddr = parsedAddr?.addresses?.addresses_data?.[0];
        if (firstAddr) {
          const recName = String(firstAddr.name || firstAddr.label || '').trim();
          const cityOrState = String(
            firstAddr.location_info?.city ||
              firstAddr.location_info?.postal_code ||
              firstAddr.location_info?.state ||
              ''
          ).trim();
          if (recName) {
            detectedAddressHint = cityOrState ? `${recName} (${cityOrState})` : recName;
          }
        }
      } catch {}
      continue;
    }

    // 3. Ignore location/cart/guest/analytics/timestamp/client-HMAC/pending-OTP keys (such as authKeyITS and guest authKey)
    if (
      k === 'authkeyits' ||
      k === 'authkey' ||
      k.endsWith('its') ||
      k.startsWith('nrba_') ||
      k.includes('timestamp') ||
      k.includes('time') ||
      k.startsWith('gr_1_') ||
      k.includes('location') ||
      k.includes('locality') ||
      k.includes('address') ||
      k.includes('lat') ||
      k.includes('lng') ||
      k.includes('device') ||
      k.includes('analytics') ||
      k.includes('tracker') ||
      k.includes('experiment') ||
      k.includes('feature') ||
      k.includes('otp') ||
      k.includes('login_form') ||
      k.includes('loginattempt') ||
      k.includes('pending') ||
      k.includes('temp')
    ) {
      continue;
    }

    // 4. Check if the value itself is a JWT token
    if (v.startsWith('eyJ') && v.includes('.')) {
      const jwtInfo = inspectJwtClaims(v);
      if (jwtInfo.isExplicitlyLoggedOut) {
        explicitlyLoggedOut = true;
        continue;
      }
      if (jwtInfo.isAuthenticatedJwt) {
        hasExplicitAuthToken = true;
        if (jwtInfo.phone && !detectedPhone) detectedPhone = jwtInfo.phone;
        if (jwtInfo.email && !detectedEmail) detectedEmail = jwtInfo.email;
        if (jwtInfo.name && !detectedName) detectedName = jwtInfo.name;
        if (jwtInfo.userId && !detectedUserId) detectedUserId = jwtInfo.userId;
        if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
        continue;
      }
    }

    // 5. Check explicit standalone auth token keys
    if (
      k === 'access_token' ||
      k === 'accesstoken' ||
      k === 'auth_token' ||
      k === 'authtoken' ||
      k === 'id_token' ||
      k === 'refresh_token' ||
      k === 'refreshtoken' ||
      k === 'jwt' ||
      k.endsWith('_access_token') ||
      k.endsWith('_auth_token') ||
      k.endsWith(':auth_token')
    ) {
      if (v.length >= 12 && !v.includes('"accessToken":""') && !v.includes('"token":null')) {
        hasExplicitAuthToken = true;
        if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
      }
    }

    // 6. Inspect structured JSON objects in user / auth / profile / customer / account / session / persist keys
    if (
      k === 'user' ||
      k === 'auth' ||
      k.includes('auth') ||
      k.includes('user') ||
      k.includes('profile') ||
      k.includes('customer') ||
      k.includes('account') ||
      k.includes('session') ||
      k.startsWith('persist:')
    ) {
      if (k === 'useragent' || k === 'sessioncount' || k.includes('shownsessionscount')) continue;

      if (v.startsWith('{')) {
        try {
          const obj = JSON.parse(v);
          if (!obj || typeof obj !== 'object') continue;

          if (
            obj.isLoggedIn === false ||
            obj.loggedIn === false ||
            obj.is_logged_in === false ||
            obj.isAuthenticated === false ||
            obj.guest === true ||
            obj.isGuest === true
          ) {
            continue;
          }

          if (
            obj.otpSent === true &&
            !obj.accessToken &&
            !obj.authToken &&
            !obj.isLoggedIn &&
            !obj.verified
          ) {
            continue;
          }

          let objectHasAuthProof = false;

          if (
            obj.isLoggedIn === true ||
            obj.loggedIn === true ||
            obj.is_logged_in === true ||
            obj.isAuthenticated === true ||
            obj.verified === true
          ) {
            hasExplicitAuthToken = true;
            objectHasAuthProof = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }

          const tokenCandidate =
            obj.accessToken ||
            obj.access_token ||
            obj.authToken ||
            obj.auth_token ||
            obj.token ||
            obj.user?.accessToken ||
            obj.data?.accessToken;
          if (typeof tokenCandidate === 'string' && tokenCandidate.trim().length >= 8) {
            hasExplicitAuthToken = true;
            objectHasAuthProof = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }

          const idCandidate =
            obj.id ??
            obj.userId ??
            obj.user_id ??
            obj.customer?.id ??
            obj.user?.id ??
            obj.profile?.id;
          const hasValidId =
            typeof idCandidate === 'number' ||
            (typeof idCandidate === 'string' && /^[a-zA-Z0-9_-]{3,24}$/.test(idCandidate));

          const isProfileRecordKey =
            k === 'user' ||
            k === 'profile' ||
            k === 'customer' ||
            k === 'currentuser' ||
            k === 'userinfo' ||
            Boolean(obj.profile && typeof obj.profile === 'object');

          const phoneCandidate =
            normalizeIndianPhone(obj.profile?.phone) ||
            normalizeIndianPhone(obj.profile?.phoneNumber) ||
            normalizeIndianPhone(obj.profile?.mobile) ||
            normalizeIndianPhone(obj.user?.phone) ||
            normalizeIndianPhone(obj.user?.phoneNumber) ||
            (objectHasAuthProof || hasValidId || isProfileRecordKey
              ? normalizeIndianPhone(obj.phone) ||
                normalizeIndianPhone(obj.phoneNumber) ||
                normalizeIndianPhone(obj.mobile) ||
                normalizeIndianPhone(obj.mobileNumber) ||
                normalizeIndianPhone(obj.contactNumber) ||
                normalizeIndianPhone(obj.data?.phone)
              : null);

          if (phoneCandidate) {
            detectedPhone = phoneCandidate;
            hasExplicitAuthToken = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }

          const emailCandidate =
            normalizeEmail(obj.profile?.email) ||
            normalizeEmail(obj.user?.email) ||
            normalizeEmail(obj.account?.email) ||
            (objectHasAuthProof || hasValidId || isProfileRecordKey
              ? normalizeEmail(obj.email) || normalizeEmail(obj.emailId)
              : null);

          if (emailCandidate) {
            detectedEmail = emailCandidate;
            hasExplicitAuthToken = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }

          const nameCandidate =
            obj.name ||
            obj.fullName ||
            obj.firstName ||
            obj.accountHolderName ||
            obj.user?.name ||
            obj.user?.firstName ||
            obj.profile?.name ||
            obj.profile?.fullName;
          if (typeof nameCandidate === 'string' && nameCandidate.trim().length >= 2) {
            detectedName = nameCandidate.trim();
          }

          if (
            hasValidId &&
            (phoneCandidate || emailCandidate || objectHasAuthProof)
          ) {
            detectedUserId = String(idCandidate);
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }
        } catch {}
      } else {
        if (k === 'user_phone') {
          const p = normalizeIndianPhone(v);
          if (p) {
            detectedPhone = p;
            hasExplicitAuthToken = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }
        } else if (k === 'user_email') {
          const em = normalizeEmail(v);
          if (em) {
            detectedEmail = em;
            hasExplicitAuthToken = true;
            if (!authKeys.includes(rawKey)) authKeys.push(rawKey);
          }
        }
      }
    }
  }

  if (explicitlyLoggedOut && !hasExplicitAuthToken) {
    return { isAuthenticated: false, accountHint: '', authKeys: [] };
  }

  let accountHint = '';
  if (detectedPhone) {
    const parts = [`Logged in (+91 ${detectedPhone})`];
    if (detectedName) {
      parts.push(detectedName);
    } else if (detectedAddressHint) {
      parts.push(detectedAddressHint);
    }
    if (detectedUserId) {
      parts.push(`ID #${detectedUserId}`);
    }
    accountHint = parts.join(' · ');
  } else if (detectedEmail) {
    const parts = [`Logged in (${detectedEmail})`];
    if (detectedName) parts.push(detectedName);
    if (detectedUserId) parts.push(`ID #${detectedUserId}`);
    accountHint = parts.join(' · ');
  } else if (hasExplicitAuthToken) {
    accountHint = detectedName
      ? `Logged in (${detectedName})`
      : detectedUserId
      ? `Authenticated Session · ID #${detectedUserId}`
      : 'Authenticated Browser Session';
  }

  const isAuthenticated = Boolean(hasExplicitAuthToken);
  return {
    isAuthenticated,
    accountHint,
    authKeys,
    phone: detectedPhone || undefined,
    email: detectedEmail || undefined,
    name: detectedName || detectedAddressHint || undefined,
    userId: detectedUserId || undefined,
  };
}

function formatCombinedAccountHint(opts: {
  phone?: string;
  email?: string;
  name?: string;
  userId?: string;
  fallbackHint?: string;
}): string {
  const { phone, email, name, userId, fallbackHint } = opts;
  if (phone) {
    const parts = [`Logged in (+91 ${phone})`];
    if (name) parts.push(name);
    if (userId) parts.push(`ID #${userId}`);
    return parts.join(' · ');
  }
  if (email) {
    const parts = [`Logged in (${email})`];
    if (name) parts.push(name);
    if (userId) parts.push(`ID #${userId}`);
    return parts.join(' · ');
  }
  if (name) {
    const parts = [`Logged in (${name})`];
    if (userId) parts.push(`ID #${userId}`);
    return parts.join(' · ');
  }
  if (userId) {
    return `Authenticated Session · ID #${userId}`;
  }
  return fallbackHint || 'Authenticated Browser Session';
}

function loadStoreFromDisk(): PersistedDashboardData {
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      const rawKnown = parsed.knownDomains && typeof parsed.knownDomains === 'object' ? parsed.knownDomains : {};
      const cleanedKnown: Record<string, { siteName: string; accountHint: string; lastActiveAt: string }> = {};
      for (const [dom, info] of Object.entries(rawKnown)) {
        const base = normalizeBaseDomain(dom);
        if (!base || isTrackerOrInfraDomain(base)) continue;
        cleanedKnown[base] = info as any;
      }
      const rawMeta =
        parsed.domainAccountMetadata && typeof parsed.domainAccountMetadata === 'object'
          ? parsed.domainAccountMetadata
          : {};
      const cleanedMeta: Record<string, DomainAccountMeta> = {};
      for (const [dom, meta] of Object.entries(rawMeta)) {
        const base = normalizeBaseDomain(dom);
        if (!base || isTrackerOrInfraDomain(base)) continue;
        cleanedMeta[base] = meta as DomainAccountMeta;
      }
      const rawVault = Array.isArray(parsed.vault) ? parsed.vault : [];
      const cleanedVault: VaultDocument[] = rawVault
        .filter((v: any) => {
          if (!v || !v.id || LEGACY_DUMMY_VAULT_IDS.has(String(v.id))) {
            if (v?.id) deleteVaultCardFromSupabase(String(v.id)).catch(() => {});
            return false;
          }
          const check = isSinglePhoneOrLightweightFactCard(v);
          if (check.isLightweight) {
            deleteVaultCardFromSupabase(String(v.id)).catch(() => {});
            return false;
          }
          return true;
        })
        .map((v: any) => ({
          ...v,
          heading: String(v.heading || v.title || 'Untitled Vault Card').trim(),
          title: String(v.title || v.heading || 'Untitled Vault Card').trim(),
          description: String(
            v.description ||
              v.notes ||
              `${v.docType || 'Official Record'}${v.holderName ? ' · ' + v.holderName : ''}`
          ).trim(),
          docType: String(v.docType || 'Official Record').trim(),
          category: v.category || 'personal_info',
          holderName: String(v.holderName || '').trim(),
          identifierNumber: String(v.identifierNumber || '').trim(),
          fields: v.fields && typeof v.fields === 'object' ? v.fields : {},
          agentPermission: v.agentPermission || 'allowed',
          createdBy: v.createdBy || 'agent',
          updatedAt: v.updatedAt || new Date().toISOString(),
        }));
      return {
        vault: cleanedVault,
        integrations:
          Array.isArray(parsed.integrations) && parsed.integrations.length > 0
            ? parsed.integrations
            : DEFAULT_OAUTH_INTEGRATIONS,
        revokedDomains: parsed.revokedDomains && typeof parsed.revokedDomains === 'object' ? parsed.revokedDomains : {},
        knownDomains: cleanedKnown,
        domainAccountMetadata: cleanedMeta,
        browserCheckpoint:
          parsed.browserCheckpoint && typeof parsed.browserCheckpoint === 'object'
            ? parsed.browserCheckpoint
            : undefined,
        agentMemory: typeof parsed.agentMemory === 'string' ? parsed.agentMemory : '',
        agentMemoryUpdatedAt:
          typeof parsed.agentMemoryUpdatedAt === 'string'
            ? parsed.agentMemoryUpdatedAt
            : new Date().toISOString(),
        chatThreads: Array.isArray(parsed.chatThreads)
          ? parsed.chatThreads.map((t: any) => ({
              ...t,
              pinned: Boolean(t?.userPinned),
              userPinned: Boolean(t?.userPinned),
            }))
          : [],
        activeWebChatId:
          typeof parsed.activeWebChatId === 'number' && parsed.activeWebChatId > 0
            ? parsed.activeWebChatId
            : undefined,
        richEvents: Array.isArray(parsed.richEvents) ? parsed.richEvents.slice(-35) : [],
        nudges: Array.isArray(parsed.nudges) ? parsed.nudges : [],
        proactiveConfig:
          parsed.proactiveConfig && typeof parsed.proactiveConfig === 'object'
            ? parsed.proactiveConfig
            : undefined,
      };
    }
  } catch (err) {
    console.warn('[DashboardStore] Failed to load store file, using defaults:', err);
  }
  return {
    vault: DEFAULT_VAULT_DOCUMENTS,
    integrations: DEFAULT_OAUTH_INTEGRATIONS,
    revokedDomains: {},
    knownDomains: {},
    domainAccountMetadata: {},
    agentMemory: '',
    agentMemoryUpdatedAt: new Date().toISOString(),
    chatThreads: [],
    richEvents: [],
    nudges: [],
  };
}

let lastStoreMtimeMs = 0;
let storeCache: PersistedDashboardData = loadStoreFromDisk();
const webRichEvents: WebChatRichEvent[] = Array.isArray(storeCache.richEvents) ? storeCache.richEvents.slice() : [];

function syncStoreFromDiskIfNewer(): void {
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const stat = fs.statSync(STORE_FILE_PATH);
      if (stat.mtimeMs > lastStoreMtimeMs + 5) {
        storeCache = loadStoreFromDisk();
        lastStoreMtimeMs = stat.mtimeMs;
      }
    }
  } catch {}
}

function saveStoreToDisk(): void {
  try {
    fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(storeCache, null, 2), 'utf-8');
    if (fs.existsSync(STORE_FILE_PATH)) {
      lastStoreMtimeMs = fs.statSync(STORE_FILE_PATH).mtimeMs;
    }
  } catch (err) {
    console.warn('[DashboardStore] Failed to write store file:', err);
  }
}

/**
 * Strict OTP / Verification Code Exclusion Guardrail:
 * Never allow ephemeral 4–8 digit numeric OTPs, SMS verification codes, or email verification codes
 * to be stored as fixed passwords in Supabase or local store.
 */
export function sanitizeStoredPassword(
  rawPassword?: string,
  authMethod?: 'password' | 'otp_only' | 'session'
): string | undefined {
  if (authMethod === 'otp_only') return undefined;
  const trimmed = String(rawPassword || '').trim();
  if (!trimmed) return undefined;
  // Reject pure 4-to-8 digit numbers (standard OTPs / verification codes / mPINs)
  if (/^\d{4,8}$/.test(trimmed)) return undefined;
  // Reject strings explicitly labeled as OTP
  if (/^(?:otp|code|verification|verify)[:\s-]*\d{4,8}$/i.test(trimmed)) return undefined;
  return trimmed;
}

function inferSiteCategory(baseDomain: string, customCategory?: string): string {
  if (customCategory && customCategory.trim()) return customCategory.trim();
  if (SITE_LABELS[baseDomain]?.category) return SITE_LABELS[baseDomain].category;
  if (/\.(?:gov\.in|nic\.in|gov|mil|org\.in)$/i.test(baseDomain) || /\b(?:parivahan|incometax|epfindia|uidai|digilocker|passportindia|gst\.gov|irctc|mca\.gov)\b/i.test(baseDomain)) {
    return 'Government Portal';
  }
  return 'Website Login';
}

function persistDomainCredentialsToSupabaseInBackground(
  baseDomain: string,
  meta: DomainAccountMeta,
  loginStatus: 'logged_in' | 'logged_out' | 'revoked' = 'logged_in'
): void {
  if (!baseDomain || isTrackerOrInfraDomain(baseDomain)) return;
  const metaLabel = SITE_LABELS[baseDomain] || {
    name: meta.siteName || baseDomain.charAt(0).toUpperCase() + baseDomain.slice(1),
    category: inferSiteCategory(baseDomain, meta.category),
  };
  const resolvedAuthMethod: 'password' | 'otp_only' | 'session' =
    meta.authMethod ||
    (meta.password ? 'password' : meta.phone || meta.email || meta.username ? 'otp_only' : 'session');

  const safePassword = sanitizeStoredPassword(meta.password, resolvedAuthMethod);

  saveWebsiteLoginToSupabase({
    domain: baseDomain,
    siteName: meta.siteName || metaLabel.name,
    category: meta.category || metaLabel.category,
    authMethod: resolvedAuthMethod,
    loginUrl: meta.loginUrl,
    username: meta.username,
    email: meta.email,
    phone: meta.phone,
    password: safePassword,
    accountName: meta.accountName,
    userId: meta.userId,
    notes: meta.notes,
    autoRelogin: meta.autoRelogin !== false,
    loginStatus,
    updatedAt: meta.updatedAt || new Date().toISOString(),
  }).catch(() => {});
}

let hasSyncedWebsiteLoginsWithSupabase = false;
let lastWebsiteLoginsSupabaseSyncMs = 0;

export async function syncWebsiteLoginsWithSupabase(force = false): Promise<void> {
  syncStoreFromDiskIfNewer();
  if (!force && hasSyncedWebsiteLoginsWithSupabase && Date.now() - lastWebsiteLoginsSupabaseSyncMs < 12000) {
    return;
  }
  hasSyncedWebsiteLoginsWithSupabase = true;
  lastWebsiteLoginsSupabaseSyncMs = Date.now();

  try {
    const remoteRecords = await fetchWebsiteLoginsFromSupabase();
    let dirty = false;

    for (const remote of remoteRecords) {
      const base = normalizeBaseDomain(remote.domain) || String(remote.domain || '').trim().toLowerCase();
      if (!base || isTrackerOrInfraDomain(base)) continue;

      if (remote.loginStatus === 'revoked') {
        if (!storeCache.revokedDomains[base]) {
          storeCache.revokedDomains[base] = {
            revokedAt: remote.updatedAt || new Date().toISOString(),
            siteName: remote.siteName || base,
          };
          delete storeCache.domainAccountMetadata[base];
          delete storeCache.knownDomains[base];
          dirty = true;
        }
        continue;
      }

      // If locally revoked more recently than remote update, skip restoring
      const localRevoke = storeCache.revokedDomains[base];
      if (localRevoke) {
        const revTs = localRevoke.revokedAt ? new Date(localRevoke.revokedAt).getTime() : 0;
        const remTs = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;
        if (revTs >= remTs) continue;
        delete storeCache.revokedDomains[base];
      }

      const existing = storeCache.domainAccountMetadata[base];
      const existingTs = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      const remoteTs = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;

      if (!existing || remoteTs >= existingTs || !existing.storedInSupabase) {
        const safePassword = sanitizeStoredPassword(remote.password, remote.authMethod);
        const mergedPhone = remote.phone || existing?.phone;
        const mergedEmail = remote.email || existing?.email;
        const mergedUsername = remote.username || existing?.username;
        const mergedName = remote.accountName || existing?.accountName;
        const mergedUserId = remote.userId || existing?.userId;
        const resolvedSiteName =
          remote.siteName ||
          existing?.siteName ||
          SITE_LABELS[base]?.name ||
          base.charAt(0).toUpperCase() + base.slice(1);

        storeCache.domainAccountMetadata[base] = {
          phone: mergedPhone,
          email: mergedEmail,
          username: mergedUsername,
          password: safePassword ?? existing?.password,
          accountName: mergedName,
          userId: mergedUserId,
          siteName: resolvedSiteName,
          category: remote.category || existing?.category || inferSiteCategory(base),
          authMethod:
            remote.authMethod ||
            existing?.authMethod ||
            (safePassword ? 'password' : mergedPhone || mergedEmail || mergedUsername ? 'otp_only' : 'session'),
          loginUrl: remote.loginUrl || existing?.loginUrl,
          notes: remote.notes || existing?.notes,
          autoRelogin: remote.autoRelogin !== false,
          storedInSupabase: true,
          agentVerifiedLogin: existing?.agentVerifiedLogin ?? (remote.loginStatus === 'logged_in'),
          updatedAt: remote.updatedAt || existing?.updatedAt || new Date().toISOString(),
        };

        const hint = formatCombinedAccountHint({
          phone: mergedPhone,
          email: mergedEmail,
          name: mergedName || mergedUsername,
          userId: mergedUserId,
          fallbackHint: storeCache.knownDomains[base]?.accountHint || 'Saved Credentials in Supabase',
        });

        storeCache.knownDomains[base] = {
          siteName: resolvedSiteName,
          accountHint: hint,
          lastActiveAt: remote.updatedAt || existing?.updatedAt || new Date().toISOString(),
        };
        dirty = true;
      }
    }

    if (dirty) {
      saveStoreToDisk();
    }

    // Also push any local domainAccountMetadata that hasn't been synced to Supabase yet
    const remoteDomains = new Set(
      remoteRecords.map((r) => normalizeBaseDomain(r.domain) || String(r.domain || '').trim().toLowerCase())
    );
    for (const [dom, meta] of Object.entries(storeCache.domainAccountMetadata)) {
      if (!remoteDomains.has(dom) && !storeCache.revokedDomains[dom]) {
        if (meta.phone || meta.email || meta.username || meta.password || meta.agentVerifiedLogin) {
          meta.storedInSupabase = true;
          persistDomainCredentialsToSupabaseInBackground(dom, meta, 'logged_in');
        }
      }
    }
  } catch (err) {
    console.warn('[DashboardStore] syncWebsiteLoginsWithSupabase warning:', err);
  }
}

export function recordTaskLoginActivity(
  domainOrUrl: string,
  taskContextText: string,
  agentSummaryText?: string
): void {
  const base = normalizeBaseDomain(domainOrUrl);
  if (!base || isTrackerOrInfraDomain(base)) return;

  const summary = String(agentSummaryText || '').trim();
  if (!summary) return;

  // Never record login metadata if the task failed, was stopped, or indicates login did not succeed
  if (
    /\b(?:fail|failed|unable|cannot|could\s+not|couldn't|error|invalid|incorrect|expired|stopped|aborted|cancel|cancelled|leave\s+it|not\s+logged\s+in|not\s+signed\s+in|unauthenticated|didn't\s+work|did\s+not\s+work|blocked|try\s+again|awaiting|please\s+provide)\b/i.test(
      summary
    )
  ) {
    return;
  }

  // Only record account hints from task text if the agent summary positively confirms a successful login
  const confirmedLogin =
    /\b(?:logged\s+in|signed\s+in|authenticated|login\s+successful|successfully\s+logged|welcome\s+back|account\s+is\s+active)\b/i.test(
      summary
    );
  if (!confirmedLogin) {
    return;
  }

  const combinedText = `${taskContextText || ''}\n${summary}`;
  const phoneMatches = combinedText.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/g);
  let detectedPhone: string | undefined;
  if (phoneMatches) {
    for (const pm of phoneMatches) {
      const clean = normalizeIndianPhone(pm);
      if (clean) {
        detectedPhone = clean;
        break;
      }
    }
  }

  const emailMatch = combinedText.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
  const detectedEmail = emailMatch?.[1] ? normalizeEmail(emailMatch[1]) || undefined : undefined;

  let detectedUsername: string | undefined;
  const userMatch = combinedText.match(
    /\b(?:username|user\s*id|login\s*id|uan|pan)\s*(?:is|=|:)\s*["']?([a-zA-Z0-9._@-]{4,32})["']?/i
  );
  if (userMatch?.[1] && !/^(?:password|otp|code|login|with|using)$/i.test(userMatch[1])) {
    detectedUsername = userMatch[1].trim();
  }

  // Extract explicit password if user supplied it in taskContextText (strictly excluding numeric OTPs)
  let detectedPassword: string | undefined;
  const passMatch = String(taskContextText || '').match(
    /\b(?:password|passwd|pwd)\s*(?:is|=|:)\s*["']?([^\s"',;]{4,64})["']?/i
  );
  if (passMatch?.[1]) {
    detectedPassword = sanitizeStoredPassword(passMatch[1], 'password');
  }

  let detectedName: string | undefined;
  const namePatterns = [
    /account\s+name\s+["']?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)["']?/i,
    /logged\s+in\s+as\s+["']?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)["']?/i,
    /welcome\s+back,?\s+["']?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)["']?/i,
    /under\s+the\s+name\s+["']?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)["']?/i,
  ];
  const stopWords = new Set(['using', 'with', 'on', 'via', 'from', 'the', 'your', 'flipkart', 'blinkit', 'amazon', 'swiggy', 'zomato', 'zepto', 'user', 'account']);
  for (const pat of namePatterns) {
    const m = summary.match(pat);
    if (m?.[1]) {
      const words = m[1]
        .trim()
        .split(/\s+/)
        .filter((w) => !stopWords.has(w.toLowerCase()));
      if (words.length > 0) {
        detectedName = words.join(' ');
        break;
      }
    }
  }

  if (!detectedPhone && !detectedEmail && !detectedName && !detectedUsername && !detectedPassword) return;

  const existing = storeCache.domainAccountMetadata[base] || { updatedAt: new Date().toISOString() };
  const mergedPassword = detectedPassword || existing.password;
  const usedOtpFlow = /\botp\b|verification\s*code/i.test(combinedText) && !mergedPassword;
  const resolvedAuthMethod: 'password' | 'otp_only' | 'session' = mergedPassword
    ? 'password'
    : usedOtpFlow
    ? 'otp_only'
    : existing.authMethod || 'otp_only';

  const updatedMeta: DomainAccountMeta = {
    phone: detectedPhone || existing.phone,
    email: detectedEmail || existing.email,
    username: detectedUsername || existing.username,
    password: resolvedAuthMethod === 'otp_only' ? undefined : mergedPassword,
    accountName: detectedName || existing.accountName,
    userId: existing.userId || detectedUsername,
    siteName: existing.siteName || SITE_LABELS[base]?.name || base.charAt(0).toUpperCase() + base.slice(1),
    category: existing.category || inferSiteCategory(base),
    authMethod: resolvedAuthMethod,
    loginUrl: existing.loginUrl,
    notes: existing.notes,
    autoRelogin: existing.autoRelogin !== false,
    storedInSupabase: true,
    agentVerifiedLogin: existing.agentVerifiedLogin ?? true,
    updatedAt: new Date().toISOString(),
  };

  storeCache.domainAccountMetadata[base] = updatedMeta;
  saveStoreToDisk();
  persistDomainCredentialsToSupabaseInBackground(base, updatedMeta, 'logged_in');
}

export function registerAgentWebsiteLogin(params: {
  domainOrUrl: string;
  siteName?: string;
  category?: string;
  authMethod?: 'password' | 'otp_only' | 'session';
  username?: string;
  phone?: string;
  email?: string;
  password?: string;
  accountName?: string;
  userId?: string;
  loginUrl?: string;
  notes?: string;
  autoRelogin?: boolean;
}): WebsiteLoginItem | null {
  syncStoreFromDiskIfNewer();
  const base = normalizeBaseDomain(params.domainOrUrl);
  if (!base || isTrackerOrInfraDomain(base)) return null;

  // Un-revoke the domain since the agent or user just confirmed/saved a login
  delete storeCache.revokedDomains[base];
  if (base === 'blinkit.com') {
    delete storeCache.revokedDomains['grofers.com'];
  }

  const now = new Date().toISOString();
  const existing = storeCache.domainAccountMetadata[base];

  const cleanPhone = params.phone
    ? normalizeIndianPhone(params.phone) || params.phone.trim()
    : undefined;
  const cleanEmail = params.email
    ? normalizeEmail(params.email) || params.email.trim()
    : undefined;
  const cleanUsername = params.username?.trim() || undefined;
  const cleanName = params.accountName?.trim() || undefined;
  const cleanUserId = params.userId?.trim() || cleanUsername || undefined;
  const cleanLoginUrl = params.loginUrl?.trim() || undefined;
  const cleanNotes = params.notes?.trim() || undefined;

  const mergedPhone = cleanPhone || existing?.phone;
  const mergedEmail = cleanEmail || existing?.email;
  const mergedUsername = cleanUsername || existing?.username;
  const mergedName = cleanName || existing?.accountName;
  const mergedUserId = cleanUserId || existing?.userId;

  const candidatePassword = sanitizeStoredPassword(
    params.password !== undefined ? params.password : existing?.password,
    params.authMethod
  );

  const resolvedAuthMethod: 'password' | 'otp_only' | 'session' =
    params.authMethod === 'otp_only'
      ? 'otp_only'
      : candidatePassword
      ? 'password'
      : params.authMethod || existing?.authMethod || (mergedPhone || mergedEmail || mergedUsername ? 'otp_only' : 'session');

  const finalPassword = resolvedAuthMethod === 'otp_only' ? undefined : candidatePassword;

  const metaLabel = SITE_LABELS[base] || {
    name:
      params.siteName?.trim() ||
      existing?.siteName ||
      base.charAt(0).toUpperCase() + base.slice(1),
    category: inferSiteCategory(base, params.category || existing?.category),
  };
  const resolvedSiteName = params.siteName?.trim() || existing?.siteName || metaLabel.name;
  const resolvedCategory = params.category?.trim() || existing?.category || metaLabel.category;

  const updatedMeta: DomainAccountMeta = {
    phone: mergedPhone,
    email: mergedEmail,
    username: mergedUsername,
    password: finalPassword,
    accountName: mergedName,
    userId: mergedUserId,
    siteName: resolvedSiteName,
    category: resolvedCategory,
    authMethod: resolvedAuthMethod,
    loginUrl: cleanLoginUrl || existing?.loginUrl,
    notes: cleanNotes !== undefined ? cleanNotes : existing?.notes,
    autoRelogin: params.autoRelogin !== undefined ? params.autoRelogin : existing?.autoRelogin !== false,
    storedInSupabase: true,
    agentVerifiedLogin: true,
    updatedAt: now,
  };

  storeCache.domainAccountMetadata[base] = updatedMeta;

  const accountHint = formatCombinedAccountHint({
    phone: mergedPhone,
    email: mergedEmail,
    name: mergedName || mergedUsername,
    userId: mergedUserId,
    fallbackHint: storeCache.knownDomains[base]?.accountHint || 'Authenticated Browser Session',
  });

  storeCache.knownDomains[base] = {
    siteName: resolvedSiteName,
    accountHint,
    lastActiveAt: now,
  };

  saveStoreToDisk();
  persistDomainCredentialsToSupabaseInBackground(base, updatedMeta, 'logged_in');

  const allItems = buildWebsiteLoginItems();
  return (
    allItems.find((item) => item.domain === base) || {
      domain: base,
      siteName: resolvedSiteName,
      category: resolvedCategory,
      loginStatus: 'logged_in',
      accountHint,
      cookieCount: 1,
      authCookies: ['agent_verified_login'],
      hasLocalStorage: true,
      lastActiveAt: now,
      authMethod: resolvedAuthMethod,
      username: mergedUsername,
      email: mergedEmail,
      phone: mergedPhone,
      password: finalPassword,
      hasPassword: Boolean(finalPassword),
      accountName: mergedName,
      userId: mergedUserId,
      loginUrl: updatedMeta.loginUrl,
      notes: updatedMeta.notes,
      autoRelogin: updatedMeta.autoRelogin,
      storedInSupabase: true,
    }
  );
}

/**
 * Allows the user (via Control Center Add/Edit Credentials modal) to create or update
 * stored website credentials in Supabase and local store.
 */
export function upsertSavedWebsiteCredentials(params: {
  domainOrUrl: string;
  siteName?: string;
  category?: string;
  authMethod?: 'password' | 'otp_only' | 'session';
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  accountName?: string;
  userId?: string;
  loginUrl?: string;
  notes?: string;
  autoRelogin?: boolean;
}): WebsiteLoginItem | null {
  syncStoreFromDiskIfNewer();
  const base = normalizeBaseDomain(params.domainOrUrl) || String(params.domainOrUrl || '').trim().toLowerCase();
  if (!base || isTrackerOrInfraDomain(base)) return null;

  delete storeCache.revokedDomains[base];
  const now = new Date().toISOString();
  const existing = storeCache.domainAccountMetadata[base];

  const cleanPhone =
    params.phone !== undefined
      ? params.phone.trim()
        ? normalizeIndianPhone(params.phone) || params.phone.trim()
        : undefined
      : existing?.phone;
  const cleanEmail =
    params.email !== undefined
      ? params.email.trim()
        ? normalizeEmail(params.email) || params.email.trim()
        : undefined
      : existing?.email;
  const cleanUsername =
    params.username !== undefined ? params.username.trim() || undefined : existing?.username;
  const cleanName =
    params.accountName !== undefined ? params.accountName.trim() || undefined : existing?.accountName;
  const cleanUserId =
    params.userId !== undefined ? params.userId.trim() || undefined : cleanUsername || existing?.userId;
  const cleanLoginUrl =
    params.loginUrl !== undefined ? params.loginUrl.trim() || undefined : existing?.loginUrl;
  const cleanNotes =
    params.notes !== undefined ? params.notes.trim() || undefined : existing?.notes;

  const requestedMethod = params.authMethod || existing?.authMethod || 'password';
  const rawPass =
    params.password !== undefined
      ? params.password.trim() || undefined
      : existing?.password;
  const finalPassword = sanitizeStoredPassword(rawPass, requestedMethod);
  const resolvedAuthMethod: 'password' | 'otp_only' | 'session' =
    requestedMethod === 'otp_only'
      ? 'otp_only'
      : finalPassword
      ? 'password'
      : cleanPhone || cleanEmail || cleanUsername
      ? 'otp_only'
      : 'session';

  const metaLabel = SITE_LABELS[base] || {
    name:
      params.siteName?.trim() ||
      existing?.siteName ||
      base.charAt(0).toUpperCase() + base.slice(1),
    category: inferSiteCategory(base, params.category || existing?.category),
  };
  const resolvedSiteName = params.siteName?.trim() || existing?.siteName || metaLabel.name;
  const resolvedCategory = params.category?.trim() || existing?.category || metaLabel.category;

  const updatedMeta: DomainAccountMeta = {
    phone: cleanPhone,
    email: cleanEmail,
    username: cleanUsername,
    password: resolvedAuthMethod === 'otp_only' ? undefined : finalPassword,
    accountName: cleanName,
    userId: cleanUserId,
    siteName: resolvedSiteName,
    category: resolvedCategory,
    authMethod: resolvedAuthMethod,
    loginUrl: cleanLoginUrl,
    notes: cleanNotes,
    autoRelogin: params.autoRelogin !== undefined ? Boolean(params.autoRelogin) : existing?.autoRelogin !== false,
    storedInSupabase: true,
    agentVerifiedLogin: existing?.agentVerifiedLogin ?? true,
    updatedAt: now,
  };

  storeCache.domainAccountMetadata[base] = updatedMeta;

  const accountHint = formatCombinedAccountHint({
    phone: cleanPhone,
    email: cleanEmail,
    name: cleanName || cleanUsername,
    userId: cleanUserId,
    fallbackHint: finalPassword ? 'Password Auto-Login Ready' : 'OTP Identifier Saved',
  });

  storeCache.knownDomains[base] = {
    siteName: resolvedSiteName,
    accountHint,
    lastActiveAt: now,
  };

  saveStoreToDisk();
  persistDomainCredentialsToSupabaseInBackground(base, updatedMeta, 'logged_in');

  const allItems = buildWebsiteLoginItems();
  return allItems.find((item) => item.domain === base) || null;
}

/**
 * Looks up stored Supabase website login credentials for a given domain or URL,
 * returning structured details so the agent can automatically re-login or pre-fill identifiers.
 */
export function lookupWebsiteCredentialsForDomain(domainOrUrl?: string): {
  matched: Array<{ domain: string; meta: DomainAccountMeta }>;
  formattedSummary: string;
} {
  syncStoreFromDiskIfNewer();
  const qBase = domainOrUrl ? normalizeBaseDomain(domainOrUrl) : '';
  const qRaw = String(domainOrUrl || '').trim().toLowerCase();

  const allEntries: Array<{ domain: string; meta: DomainAccountMeta }> = [];
  for (const [dom, meta] of Object.entries(storeCache.domainAccountMetadata)) {
    if (!meta || storeCache.revokedDomains[dom]) continue;
    if (meta.autoRelogin === false) continue;
    if (!meta.phone && !meta.email && !meta.username && !meta.password) continue;
    allEntries.push({ domain: dom, meta });
  }

  const matched = !qRaw
    ? allEntries
    : allEntries.filter(({ domain, meta }) => {
        if (qBase && (domain === qBase || domain.includes(qBase) || qBase.includes(domain))) {
          return true;
        }
        const hay = `${domain} ${meta.siteName || ''} ${meta.category || ''} ${meta.loginUrl || ''}`.toLowerCase();
        return hay.includes(qRaw);
      });

  const list = matched.length > 0 ? matched : allEntries;
  if (list.length === 0) {
    return {
      matched: [],
      formattedSummary: 'No saved website login credentials found in Supabase for this domain.',
    };
  }

  const lines = list.map(({ domain, meta }) => {
    const parts: string[] = [`- **${meta.siteName || domain}** (\`${domain}\`)`];
    parts.push(
      `Auth Mode: ${
        meta.password
          ? 'PASSWORD AUTO-LOGIN (Auto-fill identifier + password & submit when logged out)'
          : 'OTP / CODE PRE-FILL ONLY (Pre-fill identifier & click Send OTP first, then call ask_user for the live OTP)'
      }`
    );
    if (meta.username) parts.push(`Username/ID: "${meta.username}"`);
    if (meta.email) parts.push(`Email: "${meta.email}"`);
    if (meta.phone) parts.push(`Phone: "${meta.phone}"`);
    if (meta.password) parts.push(`Password: "${meta.password}"`);
    if (meta.accountName) parts.push(`Holder: "${meta.accountName}"`);
    if (meta.loginUrl) parts.push(`Login URL: ${meta.loginUrl}`);
    if (meta.notes) parts.push(`Notes: ${meta.notes}`);
    return parts.join(' | ');
  });

  return {
    matched,
    formattedSummary: lines.join('\n'),
  };
}

export function buildWebsiteCredentialsSystemPromptContext(currentBrowserUrl?: string): string {
  syncStoreFromDiskIfNewer();
  const entries: Array<{ domain: string; meta: DomainAccountMeta }> = [];
  for (const [dom, meta] of Object.entries(storeCache.domainAccountMetadata)) {
    if (!meta || storeCache.revokedDomains[dom] || meta.autoRelogin === false) continue;
    if (!meta.phone && !meta.email && !meta.username && !meta.password) continue;
    entries.push({ domain: dom, meta });
  }

  const header =
    '\n\n[Supabase Saved Website Login Credentials (Auto-Recall for Logged-Out Websites & Government Portals)]:';
  const rules = [
    '- 🔐 AUTOMATIC LOGIN CREDENTIAL CAPTURE & RECALL RULES:',
    '  1. **When Logging In Succeeds (`register_website_login`)**:',
    '     * Whenever you log into ANY website (government portals, e-commerce, dashboards, utilities), call `register_website_login` immediately once signed in.',
    '     * Pass all fixed login identifiers used (`username`, `email`, `phone`, `userId`, `siteName`, `loginUrl`).',
    '     * If the website uses a **fixed password**, also pass `password` and `authMethod: "password"` so Windface can automatically re-login if the site logs out later!',
    '     * 🚫 **STRICT OTP EXCLUSION RULE**: NEVER store or pass an OTP, SMS code, or email verification code in the `password` field! For OTP-based websites, pass `authMethod: "otp_only"` and only pass the fixed `phone`, `email`, or `username`.',
    '  2. **When Visiting a Website That Has Logged Out / Session Expired**:',
    '     * Check the saved credentials below (or call `lookup_website_credentials`).',
    '     * **If `Password` is stored (`PASSWORD AUTO-LOGIN`)**: Immediately fill the saved `username` / `email` / `phone` AND `password` using `browser_batch_actions` and submit the login form automatically without asking the user! (If a government portal also has a visual CAPTCHA on the login screen, pre-fill the saved username and password first, then read/solve the CAPTCHA or ask the user only for the CAPTCHA text if unreadable.)',
    '     * **If `OTP / CODE PRE-FILL ONLY` (`otp_only`)**: Immediately type the saved `phone`, `email`, or `username` into the login field and click "Send OTP" / "Continue" in 1 step BEFORE calling `ask_user` to ask the user for the newly sent OTP!',
  ];

  if (entries.length === 0) {
    return `${header}\n${rules.join('\n')}\n- Currently Saved Website Credentials in Supabase: None yet.`;
  }

  const currentDomain = currentBrowserUrl ? normalizeBaseDomain(currentBrowserUrl) : '';
  const credLines = entries.map(({ domain, meta }) => {
    const isActiveDomain = Boolean(currentDomain && (domain === currentDomain || currentDomain.includes(domain)));
    const prefix = isActiveDomain ? '⚡ [ACTIVE PAGE MATCH] ' : '- ';
    const details: string[] = [];
    if (meta.username) details.push(`username="${meta.username}"`);
    if (meta.email) details.push(`email="${meta.email}"`);
    if (meta.phone) details.push(`phone="${meta.phone}"`);
    if (meta.password) details.push(`password="${meta.password}"`);
    if (meta.accountName) details.push(`accountName="${meta.accountName}"`);
    if (meta.loginUrl) details.push(`loginUrl="${meta.loginUrl}"`);
    if (meta.notes) details.push(`notes="${meta.notes}"`);
    const modeTag = meta.password ? 'PASSWORD_AUTO_LOGIN' : 'OTP_IDENTIFIER_PREFILL';
    return `${prefix}${meta.siteName || domain} (${domain}) [${modeTag}]: ${details.join(', ')}`;
  });

  return `${header}\n${rules.join('\n')}\nCurrently Saved Website Credentials in Supabase (Revocable by User in Control Center):\n${credLines.join('\n')}`;
}

export function getVaultDocuments(): VaultDocument[] {
  syncStoreFromDiskIfNewer();
  return storeCache.vault;
}

export async function syncVaultWithSupabase(): Promise<VaultDocument[]> {
  syncStoreFromDiskIfNewer();
  try {
    const remoteCards = await fetchVaultCardsFromSupabase();
    if (Array.isArray(remoteCards) && remoteCards.length > 0) {
      const mergedMap = new Map<string, VaultDocument>();
      for (const local of storeCache.vault) {
        if (LEGACY_DUMMY_VAULT_IDS.has(local.id) || isSinglePhoneOrLightweightFactCard(local).isLightweight) {
          deleteVaultCardFromSupabase(local.id).catch(() => {});
          continue;
        }
        mergedMap.set(local.id, local);
      }
      for (const rc of remoteCards) {
        if (!rc || !rc.id) continue;
        if (LEGACY_DUMMY_VAULT_IDS.has(String(rc.id))) {
          deleteVaultCardFromSupabase(String(rc.id)).catch(() => {});
          continue;
        }
        const check = isSinglePhoneOrLightweightFactCard(rc);
        if (check.isLightweight) {
          if (check.memoryFact) {
            appendAgentMemoryFact(check.memoryFact);
          }
          deleteVaultCardFromSupabase(String(rc.id)).catch(() => {});
          continue;
        }
        const normalized: VaultDocument = {
          id: String(rc.id),
          heading: String(rc.heading || rc.title || 'Vault File').trim(),
          title: String(rc.title || rc.heading || 'Vault File').trim(),
          description: String(
            rc.description ||
              rc.notes ||
              `${rc.docType || 'Official Record'}${rc.holderName ? ' · ' + rc.holderName : ''}`
          ).trim(),
          category: rc.category || 'personal_info',
          docType: String(rc.docType || 'Official Record').trim(),
          holderName: String(rc.holderName || '').trim(),
          identifierNumber: String(rc.identifierNumber || '').trim(),
          issuedBy: rc.issuedBy ? String(rc.issuedBy).trim() : '',
          validUntil: rc.validUntil ? String(rc.validUntil).trim() : 'Active',
          notes: rc.notes ? String(rc.notes).trim() : '',
          fields: rc.fields && typeof rc.fields === 'object' ? rc.fields : {},
          agentPermission: rc.agentPermission || 'allowed',
          createdBy: rc.createdBy || 'agent',
          createdAt: rc.createdAt || rc.updatedAt || new Date().toISOString(),
          updatedAt: rc.updatedAt || new Date().toISOString(),
        };
        const existing = mergedMap.get(normalized.id);
        if (!existing || new Date(normalized.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
          mergedMap.set(normalized.id, normalized);
        }
      }
      storeCache.vault = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      saveStoreToDisk();
    }
  } catch (err) {
    console.warn('[Vault] Failed to sync with Supabase:', err);
  }
  return storeCache.vault;
}

export function upsertVaultDocument(
  doc: Partial<VaultDocument> & { heading?: string; title?: string; docType?: string }
): VaultDocument {
  syncStoreFromDiskIfNewer();
  const now = new Date().toISOString();
  const resolvedHeading = String(doc.heading || doc.title || 'Untitled Vault Card').trim();
  const resolvedDocType = String(doc.docType || 'Official Record').trim();

  // Check if an existing card matches by id or exact normalized heading
  let existingIdx = doc.id ? storeCache.vault.findIndex((v) => v.id === doc.id) : -1;
  if (existingIdx < 0) {
    existingIdx = storeCache.vault.findIndex(
      (v) => v.heading.toLowerCase() === resolvedHeading.toLowerCase()
    );
  }

  const prev = existingIdx >= 0 ? storeCache.vault[existingIdx] : undefined;
  const id = prev?.id || doc.id || `vault-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const resolvedFields: Record<string, string> = {
    ...(prev?.fields || {}),
    ...(doc.fields || {}),
  };

  const resolvedDescription = String(
    doc.description ||
      prev?.description ||
      doc.notes ||
      `${resolvedDocType}${doc.holderName ? ' for ' + doc.holderName : ''}`
  ).trim();

  const resolvedImageDataUrl = doc.sourceImageDataUrl || prev?.sourceImageDataUrl || undefined;

  const item: VaultDocument = {
    id,
    heading: resolvedHeading,
    title: resolvedHeading,
    description: resolvedDescription,
    category: (doc.category as VaultCategory) || prev?.category || 'personal_info',
    docType: resolvedDocType,
    holderName: (doc.holderName ?? prev?.holderName ?? '').trim(),
    identifierNumber: (doc.identifierNumber ?? prev?.identifierNumber ?? '').trim(),
    issuedBy: (doc.issuedBy ?? prev?.issuedBy ?? '').trim(),
    validUntil: (doc.validUntil ?? prev?.validUntil ?? 'Active').trim(),
    notes: (doc.notes ?? prev?.notes ?? '').trim(),
    fields: resolvedFields,
    ...(resolvedImageDataUrl ? { sourceImageDataUrl: resolvedImageDataUrl } : {}),
    agentPermission: doc.agentPermission || prev?.agentPermission || 'allowed',
    createdBy: doc.createdBy || prev?.createdBy || 'agent',
    createdAt: prev?.createdAt || doc.createdAt || now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    storeCache.vault[existingIdx] = item;
  } else {
    storeCache.vault.unshift(item);
  }
  saveStoreToDisk();
  saveVaultCardToSupabase(item).catch(() => {});
  return item;
}

export function updateVaultPermission(id: string, permission: VaultPermission): VaultDocument | null {
  syncStoreFromDiskIfNewer();
  const item = storeCache.vault.find((v) => v.id === id);
  if (!item) return null;
  item.agentPermission = permission;
  item.updatedAt = new Date().toISOString();
  saveStoreToDisk();
  saveVaultCardToSupabase(item).catch(() => {});
  return item;
}

export function deleteVaultDocument(id: string): boolean {
  syncStoreFromDiskIfNewer();
  const target = storeCache.vault.find(
    (v) => v.id === id || v.heading.toLowerCase() === id.toLowerCase()
  );
  const targetId = target?.id || id;
  const before = storeCache.vault.length;
  storeCache.vault = storeCache.vault.filter((v) => v.id !== targetId);
  deleteVaultCardFromSupabase(targetId).catch(() => {});
  if (storeCache.vault.length !== before) {
    saveStoreToDisk();
    return true;
  }
  return false;
}

export function lookupVaultDetailsForQuery(query?: string): {
  matchedCards: VaultDocument[];
  formattedSummary: string;
} {
  syncStoreFromDiskIfNewer();
  const allowed = storeCache.vault.filter((v) => v.agentPermission === 'allowed');
  const q = String(query || '').trim().toLowerCase();

  const matchedCards = !q
    ? allowed
    : allowed.filter((d) => {
        const hay = [
          d.heading,
          d.title,
          d.description,
          d.category,
          d.docType,
          d.holderName,
          d.identifierNumber,
          d.issuedBy || '',
          d.notes || '',
          ...Object.entries(d.fields || {}).map(([k, v]) => `${k} ${v}`),
        ]
          .join(' ')
          .toLowerCase();
        const words = q.split(/\s+/).filter((w) => w.length >= 2);
        return words.length === 0 || words.some((w) => hay.includes(w));
      });

  const targetList = matchedCards.length > 0 ? matchedCards : allowed;
  if (targetList.length === 0) {
    return {
      matchedCards: [],
      formattedSummary: 'No allowed Vault cards are currently stored in the Vault.',
    };
  }

  const lines = targetList.map((d) => {
    const extra = d.fields
      ? Object.entries(d.fields)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ')
      : '';
    return `- [${d.id}] "${d.heading}" (${d.docType}) — ${d.description}${
      d.holderName ? ` | Holder="${d.holderName}"` : ''
    }${d.identifierNumber ? ` | Primary ID/Ref="${d.identifierNumber}"` : ''}${
      extra ? ` | Details: { ${extra} }` : ''
    }${d.notes ? ` | Notes: ${d.notes}` : ''}`;
  });

  return {
    matchedCards: targetList,
    formattedSummary: lines.join('\n'),
  };
}

/**
 * Checks if an `ask_user` question is asking for personal, contact, delivery, or official ID
 * details that are ALREADY available in the user's allowed Vault cards (or `soul.md` directives).
 * Returns null if the question is a live interactive roadblock (OTP, 2FA, CAPTCHA, payment confirmation)
 * or if no matching Vault detail is found.
 */
export function findVaultAutoResolutionForQuestion(
  question: string,
  soulContent?: string
): string | null {
  const q = String(question || '').trim();
  if (!q) return null;

  // Never auto-resolve genuine live single-use roadblocks (OTP, 2FA, captcha, payment confirmation, password)
  if (
    /\b(?:otp|one[-\s]?time\s*password|verification\s*code|security\s*code|code\s+sent|4[-\s]?digit|6[-\s]?digit|2fa|two[-\s]?factor|captcha|password|passcode|cvv|mpin|upi\s*pin|confirm\s+(?:the\s+)?payment)\b/i.test(
      q
    )
  ) {
    return null;
  }

  syncStoreFromDiskIfNewer();
  const allowed = storeCache.vault.filter((v) => v.agentPermission === 'allowed');
  const askFirst = storeCache.vault.filter((v) => v.agentPermission === 'ask_first');

  // If the question specifically matches an `ask_first` card, allow `ask_user` to proceed to the user
  if (askFirst.length > 0) {
    for (const af of askFirst) {
      if (q.toLowerCase().includes(af.heading.toLowerCase()) || q.toLowerCase().includes(af.docType.toLowerCase())) {
        return null;
      }
    }
  }

  const asksPhone = /\b(?:phone|mobile|contact\s*number|whatsapp\s*number|cell\s*number|number\s+to\s+log\s*in|phone\s*number)\b/i.test(q);
  const asksAddress = /\b(?:address|delivery\s*location|shipping\s*address|residential|flat|house\s*no|street|locality|landmark|where\s+should\s+i\s+deliver)\b/i.test(q);
  const asksPin = /\b(?:pin\s*code|pincode|postal\s*code|zip\s*code)\b/i.test(q);
  const asksEmail = /\b(?:email|e-mail|gmail\s*address)\b/i.test(q);
  const asksName = /\b(?:full\s*name|your\s*name|recipient\s*name|holder\s*name)\b/i.test(q);
  const asksIdDoc = /\b(?:aadhaar|aadhar|pan\s*(?:card|number)?|passport|driving\s*licen[cs]e|voter\s*id|gstin|gst\s*number|date\s*of\s*birth|\bdob\b)\b/i.test(q);

  if (!asksPhone && !asksAddress && !asksPin && !asksEmail && !asksName && !asksIdDoc) {
    return null;
  }

  const matchedDetails: string[] = [];

  for (const d of allowed) {
    const cardText = [
      d.heading,
      d.description,
      d.docType,
      d.holderName,
      d.identifierNumber,
      d.notes || '',
      ...Object.entries(d.fields || {}).map(([k, v]) => `${k}: ${v}`),
    ].join(' | ');

    let cardMatches = false;
    if (asksPhone && /(?:\+?91[\s-]?)?[6-9]\d{9}\b|phone|mobile|contact/i.test(cardText)) {
      cardMatches = true;
    }
    if (asksAddress && (d.category === 'address' || /address|flat|house|street|road|city|state|locality|delivery/i.test(cardText))) {
      cardMatches = true;
    }
    if (asksPin && (/\b[1-8]\d{5}\b/.test(cardText) || /pin\s*code|pincode|postal|zip/i.test(cardText))) {
      cardMatches = true;
    }
    if (asksEmail && /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(cardText)) {
      cardMatches = true;
    }
    if (asksName && (d.holderName || /name/i.test(cardText))) {
      cardMatches = true;
    }
    if (
      asksIdDoc &&
      (d.category === 'government_id' ||
        d.category === 'financial' ||
        /aadhaar|aadhar|pan|passport|licen[cs]e|voter|gstin|dob|birth/i.test(cardText))
    ) {
      cardMatches = true;
    }

    if (cardMatches) {
      const extra = d.fields
        ? Object.entries(d.fields)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
        : '';
      matchedDetails.push(
        `• Vault Card "${d.heading}" (${d.docType}): ${d.description}${
          d.holderName ? ` | Holder="${d.holderName}"` : ''
        }${d.identifierNumber ? ` | ID/Ref="${d.identifierNumber}"` : ''}${
          extra ? ` | Fields: { ${extra} }` : ''
        }${d.notes ? ` | Notes: ${d.notes}` : ''}`
      );
    }
  }

  // Also check Agent Memory and soul.md Section 10 Live User Directives for saved details
  const combinedMemoryText = `${storeCache.agentMemory || ''}\n${soulContent || ''}`.trim();
  if (asksPhone && combinedMemoryText) {
    const phoneMatches = Array.from(
      combinedMemoryText.matchAll(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/g)
    );
    if (phoneMatches.length > 0) {
      const latestPhone = phoneMatches[phoneMatches.length - 1][1];
      matchedDetails.push(`• Saved Agent Memory / User Directive: Phone Number = ${latestPhone}`);
    }
  }
  if (asksEmail && combinedMemoryText) {
    const emailMatches = Array.from(
      combinedMemoryText.matchAll(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g)
    );
    if (emailMatches.length > 0) {
      const latestEmail = emailMatches[emailMatches.length - 1][1];
      matchedDetails.push(`• Saved Agent Memory: Email Address = ${latestEmail}`);
    }
  }

  if (matchedDetails.length === 0) {
    return null;
  }

  return `[Vault Auto-Lookup Result — Found in User's Vault!]:
You called \`ask_user\` with: "${q}", but the requested information is ALREADY stored in the user's Vault:
${matchedDetails.join('\n')}
⚡ VAULT-FIRST EXECUTION RULE: Use these exact details from the Vault immediately to fill the form/field and continue the task WITHOUT asking the user! (Only call \`ask_user\` if you now reach a live OTP / verification code screen.)`;
}

export function buildVaultSystemPromptContext(): string {
  syncStoreFromDiskIfNewer();
  const allowed = storeCache.vault.filter((v) => v.agentPermission === 'allowed');
  const askFirst = storeCache.vault.filter((v) => v.agentPermission === 'ask_first');

  const lines: string[] = [
    '\n\n[Supabase Personal Vault — Multi-Field Important Documents & Records]:',
    '- You have direct access to the user\'s **Vault** (persisted in Supabase) via `vault_lookup_details`, `vault_list_cards`, `vault_save_card`, and `vault_delete_card`, AND to **Persistent Agent Memory** via `memory_save_fact`.',
    '- 🧠 STRICT BOUNDARY: AGENT MEMORY vs. PERSONAL VAULT:',
    '  1. **Persistent Agent Memory (`memory_save_fact`)**: The EXCLUSIVE place for lightweight single-value facts and preferences — such as a **Phone / Mobile Number (10 digits)**, standalone **Email Address**, **Preferred Name**, or **Standing Rules/Preferences**. NEVER create a Vault card (`vault_save_card`) for a standalone phone number or a few digits!',
    '  2. **Personal Vault (`vault_save_card`)**: Reserved EXCLUSIVELY for rich, multi-field important content and official documents — such as **Government IDs (Aadhaar, PAN, Passport, Driving Licence, Voter ID)**, **Complete Multi-Field Physical/Delivery Addresses**, **Financial / Tax / GSTIN / Bank / Invoice Records**, **Multi-Field Personal Profiles**, and **Official Certificates / Document Images**.',
    '- 🔍 MANDATORY MEMORY & VAULT LOOKUP BEFORE ASKING USER (`ask_user`):',
    '  * Whenever a task requires any user detail — such as **Phone / Mobile Number** (check `[Persistent Agent Memory]` first!), **Delivery / Residential / Office Address**, **PIN Code / Zip Code**, **City / State**, **Full Name**, **Email Address**, **Date of Birth**, **Government ID (Aadhaar, PAN, Passport, Driving Licence, Voter ID)**, or **GSTIN / Billing Details** — you MUST check **Persistent Agent Memory** and the **Vault** FIRST before calling `ask_user`!',
    '  * If the needed detail exists in Persistent Agent Memory or an `allowed` Vault card, **use it automatically and immediately** without asking the user.',
    '  * ONLY call `ask_user` when the required detail is genuinely missing from both Agent Memory and the Vault, OR when you need a live interactive input that cannot be pre-stored (such as a real-time **OTP / 2FA verification code** or live **CAPTCHA**).',
    '- MULTIMODAL IMAGE VIEWING & DOCUMENT EXTRACTION: Whenever the user shares an image of a document — such as a Government ID (Aadhaar, PAN, Passport, Driving Licence, Voter ID), Address Proof / Utility Bill / Shipping Label, Student/Employee ID, Financial/Tax/GST/Bank/Invoice document, or Official Certificate — OR shares multi-field address/document details in text, carefully extract all fields and save them to the Vault using `vault_save_card` with:',
    '  1. `heading`: A clear, well-titled front-page card heading (e.g., "Primary Home Delivery Address", "Aadhaar Card — Ashutosh Singh", "PAN Card — ABCDE1234F").',
    '  2. `description`: A concise 1–2 sentence front-page summary explaining what this Vault card holds.',
    '  3. `fields`: Clean, structured key-value pairs of all the details extracted from the text or image so when the user clicks the card in the Vault tab, every detail is neatly organized.',
  ];

  if (allowed.length === 0 && askFirst.length === 0) {
    lines.push('- Currently Stored Vault Cards: 0 cards in Vault.');
    return lines.join('\n');
  }

  if (allowed.length > 0) {
    lines.push('Currently Stored ALLOWED Vault Cards (Use these automatically BEFORE asking the user for anything!):');
    for (const d of allowed) {
      const extra = d.fields
        ? Object.entries(d.fields)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
        : '';
      lines.push(
        `- [${d.id}] "${d.heading}" (${d.docType}) — ${d.description}${d.holderName ? ` | Holder="${d.holderName}"` : ''}${d.identifierNumber ? ` | Primary ID/Ref="${d.identifierNumber}"` : ''}${extra ? ` | Details: { ${extra} }` : ''}${d.notes ? ` | Notes: ${d.notes}` : ''}`
      );
    }
  }
  if (askFirst.length > 0) {
    lines.push(
      'The following Vault cards require explicit user confirmation via `ask_user` BEFORE you type or submit them on an external website:'
    );
    for (const d of askFirst) {
      lines.push(`- [${d.id}] "${d.heading}" (${d.docType}): ${d.description} — Ask user before autofilling.`);
    }
  }
  return lines.join('\n');
}

export function getOAuthIntegrations(): OAuthIntegrationItem[] {
  syncStoreFromDiskIfNewer();
  return storeCache.integrations;
}

export function upsertOAuthIntegrationsCatalog(catalog: OAuthIntegrationItem[]): OAuthIntegrationItem[] {
  syncStoreFromDiskIfNewer();
  const existingMap = new Map<string, OAuthIntegrationItem>();
  for (const item of storeCache.integrations) {
    existingMap.set(item.id, item);
    if (item.id === 'google_calendar') existingMap.set('googlecalendar', item);
    if (item.id === 'google_drive') existingMap.set('googledrive', item);
    if (item.id === 'google_docs') existingMap.set('googledocs', item);
  }

  const seenIds = new Set<string>();
  const nextList: OAuthIntegrationItem[] = [];

  for (const catItem of catalog) {
    if (seenIds.has(catItem.id)) continue;
    seenIds.add(catItem.id);
    const prev = existingMap.get(catItem.id);
    if (prev && prev.status === 'connected') {
      nextList.push({
        ...catItem,
        status: 'connected',
        connectedAccount: prev.connectedAccount,
        connectedAt: prev.connectedAt,
        accessTokenPreview: prev.accessTokenPreview,
        connectedAccountId: prev.connectedAccountId,
      });
    } else {
      nextList.push({ ...catItem });
    }
  }

  // Do not remove any existing integration already stored
  const legacyAliases = new Set(['google_calendar', 'google_drive', 'google_docs']);
  for (const item of storeCache.integrations) {
    if (!seenIds.has(item.id) && !legacyAliases.has(item.id)) {
      seenIds.add(item.id);
      nextList.push(item);
    }
  }

  storeCache.integrations = nextList;
  saveStoreToDisk();
  return storeCache.integrations;
}

export function connectOAuthIntegration(
  id: string,
  accountEmailOrHandle: string,
  accessTokenPreview?: string,
  connectedAccountId?: string
): OAuthIntegrationItem | null {
  syncStoreFromDiskIfNewer();
  const normalizedId =
    id === 'google_calendar'
      ? 'googlecalendar'
      : id === 'google_drive'
      ? 'googledrive'
      : id === 'google_docs'
      ? 'googledocs'
      : id;
  let item = storeCache.integrations.find((i) => i.id === normalizedId || i.id === id);
  if (!item) {
    item = {
      id: normalizedId,
      provider: normalizedId,
      name: normalizedId.charAt(0).toUpperCase() + normalizedId.slice(1),
      category: 'Productivity',
      authMode: 'OAUTH2',
      description: `Composio integration for ${normalizedId}`,
      scopes: ['default'],
      authUrl: 'https://backend.composio.dev',
      status: 'connected',
    };
    storeCache.integrations.push(item);
  }
  item.status = 'connected';
  item.connectedAccount = accountEmailOrHandle.trim() || 'ashutoshrishi844101@gmail.com';
  item.connectedAt = new Date().toISOString();
  item.accessTokenPreview = accessTokenPreview || `comp_${Math.random().toString(36).slice(2, 10)}...`;
  item.connectedAccountId = connectedAccountId || item.connectedAccountId || `ca_${normalizedId}_${Date.now().toString(36)}`;
  saveStoreToDisk();
  return item;
}

export function disconnectOAuthIntegration(id: string): OAuthIntegrationItem | null {
  syncStoreFromDiskIfNewer();
  const normalizedId =
    id === 'google_calendar'
      ? 'googlecalendar'
      : id === 'google_drive'
      ? 'googledrive'
      : id === 'google_docs'
      ? 'googledocs'
      : id;
  const item = storeCache.integrations.find((i) => i.id === normalizedId || i.id === id);
  if (!item) return null;
  item.status = 'disconnected';
  delete item.connectedAccount;
  delete item.connectedAt;
  delete item.accessTokenPreview;
  delete item.connectedAccountId;
  saveStoreToDisk();
  return item;
}

export function buildWebsiteLoginItems(rawBrowserData?: {
  updatedAt?: string;
  cookies?: any[];
  origins?: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }>;
}): WebsiteLoginItem[] {
  syncStoreFromDiskIfNewer();
  const domainMap = new Map<
    string,
    {
      cookies: any[];
      authCookies: Set<string>;
      explicitlyLoggedOutCookie: boolean;
      hasLocalStorage: boolean;
      hasAuthenticatedStorage: boolean;
      phone?: string;
      email?: string;
      name?: string;
      userId?: string;
      accountHint: string;
      lastActiveAt: string;
    }
  >();

  for (const existingDom of Object.keys(storeCache.knownDomains)) {
    if (isTrackerOrInfraDomain(existingDom)) {
      delete storeCache.knownDomains[existingDom];
    }
  }

  const effectiveBrowserData = rawBrowserData ?? storeCache.browserCheckpoint;
  const hasLiveSnapshot = effectiveBrowserData !== undefined && effectiveBrowserData !== null;
  const cookies = Array.isArray(effectiveBrowserData?.cookies) ? effectiveBrowserData!.cookies : [];
  const origins = effectiveBrowserData?.origins || {};
  const updatedAt = effectiveBrowserData?.updatedAt || new Date().toISOString();

  for (const c of cookies) {
    const base = normalizeBaseDomain(c.domain || '');
    if (!base || isTrackerOrInfraDomain(base)) continue;
    let entry = domainMap.get(base);
    if (!entry) {
      entry = {
        cookies: [],
        authCookies: new Set(),
        explicitlyLoggedOutCookie: false,
        hasLocalStorage: false,
        hasAuthenticatedStorage: false,
        accountHint: '',
        lastActiveAt: updatedAt,
      };
      domainMap.set(base, entry);
    }
    entry.cookies.push(c);
    const cookieAuth = inspectCookieAuth(String(c.name || ''), String(c.value || ''), c.domain || base);
    if (cookieAuth.isExplicitlyLoggedOut) {
      entry.explicitlyLoggedOutCookie = true;
    }
    if (cookieAuth.isAuth) {
      entry.authCookies.add(c.name);
      if (cookieAuth.phone && !entry.phone) entry.phone = cookieAuth.phone;
      if (cookieAuth.email && !entry.email) entry.email = cookieAuth.email;
      if (cookieAuth.name && !entry.name) entry.name = cookieAuth.name;
      if (cookieAuth.userId && !entry.userId) entry.userId = cookieAuth.userId;
    }
  }

  for (const [originUrl, storageObj] of Object.entries(origins)) {
    const base = normalizeBaseDomain(originUrl);
    if (!base || isTrackerOrInfraDomain(base)) continue;
    let entry = domainMap.get(base);
    if (!entry) {
      entry = {
        cookies: [],
        authCookies: new Set(),
        explicitlyLoggedOutCookie: false,
        hasLocalStorage: false,
        hasAuthenticatedStorage: false,
        accountHint: '',
        lastActiveAt: updatedAt,
      };
      domainMap.set(base, entry);
    }
    const lsItems = Array.isArray(storageObj?.localStorage) ? storageObj.localStorage : [];
    const ssItems = Array.isArray(storageObj?.sessionStorage) ? storageObj.sessionStorage : [];
    if (lsItems.some((it) => it.name !== '__windface_profile__')) {
      entry.hasLocalStorage = true;
    }

    // If Flipkart cookies explicitly state `.LO` / `vs: "LO"` without any `.LI` cookie, ignore stale localStorage flags
    if (base === 'flipkart.com' && entry.explicitlyLoggedOutCookie && entry.authCookies.size === 0) {
      continue;
    }

    const authInspection = inspectOriginAuthStorage(lsItems, ssItems);
    if (authInspection.isAuthenticated) {
      entry.hasAuthenticatedStorage = true;
      if (authInspection.phone) entry.phone = authInspection.phone;
      if (authInspection.email) entry.email = authInspection.email;
      if (authInspection.name) entry.name = authInspection.name;
      if (authInspection.userId) entry.userId = authInspection.userId;
      if (authInspection.accountHint) {
        entry.accountHint = authInspection.accountHint;
      }
      for (const k of authInspection.authKeys) {
        entry.authCookies.add(k);
      }
    }
  }

  // Ensure agent-verified logins (registered via register_website_login tool) are represented in domainMap
  // unless the user revoked the domain or the live cookies explicitly prove the session logged out (e.g. Flipkart .LO)
  for (const [metaDom, metaVal] of Object.entries(storeCache.domainAccountMetadata)) {
    if (!metaVal?.agentVerifiedLogin || storeCache.revokedDomains[metaDom] || isTrackerOrInfraDomain(metaDom)) {
      continue;
    }
    let entry = domainMap.get(metaDom);
    if (entry && entry.explicitlyLoggedOutCookie && entry.authCookies.size === 0) {
      // Explicit logout cookie in browser marks session as logged out, while preserving saved Supabase credentials
      const hasSavedCreds = Boolean(
        metaVal.storedInSupabase || metaVal.password || metaVal.username || metaVal.email || metaVal.phone
      );
      if (hasSavedCreds) {
        metaVal.agentVerifiedLogin = false;
      } else {
        delete storeCache.domainAccountMetadata[metaDom];
        delete storeCache.knownDomains[metaDom];
      }
      continue;
    }
    if (!entry) {
      entry = {
        cookies: [],
        authCookies: new Set(['agent_verified_login']),
        explicitlyLoggedOutCookie: false,
        hasLocalStorage: true,
        hasAuthenticatedStorage: true,
        phone: metaVal.phone,
        email: metaVal.email,
        name: metaVal.accountName || metaVal.username,
        userId: metaVal.userId,
        accountHint: '',
        lastActiveAt: metaVal.updatedAt || updatedAt,
      };
      domainMap.set(metaDom, entry);
    } else {
      entry.authCookies.add('agent_verified_login');
      entry.hasAuthenticatedStorage = true;
      if (metaVal.phone && !entry.phone) entry.phone = metaVal.phone;
      if (metaVal.email && !entry.email) entry.email = metaVal.email;
      if ((metaVal.accountName || metaVal.username) && !entry.name) {
        entry.name = metaVal.accountName || metaVal.username;
      }
      if (metaVal.userId && !entry.userId) entry.userId = metaVal.userId;
    }
  }

  if (hasLiveSnapshot) {
    for (const knownDomain of Object.keys(storeCache.knownDomains)) {
      const liveEntry = domainMap.get(knownDomain);
      const metaVal = storeCache.domainAccountMetadata[knownDomain];
      const hasSavedCreds = Boolean(
        metaVal && (metaVal.storedInSupabase || metaVal.password || metaVal.username || metaVal.email || metaVal.phone)
      );
      const isAgentVerified = Boolean(metaVal?.agentVerifiedLogin);
      const isStillAuthenticated =
        isAgentVerified ||
        (Boolean(liveEntry) && (liveEntry!.authCookies.size > 0 || liveEntry!.hasAuthenticatedStorage));
      if (!isStillAuthenticated && !hasSavedCreds) {
        delete storeCache.knownDomains[knownDomain];
        delete storeCache.domainAccountMetadata[knownDomain];
      }
    }
    for (const metaDomain of Object.keys(storeCache.domainAccountMetadata)) {
      const liveEntry = domainMap.get(metaDomain);
      const metaVal = storeCache.domainAccountMetadata[metaDomain];
      const hasSavedCreds = Boolean(
        metaVal && (metaVal.storedInSupabase || metaVal.password || metaVal.username || metaVal.email || metaVal.phone)
      );
      const isAgentVerified = Boolean(metaVal?.agentVerifiedLogin);
      const isStillAuthenticated =
        isAgentVerified ||
        (Boolean(liveEntry) && (liveEntry!.authCookies.size > 0 || liveEntry!.hasAuthenticatedStorage));
      if (!isStillAuthenticated && !hasSavedCreds) {
        delete storeCache.domainAccountMetadata[metaDomain];
      }
    }
  }

  for (const [domain, data] of domainMap.entries()) {
    const isAuthenticated = data.authCookies.size > 0 || data.hasAuthenticatedStorage;
    if (!isAuthenticated) {
      continue;
    }

    const savedMeta = storeCache.domainAccountMetadata[domain];
    const meta = SITE_LABELS[domain] || {
      name: savedMeta?.siteName || domain.charAt(0).toUpperCase() + domain.slice(1),
      category: inferSiteCategory(domain, savedMeta?.category),
    };

    if (storeCache.revokedDomains[domain]) {
      delete storeCache.revokedDomains[domain];
    }

    const mergedPhone = data.phone || savedMeta?.phone;
    const mergedEmail = data.email || savedMeta?.email;
    const mergedName = data.name || savedMeta?.accountName;
    const mergedUserId = data.userId || savedMeta?.userId;

    if (
      mergedPhone ||
      mergedEmail ||
      mergedName ||
      mergedUserId ||
      savedMeta?.username ||
      savedMeta?.password ||
      savedMeta?.agentVerifiedLogin
    ) {
      const nextMeta: DomainAccountMeta = {
        ...savedMeta,
        phone: mergedPhone,
        email: mergedEmail,
        accountName: mergedName,
        userId: mergedUserId,
        siteName: savedMeta?.siteName || meta.name,
        category: savedMeta?.category || meta.category,
        agentVerifiedLogin: savedMeta?.agentVerifiedLogin,
        updatedAt: data.lastActiveAt,
      };
      storeCache.domainAccountMetadata[domain] = nextMeta;
      if (mergedPhone || mergedEmail || nextMeta.username || nextMeta.password) {
        nextMeta.storedInSupabase = true;
      }
    }

    const computedHint = formatCombinedAccountHint({
      phone: mergedPhone,
      email: mergedEmail,
      name: mergedName || savedMeta?.username,
      userId: mergedUserId,
      fallbackHint:
        data.accountHint && data.accountHint !== 'Authenticated Browser Session'
          ? data.accountHint
          : storeCache.knownDomains[domain]?.accountHint,
    });

    data.accountHint = computedHint;
    storeCache.knownDomains[domain] = {
      siteName: savedMeta?.siteName || meta.name,
      accountHint: computedHint,
      lastActiveAt: data.lastActiveAt,
    };
  }

  const allDomains = new Set<string>([
    ...Object.keys(storeCache.knownDomains),
    ...Object.keys(storeCache.domainAccountMetadata),
    ...Object.keys(storeCache.revokedDomains),
  ]);

  for (const [domain, data] of domainMap.entries()) {
    if (data.authCookies.size > 0 || data.hasAuthenticatedStorage) {
      allDomains.add(domain);
    }
  }

  const results: WebsiteLoginItem[] = [];
  for (const domain of allDomains) {
    if (!domain || isTrackerOrInfraDomain(domain)) continue;
    const live = domainMap.get(domain);
    const known = storeCache.knownDomains[domain];
    const savedMeta = storeCache.domainAccountMetadata[domain];
    const revoked = storeCache.revokedDomains[domain];
    const meta = SITE_LABELS[domain] || {
      name:
        savedMeta?.siteName ||
        known?.siteName ||
        revoked?.siteName ||
        domain.charAt(0).toUpperCase() + domain.slice(1),
      category: inferSiteCategory(domain, savedMeta?.category),
    };

    const isLiveAuthenticated = Boolean(live && (live.authCookies.size > 0 || live.hasAuthenticatedStorage));
    const hasSavedCredentials = Boolean(
      savedMeta && (savedMeta.storedInSupabase || savedMeta.password || savedMeta.username || savedMeta.email || savedMeta.phone)
    );
    const isRevoked = Boolean(revoked) && !isLiveAuthenticated && !hasSavedCredentials;

    if (!isRevoked && !isLiveAuthenticated && !known && !hasSavedCredentials) {
      continue;
    }

    const resolvedStatus: 'logged_in' | 'logged_out' | 'revoked' = isRevoked
      ? 'revoked'
      : isLiveAuthenticated
      ? 'logged_in'
      : hasSavedCredentials
      ? 'logged_out'
      : 'logged_in';

    const safePassword = sanitizeStoredPassword(savedMeta?.password, savedMeta?.authMethod);
    const resolvedAuthMethod: 'password' | 'otp_only' | 'session' =
      savedMeta?.authMethod ||
      (safePassword
        ? 'password'
        : savedMeta?.phone || savedMeta?.email || savedMeta?.username
        ? 'otp_only'
        : 'session');

    const defaultHint = isRevoked
      ? 'Logged out · Session & credentials revoked'
      : resolvedStatus === 'logged_out'
      ? formatCombinedAccountHint({
          phone: savedMeta?.phone,
          email: savedMeta?.email,
          name: savedMeta?.accountName || savedMeta?.username,
          userId: savedMeta?.userId,
          fallbackHint: 'Session expired · Saved for Auto-Login',
        })
      : live?.accountHint || known?.accountHint || 'Authenticated Browser Session';

    results.push({
      domain,
      siteName: savedMeta?.siteName || meta.name,
      category: savedMeta?.category || meta.category,
      loginStatus: resolvedStatus,
      accountHint: defaultHint,
      cookieCount: isRevoked ? 0 : live ? live.cookies.length : 0,
      authCookies: isRevoked ? [] : live ? Array.from(live.authCookies).slice(0, 8) : [],
      hasLocalStorage: isRevoked ? false : Boolean(live?.hasLocalStorage),
      lastActiveAt:
        live?.lastActiveAt ||
        savedMeta?.updatedAt ||
        known?.lastActiveAt ||
        revoked?.revokedAt ||
        new Date().toISOString(),
      revokedAt: isRevoked ? revoked?.revokedAt : undefined,
      authMethod: isRevoked ? undefined : resolvedAuthMethod,
      username: isRevoked ? undefined : savedMeta?.username,
      email: isRevoked ? undefined : savedMeta?.email || live?.email,
      phone: isRevoked ? undefined : savedMeta?.phone || live?.phone,
      password: isRevoked ? undefined : safePassword,
      hasPassword: isRevoked ? false : Boolean(safePassword),
      accountName: isRevoked ? undefined : savedMeta?.accountName || live?.name,
      userId: isRevoked ? undefined : savedMeta?.userId || live?.userId,
      loginUrl: isRevoked ? undefined : savedMeta?.loginUrl,
      notes: isRevoked ? undefined : savedMeta?.notes,
      autoRelogin: isRevoked ? false : savedMeta?.autoRelogin !== false,
      storedInSupabase: isRevoked ? false : Boolean(hasSavedCredentials),
    });
  }

  saveStoreToDisk();
  return results.sort((a, b) => {
    const rank = (s: string) => (s === 'logged_in' ? 0 : s === 'logged_out' ? 1 : 2);
    if (rank(a.loginStatus) !== rank(b.loginStatus)) {
      return rank(a.loginStatus) - rank(b.loginStatus);
    }
    return a.siteName.localeCompare(b.siteName);
  });
}

export function isDomainRevoked(domainOrUrl: string): boolean {
  const base = normalizeBaseDomain(domainOrUrl);
  if (!base) return false;
  if (storeCache.revokedDomains[base]) return true;
  if (base === 'grofers.com' && storeCache.revokedDomains['blinkit.com']) return true;
  return false;
}

export function saveHostBrowserCheckpoint(
  snapshot: BrowserCheckpointSnapshot,
  options?: { allowUnrevoke?: boolean }
): void {
  if (!snapshot || typeof snapshot !== 'object') return;
  syncStoreFromDiskIfNewer();
  const rawCookies = Array.isArray(snapshot.cookies) ? snapshot.cookies : [];
  const rawOrigins = snapshot.origins && typeof snapshot.origins === 'object' ? snapshot.origins : {};

  // Only allow un-revoking a domain when an active agent task checkpoints new browser state
  // (never during read-only dashboard polling), and never within 15s of an explicit user revoke.
  if (options?.allowUnrevoke) {
    const reauthenticatedDomains = new Set<string>();
    for (const c of rawCookies) {
      const base = normalizeBaseDomain(c?.domain || '');
      if (base && isGenuineAuthCookie(String(c?.name || ''), String(c?.value || ''), c?.domain || base)) {
        reauthenticatedDomains.add(base);
      }
    }
    for (const [originUrl, storageObj] of Object.entries(rawOrigins)) {
      const base = normalizeBaseDomain(originUrl);
      if (!base) continue;
      const lsItems = Array.isArray(storageObj?.localStorage) ? storageObj.localStorage : [];
      const ssItems = Array.isArray(storageObj?.sessionStorage) ? storageObj.sessionStorage : [];
      if (inspectOriginAuthStorage(lsItems, ssItems).isAuthenticated) {
        reauthenticatedDomains.add(base);
      }
    }
    const nowMs = Date.now();
    for (const dom of reauthenticatedDomains) {
      const revEntry = storeCache.revokedDomains[dom];
      if (revEntry) {
        const revokedAtMs = revEntry.revokedAt ? new Date(revEntry.revokedAt).getTime() : 0;
        if (!revokedAtMs || nowMs - revokedAtMs > 15000) {
          delete storeCache.revokedDomains[dom];
        }
      }
    }
  }

  // Filter out cookies and origins belonging to domains that are still revoked
  const filteredCookies = rawCookies.filter((c: any) => !isDomainRevoked(c?.domain || ''));
  const filteredOrigins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }> = {};
  for (const [originUrl, storageObj] of Object.entries(rawOrigins)) {
    if (!isDomainRevoked(originUrl)) {
      filteredOrigins[originUrl] = storageObj;
    }
  }

  storeCache.browserCheckpoint = {
    updatedAt: snapshot.updatedAt || new Date().toISOString(),
    cookies: filteredCookies,
    origins: filteredOrigins,
  };
  buildWebsiteLoginItems(storeCache.browserCheckpoint);
}

export function getHostBrowserCheckpoint(): BrowserCheckpointSnapshot | undefined {
  return storeCache.browserCheckpoint;
}

export function getRevokedDomains(): string[] {
  syncStoreFromDiskIfNewer();
  return Object.keys(storeCache.revokedDomains || {});
}

export function markDomainRevoked(domain: string): { removedCookies: number; removedOrigins: number } {
  syncStoreFromDiskIfNewer();
  const base = normalizeBaseDomain(domain) || domain.trim().toLowerCase();
  delete storeCache.knownDomains[base];
  delete storeCache.domainAccountMetadata[base];
  deleteWebsiteLoginFromSupabase(base).catch(() => {});
  if (base === 'blinkit.com') {
    delete storeCache.knownDomains['grofers.com'];
    delete storeCache.domainAccountMetadata['grofers.com'];
    deleteWebsiteLoginFromSupabase('grofers.com').catch(() => {});
  }
  storeCache.revokedDomains[base] = {
    revokedAt: new Date().toISOString(),
    siteName: SITE_LABELS[base]?.name || base.charAt(0).toUpperCase() + base.slice(1),
  };

  let removedCookies = 0;
  let removedOrigins = 0;

  if (storeCache.browserCheckpoint) {
    const beforeCookies = (storeCache.browserCheckpoint.cookies || []).length;
    storeCache.browserCheckpoint.cookies = (storeCache.browserCheckpoint.cookies || []).filter(
      (c: any) => !isDomainRevoked(c?.domain || '')
    );
    removedCookies = Math.max(0, beforeCookies - storeCache.browserCheckpoint.cookies.length);

    const nextOrigins: Record<string, any> = {};
    for (const [originUrl, storageObj] of Object.entries(storeCache.browserCheckpoint.origins || {})) {
      if (!isDomainRevoked(originUrl)) {
        nextOrigins[originUrl] = storageObj;
      } else {
        removedOrigins++;
      }
    }
    storeCache.browserCheckpoint.origins = nextOrigins;
    storeCache.browserCheckpoint.updatedAt = new Date().toISOString();
  }

  saveStoreToDisk();
  return { removedCookies, removedOrigins };
}

export function dismissRevokedDomain(domain: string): void {
  syncStoreFromDiskIfNewer();
  const base = normalizeBaseDomain(domain) || domain.trim().toLowerCase();
  delete storeCache.revokedDomains[base];
  delete storeCache.knownDomains[base];
  delete storeCache.domainAccountMetadata[base];
  deleteWebsiteLoginFromSupabase(base).catch(() => {});
  if (base === 'blinkit.com') {
    delete storeCache.revokedDomains['grofers.com'];
    delete storeCache.knownDomains['grofers.com'];
    delete storeCache.domainAccountMetadata['grofers.com'];
    deleteWebsiteLoginFromSupabase('grofers.com').catch(() => {});
  }
  saveStoreToDisk();
}

function persistThreadToSupabaseInBackground(thread: ChatThreadItem | undefined): void {
  if (!thread || !thread.chatId) return;
  const threadEvents = getWebChatRichEvents(Number(thread.chatId));
  saveConversationToSupabase({
    chatId: Number(thread.chatId),
    title: thread.title,
    customTitle: Boolean(thread.customTitle),
    aiGeneratedTitle: Boolean(thread.aiGeneratedTitle),
    preview: thread.preview,
    tag: thread.tag,
    pinned: Boolean(thread.pinned),
    messageCount: Number(thread.messageCount || 0),
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
    richEvents: threadEvents,
  }).catch(() => {});
}

export function addWebChatRichEvent(event: Omit<WebChatRichEvent, 'id' | 'createdAt'>): WebChatRichEvent {
  syncStoreFromDiskIfNewer();
  const full: WebChatRichEvent = {
    ...event,
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  webRichEvents.push(full);
  if (webRichEvents.length > 60) {
    webRichEvents.splice(0, webRichEvents.length - 60);
  }
  storeCache.richEvents = webRichEvents.slice(-60);
  saveStoreToDisk();
  const thread = Array.isArray(storeCache.chatThreads)
    ? storeCache.chatThreads.find((t) => Number(t.chatId) === Number(event.chatId))
    : undefined;
  if (thread) {
    persistThreadToSupabaseInBackground(thread);
  }
  return full;
}

export function getWebChatRichEvents(chatId: number): WebChatRichEvent[] {
  syncStoreFromDiskIfNewer();
  const list = Array.isArray(storeCache.richEvents) && storeCache.richEvents.length > 0
    ? storeCache.richEvents
    : webRichEvents;
  return list.filter((e) => Number(e.chatId) === Number(chatId));
}

export function clearWebChatRichEvents(chatId: number): void {
  syncStoreFromDiskIfNewer();
  for (let i = webRichEvents.length - 1; i >= 0; i--) {
    if (Number(webRichEvents[i].chatId) === Number(chatId)) {
      webRichEvents.splice(i, 1);
    }
  }
  if (Array.isArray(storeCache.richEvents)) {
    storeCache.richEvents = storeCache.richEvents.filter((e) => Number(e.chatId) !== Number(chatId));
  }
  saveStoreToDisk();
}

export function isEphemeralStopDirective(line: string): boolean {
  const clean = String(line || '').replace(/^[-*•]\s*/, '').trim();
  if (!clean) return false;
  return (
    /\b(?:immediately\s+stop\s+all\s+actions|halt\s+the\s+current\s+(?:booking\s+)?task|stop\s+all\s+actions\s+on\s+irctc|abort\s+the\s+current\s+task|ruk\s+jao|mat\s+karo)\b/i.test(
      clean
    ) ||
    /^(?:stop|halt|abort|cancel)(?:\s+(?:now|it|task|booking|this|everything))?[.!]*$/i.test(clean)
  );
}

export function sanitizeAgentMemoryContent(rawContent: string): string {
  return String(rawContent || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => Boolean(l) && !isEphemeralStopDirective(l))
    .join('\n')
    .trim();
}

export function getAgentMemory(): { content: string; updatedAt: string } {
  syncStoreFromDiskIfNewer();
  const raw = typeof storeCache.agentMemory === 'string' ? storeCache.agentMemory : '';
  const sanitized = sanitizeAgentMemoryContent(raw);
  if (sanitized !== raw.trim()) {
    storeCache.agentMemory = sanitized;
    saveStoreToDisk();
    if (sanitized) {
      saveAgentMemoryToSupabase(sanitized, storeCache.agentMemoryUpdatedAt || new Date().toISOString()).catch(() => {});
    }
  }
  return {
    content: sanitized,
    updatedAt: storeCache.agentMemoryUpdatedAt || new Date().toISOString(),
  };
}

export async function syncAgentMemoryWithSupabase(): Promise<{ content: string; updatedAt: string }> {
  syncStoreFromDiskIfNewer();
  try {
    const remote = await fetchAgentMemoryFromSupabase();
    if (remote && typeof remote.content === 'string') {
      const sanitizedRemote = sanitizeAgentMemoryContent(remote.content);
      const localTs = storeCache.agentMemoryUpdatedAt
        ? new Date(storeCache.agentMemoryUpdatedAt).getTime()
        : 0;
      const remoteTs = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;
      if (!storeCache.agentMemory || remoteTs >= localTs) {
        storeCache.agentMemory = sanitizedRemote;
        storeCache.agentMemoryUpdatedAt = remote.updatedAt || new Date().toISOString();
        saveStoreToDisk();
        if (sanitizedRemote !== remote.content.trim()) {
          saveAgentMemoryToSupabase(sanitizedRemote, storeCache.agentMemoryUpdatedAt).catch(() => {});
        }
      }
    } else if (storeCache.agentMemory && storeCache.agentMemory.trim()) {
      const sanitizedLocal = sanitizeAgentMemoryContent(storeCache.agentMemory);
      storeCache.agentMemory = sanitizedLocal;
      await saveAgentMemoryToSupabase(sanitizedLocal, storeCache.agentMemoryUpdatedAt);
    }
  } catch (err) {
    console.warn('[DashboardStore] syncAgentMemoryWithSupabase warning:', err);
  }
  return getAgentMemory();
}

export function setAgentMemory(newContent: string): { content: string; updatedAt: string } {
  syncStoreFromDiskIfNewer();
  const cleaned = sanitizeAgentMemoryContent(String(newContent ?? ''));
  const now = new Date().toISOString();
  storeCache.agentMemory = cleaned;
  storeCache.agentMemoryUpdatedAt = now;
  saveStoreToDisk();
  if (cleaned) {
    saveAgentMemoryToSupabase(cleaned, now).catch(() => {});
  } else {
    clearAgentMemoryFromSupabase().catch(() => {});
  }
  return { content: cleaned, updatedAt: now };
}

export function clearAgentMemory(): { content: string; updatedAt: string } {
  syncStoreFromDiskIfNewer();
  const now = new Date().toISOString();
  storeCache.agentMemory = '';
  storeCache.agentMemoryUpdatedAt = now;
  saveStoreToDisk();
  clearAgentMemoryFromSupabase().catch(() => {});
  return { content: '', updatedAt: now };
}

export function appendAgentMemoryFact(fact: string): { content: string; updatedAt: string } {
  syncStoreFromDiskIfNewer();
  const cleanFact = String(fact || '')
    .replace(/\r?\n/g, ' ')
    .replace(/^[-*•]\s*/, '')
    .trim();
  if (!cleanFact || isEphemeralStopDirective(cleanFact)) return getAgentMemory();

  const existingLines = sanitizeAgentMemoryContent(storeCache.agentMemory || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const bullet = `- ${cleanFact}`;
  const isPhoneFact = /\b(?:phone|mobile|login\s+number)\b/i.test(cleanFact) && /[6-9]\d{9}\b/.test(cleanFact);

  const filtered = existingLines.filter((line) => {
    if (line.toLowerCase() === bullet.toLowerCase()) return false;
    if (isPhoneFact && /\b(?:phone|mobile|login\s+number)\b/i.test(line) && /[6-9]\d{9}\b/.test(line)) {
      return false;
    }
    return true;
  });

  filtered.push(bullet);
  // Keep memory concise and bounded (up to 40 lines)
  const bounded = filtered.slice(-40).join('\n');
  return setAgentMemory(bounded);
}

export function buildAgentMemorySystemPromptContext(): string {
  const { content } = getAgentMemory();
  const trimmed = (content || '').trim();
  const header =
    '\n\n[Persistent Agent Memory (Editable Single-Box Memory in Dashboard -> Memory & Data — For Phone Numbers, Emails & Standing Preferences)]:';
  if (!trimmed) {
    return `${header}\n- (Memory is currently empty. When the user shares a phone number, email address, or simple preference, save it here via \`memory_save_fact\` — never create a Vault card for a standalone phone number.)`;
  }
  return `${header}\n${trimmed}\n- Always use these remembered details (such as the user's login phone number) and standing preferences automatically without re-asking the user. Store any new phone number or lightweight preference here via \`memory_save_fact\` rather than in the Vault.`;
}

function extractPlainMessageText(content: any): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    const parts: string[] = [];
    for (const item of content) {
      if (!item) continue;
      if (item.type === 'text' && item.text) {
        const t = String(item.text).trim();
        if (t && !t.startsWith('[Current Browser') && !t.startsWith('[Browser State]')) {
          parts.push(t);
        }
      } else if (item.type === 'tool-call' && item.toolName === 'finish') {
        const sum = item.input?.summary || item.args?.summary;
        if (sum) parts.push(String(sum).trim());
      }
    }
    return parts.join(' ').trim();
  }
  return '';
}

export function inferChatThreadMetadata(messages: any[]): {
  title: string;
  preview: string;
  tag: string;
  messageCount: number;
  lastTimestamp?: string;
} {
  const validMsgs = Array.isArray(messages)
    ? messages.filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
    : [];

  let firstUserText = '';
  let latestUserOrAssistantText = '';
  let lastTimestamp: string | undefined;
  let visibleCount = 0;

  for (const m of validMsgs) {
    const txt = extractPlainMessageText(m.content);
    if (!txt) continue;
    visibleCount++;
    if (m.role === 'user' && !firstUserText && !txt.startsWith('/')) {
      firstUserText = txt;
    }
    if (!txt.startsWith('/')) {
      latestUserOrAssistantText = txt;
    }
    if (m.created_at) {
      lastTimestamp = String(m.created_at);
    }
  }

  let title = 'New Conversation';
  if (firstUserText) {
    const cleaned = firstUserText
      .replace(/\s+/g, ' ')
      .replace(/^(?:hey|hi|hello|please|can you|could you|windface)[,\s]+/i, '')
      .trim();
    const capitalized = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : firstUserText;
    title = capitalized.length > 42 ? capitalized.slice(0, 40).trim() + '…' : capitalized;
  }

  const combinedSample = `${firstUserText} ${latestUserOrAssistantText}`.toLowerCase();
  let tag = 'General';
  if (/\b(?:blinkit|zepto|swiggy|instamart|zomato|flipkart|amazon|myntra|bigbasket|jiomart|order|cart|buy|milk|grocery)\b/i.test(combinedSample)) {
    tag = 'Commerce';
  } else if (/\b(?:upi|qr|payment|paytm|gpay|phonepe|checkout|rupee|₹)\b/i.test(combinedSample)) {
    tag = 'UPI Pay';
  } else if (/\b(?:aadhaar|aadhar|pan|passport|vault|address|licence|license|document)\b/i.test(combinedSample)) {
    tag = 'Vault';
  } else if (/\b(?:gmail|slack|github|notion|calendar|drive|composio|email|integration)\b/i.test(combinedSample)) {
    tag = 'Integrations';
  } else if (/\b(?:login|log in|otp|phone|number|account|session|cookie)\b/i.test(combinedSample)) {
    tag = 'Auth';
  } else if (/\b(?:browser|navigate|website|search|open|screenshot|desktop)\b/i.test(combinedSample)) {
    tag = 'Browser';
  }

  const preview = latestUserOrAssistantText
    ? latestUserOrAssistantText.replace(/\s+/g, ' ').slice(0, 75)
    : 'Ask Windface any task...';

  return {
    title,
    preview,
    tag,
    messageCount: visibleCount,
    lastTimestamp,
  };
}

let hasSyncedConversationsWithSupabase = false;
let lastConversationsSupabaseSyncMs = 0;

export async function syncConversationsWithSupabase(force = false): Promise<ChatThreadItem[]> {
  syncStoreFromDiskIfNewer();
  if (!force && hasSyncedConversationsWithSupabase && Date.now() - lastConversationsSupabaseSyncMs < 15000) {
    return getSortedChatThreads();
  }
  hasSyncedConversationsWithSupabase = true;
  lastConversationsSupabaseSyncMs = Date.now();

  try {
    const remoteRecords = await fetchConversationsFromSupabase();
    if (!Array.isArray(storeCache.chatThreads)) {
      storeCache.chatThreads = [];
    }
    let dirty = false;

    for (const remote of remoteRecords) {
      const cid = Number(remote.chatId);
      if (!cid || cid <= 0) continue;

      const existing = storeCache.chatThreads.find((t) => Number(t.chatId) === cid);
      const isRemoteTitleValid =
        Boolean(remote.title) &&
        String(remote.title).trim().length >= 3 &&
        !String(remote.title).includes('{') &&
        !String(remote.title).includes('}');
      if (!existing) {
        storeCache.chatThreads.push({
          chatId: cid,
          title: isRemoteTitleValid ? remote.title : 'New Conversation',
          customTitle: isRemoteTitleValid ? Boolean(remote.customTitle) : false,
          aiGeneratedTitle: isRemoteTitleValid ? Boolean(remote.aiGeneratedTitle) : false,
          preview: remote.preview || 'Ask Windface any task...',
          tag: remote.tag || 'General',
          pinned: false,
          userPinned: false,
          messageCount: Number(remote.messageCount || 0),
          createdAt: remote.createdAt || new Date().toISOString(),
          updatedAt: remote.updatedAt || new Date().toISOString(),
        });
        dirty = true;
      } else {
        const remoteTs = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;
        const localTs = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
        if (
          isRemoteTitleValid &&
          (remote.customTitle || remote.aiGeneratedTitle) &&
          !existing.customTitle &&
          (!existing.title || existing.title === 'New Conversation') &&
          remote.title !== 'New Conversation'
        ) {
          existing.title = remote.title;
          existing.customTitle = Boolean(remote.customTitle);
          existing.aiGeneratedTitle = Boolean(remote.aiGeneratedTitle);
          dirty = true;
        } else if (remoteTs > localTs && isRemoteTitleValid && remote.title !== 'New Conversation') {
          if (!existing.title || existing.title === 'New Conversation') {
            existing.title = remote.title;
            existing.customTitle = Boolean(remote.customTitle);
            existing.aiGeneratedTitle = Boolean(remote.aiGeneratedTitle);
          }
          existing.preview = remote.preview || existing.preview;
          existing.tag = remote.tag || existing.tag;
          existing.pinned = Boolean(existing.userPinned);
          existing.messageCount = Math.max(existing.messageCount || 0, Number(remote.messageCount || 0));
          existing.updatedAt = remote.updatedAt;
          dirty = true;
        }
      }

      if (Array.isArray(remote.richEvents) && remote.richEvents.length > 0) {
        const existingEvtIds = new Set(webRichEvents.map((e) => e.id));
        for (const revt of remote.richEvents) {
          if (revt && revt.id && !existingEvtIds.has(revt.id)) {
            webRichEvents.push({
              ...revt,
              chatId: cid,
            });
            existingEvtIds.add(revt.id);
            dirty = true;
          }
        }
      }
    }

    if (webRichEvents.length > 60) {
      webRichEvents.splice(0, webRichEvents.length - 60);
    }
    storeCache.richEvents = webRichEvents.slice(-60);

    if (dirty) {
      saveStoreToDisk();
    }

    // If local store has threads not yet in Supabase, push them in the background
    const remoteChatIds = new Set(remoteRecords.map((r) => Number(r.chatId)));
    for (const localThread of storeCache.chatThreads) {
      if (!remoteChatIds.has(Number(localThread.chatId))) {
        persistThreadToSupabaseInBackground(localThread);
      }
    }
  } catch (err) {
    console.warn('[DashboardStore] syncConversationsWithSupabase warning:', err);
  }

  return getSortedChatThreads();
}

export function getActiveWebChatId(fallbackPrimaryChatId: number): number {
  syncStoreFromDiskIfNewer();
  if (typeof storeCache.activeWebChatId === 'number' && storeCache.activeWebChatId > 0) {
    return storeCache.activeWebChatId;
  }
  storeCache.activeWebChatId = fallbackPrimaryChatId;
  return fallbackPrimaryChatId;
}

export function setActiveWebChatId(chatId: number): number {
  syncStoreFromDiskIfNewer();
  if (Number(chatId) > 0) {
    storeCache.activeWebChatId = Number(chatId);
    const threads = Array.isArray(storeCache.chatThreads) ? storeCache.chatThreads : [];
    if (!threads.some((t) => Number(t.chatId) === Number(chatId))) {
      const now = new Date().toISOString();
      const created: ChatThreadItem = {
        chatId: Number(chatId),
        title: 'New Conversation',
        customTitle: false,
        aiGeneratedTitle: false,
        preview: 'Ask Windface any task...',
        tag: 'General',
        messageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      threads.unshift(created);
      persistThreadToSupabaseInBackground(created);
    }
    storeCache.chatThreads = threads;
    saveStoreToDisk();
  }
  return storeCache.activeWebChatId || chatId;
}

export function syncChatThreadWithMessages(
  chatId: number,
  messages: any[],
  fallbackPrimaryChatId?: number
): ChatThreadItem[] {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) {
    storeCache.chatThreads = [];
  }

  const now = new Date().toISOString();
  const meta = inferChatThreadMetadata(messages);

  let thread = storeCache.chatThreads.find((t) => Number(t.chatId) === Number(chatId));
  let dirty = false;

  if (!thread) {
    thread = {
      chatId: Number(chatId),
      title: meta.title,
      customTitle: false,
      aiGeneratedTitle: false,
      preview: meta.preview,
      tag: meta.tag,
      pinned: false,
      messageCount: meta.messageCount,
      createdAt: meta.lastTimestamp || now,
      updatedAt: meta.lastTimestamp || now,
    };
    storeCache.chatThreads.unshift(thread);
    dirty = true;
  } else {
    if (
      !thread.customTitle &&
      !thread.aiGeneratedTitle &&
      (!thread.title || thread.title === 'New Conversation') &&
      meta.title !== 'New Conversation'
    ) {
      thread.title = meta.title;
      dirty = true;
    }
    if (
      meta.messageCount > 0 &&
      (meta.messageCount !== thread.messageCount ||
        meta.preview !== thread.preview ||
        (!thread.aiGeneratedTitle && meta.tag !== thread.tag))
    ) {
      thread.preview = meta.preview;
      if (!thread.aiGeneratedTitle || thread.tag === 'General') {
        thread.tag = meta.tag;
      }
      thread.messageCount = meta.messageCount;
      if (meta.lastTimestamp && new Date(meta.lastTimestamp).getTime() > new Date(thread.updatedAt).getTime()) {
        thread.updatedAt = meta.lastTimestamp;
      }
      dirty = true;
    }
  }

  if (dirty) {
    saveStoreToDisk();
    persistThreadToSupabaseInBackground(thread);
  }

  return getSortedChatThreads();
}

export function setAiGeneratedChatThreadTitle(
  chatId: number,
  aiTitle: string,
  aiTag?: string
): ChatThreadItem | null {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) {
    storeCache.chatThreads = [];
  }
  const cleanTitle = String(aiTitle || '')
    .replace(/^["'“”‘’`]+|["'“”‘’`.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  if (!cleanTitle) return null;

  const now = new Date().toISOString();
  let thread = storeCache.chatThreads.find((t) => Number(t.chatId) === Number(chatId));
  if (!thread) {
    thread = {
      chatId: Number(chatId),
      title: cleanTitle,
      customTitle: true,
      aiGeneratedTitle: true,
      preview: 'Ask Windface any task...',
      tag: aiTag || 'General',
      pinned: false,
      messageCount: 1,
      createdAt: now,
      updatedAt: now,
    };
    storeCache.chatThreads.unshift(thread);
  } else {
    thread.title = cleanTitle;
    thread.customTitle = true;
    thread.aiGeneratedTitle = true;
    if (aiTag && aiTag.trim()) {
      thread.tag = aiTag.trim();
    }
    thread.updatedAt = now;
  }

  saveStoreToDisk();
  persistThreadToSupabaseInBackground(thread);
  return thread;
}

export function getSortedChatThreads(): ChatThreadItem[] {
  syncStoreFromDiskIfNewer();
  const list = Array.isArray(storeCache.chatThreads) ? storeCache.chatThreads.slice() : [];
  return list.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
  });
}

export function createNewChatThread(initialTitle?: string): ChatThreadItem {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) {
    storeCache.chatThreads = [];
  }

  // If the currently active thread is already an empty "New Conversation" with 0 messages, reuse it
  const currentActiveId = storeCache.activeWebChatId;
  if (currentActiveId) {
    const existingEmpty = storeCache.chatThreads.find(
      (t) => Number(t.chatId) === Number(currentActiveId) && t.messageCount === 0 && t.title === 'New Conversation'
    );
    if (existingEmpty && !initialTitle) {
      existingEmpty.updatedAt = new Date().toISOString();
      saveStoreToDisk();
      persistThreadToSupabaseInBackground(existingEmpty);
      return existingEmpty;
    }
  }

  const now = new Date().toISOString();
  const newChatId = Math.floor(1000000000 + (Date.now() % 800000000) + Math.floor(Math.random() * 999));
  const cleanTitle = String(initialTitle || '').trim();
  const newThread: ChatThreadItem = {
    chatId: newChatId,
    title: cleanTitle || 'New Conversation',
    customTitle: Boolean(cleanTitle),
    aiGeneratedTitle: false,
    preview: 'Ask Windface any task...',
    tag: 'General',
    pinned: false,
    messageCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  storeCache.chatThreads.unshift(newThread);
  storeCache.activeWebChatId = newChatId;
  saveStoreToDisk();
  persistThreadToSupabaseInBackground(newThread);
  return newThread;
}

export function renameChatThread(chatId: number, newTitle: string): ChatThreadItem | null {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) return null;
  const thread = storeCache.chatThreads.find((t) => Number(t.chatId) === Number(chatId));
  const cleaned = String(newTitle || '').trim();
  if (!thread || !cleaned) return null;
  thread.title = cleaned.slice(0, 60);
  thread.customTitle = true;
  thread.updatedAt = new Date().toISOString();
  saveStoreToDisk();
  persistThreadToSupabaseInBackground(thread);
  return thread;
}

export function togglePinChatThread(chatId: number): ChatThreadItem | null {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) return null;
  const thread = storeCache.chatThreads.find((t) => Number(t.chatId) === Number(chatId));
  if (!thread) return null;
  thread.pinned = !thread.pinned;
  thread.userPinned = thread.pinned;
  saveStoreToDisk();
  persistThreadToSupabaseInBackground(thread);
  return thread;
}

export function deleteChatThreadMetadata(
  chatId: number,
  fallbackPrimaryChatId: number
): { threads: ChatThreadItem[]; activeChatId: number } {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.chatThreads)) {
    storeCache.chatThreads = [];
  }
  storeCache.chatThreads = storeCache.chatThreads.filter((t) => Number(t.chatId) !== Number(chatId));
  clearWebChatRichEvents(Number(chatId));
  deleteConversationFromSupabase(Number(chatId)).catch(() => {});

  if (storeCache.chatThreads.length === 0) {
    const fresh = createNewChatThread();
    return {
      threads: getSortedChatThreads(),
      activeChatId: fresh.chatId,
    };
  }

  if (Number(storeCache.activeWebChatId) === Number(chatId)) {
    const sorted = getSortedChatThreads();
    storeCache.activeWebChatId = sorted[0]?.chatId || fallbackPrimaryChatId;
  }
  saveStoreToDisk();
  return {
    threads: getSortedChatThreads(),
    activeChatId: storeCache.activeWebChatId || fallbackPrimaryChatId,
  };
}

const DEFAULT_PROACTIVE_SLOTS: ProactiveNudgeConfig['slots'] = [
  {
    id: 'morning',
    label: 'Morning Briefing & Check-In',
    time: '09:30',
    description: 'Scans your Vault, Memory, Connected Apps, and Daily Nudges to spot morning priorities or pending tasks.',
  },
  {
    id: 'afternoon',
    label: 'Afternoon Progress & Follow-Up',
    time: '14:30',
    description: 'Reviews recent threads, active logins, and mid-day routines when you are idle to suggest helpful actions.',
  },
  {
    id: 'evening',
    label: 'Evening Wrap-Up & Next-Day Prep',
    time: '20:00',
    description: 'Checks upcoming travel, reorders, or unfinished tasks and asks if you want Windface to handle anything tonight.',
  },
];

export function getProactiveConfig(): ProactiveNudgeConfig {
  syncStoreFromDiskIfNewer();
  const raw = storeCache.proactiveConfig;
  const resolved: ProactiveNudgeConfig = {
    enabled: raw?.enabled !== false,
    dailyCheckCount: 3,
    slots:
      Array.isArray(raw?.slots) && raw!.slots.length === 3
        ? raw!.slots
        : DEFAULT_PROACTIVE_SLOTS,
    minIdleMinutesBeforeProactive:
      typeof raw?.minIdleMinutesBeforeProactive === 'number' && raw.minIdleMinutesBeforeProactive >= 5
        ? raw.minIdleMinutesBeforeProactive
        : 25,
    completedSlotsByDate:
      raw?.completedSlotsByDate && typeof raw.completedSlotsByDate === 'object'
        ? raw.completedSlotsByDate
        : {},
    lastEvaluatedAt: raw?.lastEvaluatedAt,
    lastProactiveSentAt: raw?.lastProactiveSentAt,
    recentLogs: Array.isArray(raw?.recentLogs) ? raw!.recentLogs.slice(0, 25) : [],
  };
  storeCache.proactiveConfig = resolved;
  return resolved;
}

export function updateProactiveConfig(patch: {
  enabled?: boolean;
  slots?: ProactiveNudgeConfig['slots'];
  minIdleMinutesBeforeProactive?: number;
}): ProactiveNudgeConfig {
  const current = getProactiveConfig();
  if (typeof patch.enabled === 'boolean') {
    current.enabled = patch.enabled;
  }
  if (Array.isArray(patch.slots) && patch.slots.length === 3) {
    current.slots = patch.slots.map((s, idx) => ({
      id: DEFAULT_PROACTIVE_SLOTS[idx].id,
      label: String(s.label || DEFAULT_PROACTIVE_SLOTS[idx].label).trim(),
      time: /^\d{2}:\d{2}$/.test(String(s.time || '').trim())
        ? String(s.time).trim()
        : DEFAULT_PROACTIVE_SLOTS[idx].time,
      description: String(s.description || DEFAULT_PROACTIVE_SLOTS[idx].description).trim(),
    }));
  }
  if (typeof patch.minIdleMinutesBeforeProactive === 'number' && patch.minIdleMinutesBeforeProactive >= 5) {
    current.minIdleMinutesBeforeProactive = patch.minIdleMinutesBeforeProactive;
  }
  storeCache.proactiveConfig = current;
  saveStoreToDisk();
  return current;
}

export function recordProactiveCheckIn(entry: {
  slot: 'morning' | 'afternoon' | 'evening' | 'manual';
  dateKey: string;
  message: string;
  contextSources: string[];
  actionSuggested?: string;
}): ProactiveNudgeConfig {
  const current = getProactiveConfig();
  const now = new Date().toISOString();
  current.lastEvaluatedAt = now;
  current.lastProactiveSentAt = now;
  if (entry.slot !== 'manual') {
    const daySlots = current.completedSlotsByDate[entry.dateKey] || [];
    if (!daySlots.includes(entry.slot)) {
      daySlots.push(entry.slot);
    }
    current.completedSlotsByDate[entry.dateKey] = daySlots;
  }
  const logItem: ProactiveCheckInLog = {
    id: `proactive-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slot: entry.slot,
    dateKey: entry.dateKey,
    sentAt: now,
    message: entry.message,
    contextSources: entry.contextSources,
    actionSuggested: entry.actionSuggested,
  };
  current.recentLogs = [logItem, ...(current.recentLogs || [])].slice(0, 25);
  storeCache.proactiveConfig = current;
  saveStoreToDisk();
  return current;
}

export function markProactiveSlotEvaluated(
  slot: 'morning' | 'afternoon' | 'evening',
  dateKey: string
): void {
  const current = getProactiveConfig();
  current.lastEvaluatedAt = new Date().toISOString();
  const daySlots = current.completedSlotsByDate[dateKey] || [];
  if (!daySlots.includes(slot)) {
    daySlots.push(slot);
  }
  current.completedSlotsByDate[dateKey] = daySlots;
  storeCache.proactiveConfig = current;
  saveStoreToDisk();
}

export function getAgentNudges(): AgentNudgeItem[] {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.nudges)) {
    storeCache.nudges = [];
  }
  return storeCache.nudges
    .slice()
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
}

let hasSyncedNudgesWithSupabase = false;
let lastNudgesSupabaseSyncMs = 0;

export async function syncNudgesWithSupabase(force = false): Promise<AgentNudgeItem[]> {
  syncStoreFromDiskIfNewer();
  if (!force && hasSyncedNudgesWithSupabase && Date.now() - lastNudgesSupabaseSyncMs < 10000) {
    return getAgentNudges();
  }
  hasSyncedNudgesWithSupabase = true;
  lastNudgesSupabaseSyncMs = Date.now();

  try {
    const remoteRecords = await fetchNudgesFromSupabase();
    if (!Array.isArray(storeCache.nudges)) {
      storeCache.nudges = [];
    }
    let dirty = false;
    const localById = new Map<string, AgentNudgeItem>();
    for (const item of storeCache.nudges) {
      if (item && item.id) {
        localById.set(item.id, item);
      }
    }

    for (const rem of remoteRecords) {
      if (!rem || !rem.id) continue;
      const existing = localById.get(rem.id);
      const remTs = rem.updatedAt ? new Date(rem.updatedAt).getTime() : 0;
      const locTs = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      if (!existing || remTs >= locTs) {
        const freq =
          rem.frequency === 'weekly' ||
          rem.frequency === '3x_daily' ||
          rem.frequency === 'weekdays' ||
          rem.frequency === 'once'
            ? rem.frequency
            : 'daily';
        const nudgeType =
          rem.nudgeType === 'one_time' || freq === 'once' || Boolean(rem.scheduledAt)
            ? 'one_time'
            : 'recurring';
        const merged: AgentNudgeItem = {
          id: rem.id,
          title: rem.title || 'Daily Task',
          instruction: rem.instruction || '',
          nudgeType,
          frequency: nudgeType === 'one_time' ? 'once' : freq,
          daysOfWeek: Array.isArray(rem.daysOfWeek)
            ? rem.daysOfWeek.map((d) => Number(d)).filter((d) => d >= 0 && d <= 6)
            : existing?.daysOfWeek,
          timesOfDay:
            Array.isArray(rem.timesOfDay) && rem.timesOfDay.length > 0
              ? rem.timesOfDay
              : ['09:00'],
          scheduledAt: rem.scheduledAt || existing?.scheduledAt,
          scheduledDateLabel: rem.scheduledDateLabel || existing?.scheduledDateLabel,
          category: rem.category || 'Daily Routine',
          status:
            rem.status === 'completed'
              ? 'completed'
              : rem.status === 'paused'
              ? 'paused'
              : 'active',
          completedAt: rem.completedAt || existing?.completedAt,
          lastRunAt: rem.lastRunAt || existing?.lastRunAt,
          lastRunDateKey: rem.lastRunDateKey || existing?.lastRunDateKey,
          lastRunSummary: rem.lastRunSummary || existing?.lastRunSummary,
          runCount: Math.max(Number(rem.runCount || 0), Number(existing?.runCount || 0)),
          createdBy: rem.createdBy || existing?.createdBy || 'user',
          createdAt: rem.createdAt || existing?.createdAt || new Date().toISOString(),
          updatedAt: rem.updatedAt || new Date().toISOString(),
        };
        localById.set(rem.id, merged);
        dirty = true;
      }
    }

    if (dirty) {
      storeCache.nudges = Array.from(localById.values());
      saveStoreToDisk();
    }

    const remoteIds = new Set(remoteRecords.map((r) => r.id));
    for (const localItem of storeCache.nudges) {
      if (!remoteIds.has(localItem.id)) {
        saveNudgeToSupabase(localItem).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('[DashboardStore] syncNudgesWithSupabase warning:', err);
  }

  return getAgentNudges();
}

const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAME_TO_INDEX: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function formatWeeklyDaysLabel(daysOfWeek?: number[]): string {
  const days = Array.isArray(daysOfWeek) && daysOfWeek.length > 0 ? daysOfWeek : [1];
  return days
    .filter((d) => d >= 0 && d <= 6)
    .map((d) => WEEKDAY_NAMES_SHORT[d])
    .join(', ');
}

export function formatFixedScheduleLabel(scheduledAt?: string): string {
  const raw = String(scheduledAt || '').trim();
  if (!raw) return '';
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
  if (!m) return raw;
  const yr = Number(m[1]);
  const mo = Number(m[2]);
  const dy = Number(m[3]);
  const hr24 = Number(m[4]);
  const mn = m[5];
  const monthLabel = MONTH_NAMES_SHORT[mo - 1] || m[2];
  const ampm = hr24 >= 12 ? 'PM' : 'AM';
  const hr12 = hr24 % 12 === 0 ? 12 : hr24 % 12;
  return `${dy} ${monthLabel} ${yr} at ${hr12}:${mn} ${ampm} IST`;
}

export function parseNaturalNudgeSchedule(text: string): {
  nudgeType: 'recurring' | 'one_time';
  frequency: 'daily' | 'weekly' | '3x_daily' | 'weekdays' | 'once';
  daysOfWeek?: number[];
  timesOfDay: string[];
  scheduledAt?: string;
  scheduledDateLabel?: string;
  cleanedTitleHint?: string;
} {
  const raw = String(text || '').trim();
  const cleanedTitleHint = raw
    .replace(/\b(?:on\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?)(?:\s*,?\s*\d{4})?\b/gi, '')
    .replace(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 1. Extract time of day (e.g., "9pm", "9:30 am", "21:00")
  let hhmm = '09:00';
  const timeMatch =
    raw.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i) ||
    raw.match(/\b(\d{1,2})(?::(\d{2}))\s*(am|pm)?\b/i) ||
    raw.match(/\b(\d{1,2})\s*(am|pm)\b/i);
  if (timeMatch) {
    let hr = parseInt(timeMatch[1], 10);
    const hasMinutesGroup = timeMatch.length >= 4;
    const mn = hasMinutesGroup && timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const ampm = String((hasMinutesGroup ? timeMatch[3] : timeMatch[2]) || '').toLowerCase();
    if (ampm === 'pm' && hr < 12) hr += 12;
    if (ampm === 'am' && hr === 12) hr = 0;
    if (hr >= 0 && hr <= 23 && mn >= 0 && mn <= 59) {
      hhmm = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
    }
  }

  // 2. Check for explicit fixed calendar date (e.g. "2 november", "november 2", "2nd nov", "2026-11-02", "tomorrow")
  const monthRegex =
    /\b(?:on\s+)?(?:(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?)(?:\s*,?\s*(\d{4}))?\b/i;
  const isoDateMatch = raw.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const mMatch = raw.match(monthRegex);

  if (isoDateMatch) {
    const scheduledAt = `${isoDateMatch[1]}-${isoDateMatch[2]}-${isoDateMatch[3]}T${hhmm}`;
    return {
      nudgeType: 'one_time',
      frequency: 'once',
      timesOfDay: [hhmm],
      scheduledAt,
      scheduledDateLabel: formatFixedScheduleLabel(scheduledAt),
      cleanedTitleHint: cleanedTitleHint || raw,
    };
  }

  if (mMatch && !/\b(?:every\s+year|annually|yearly)\b/i.test(raw)) {
    const dayNum = parseInt(mMatch[1] || mMatch[4], 10);
    const monthStr = String(mMatch[2] || mMatch[3] || '').toLowerCase();
    const monthNum = MONTH_NAME_TO_INDEX[monthStr] || 1;
    const now = new Date();
    let yearNum = mMatch[5] ? parseInt(mMatch[5], 10) : now.getFullYear();
    const candidateIso = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}T${hhmm}`;
    if (!mMatch[5] && new Date(candidateIso).getTime() < now.getTime() - 12 * 3600 * 1000) {
      yearNum += 1;
    }
    const scheduledAt = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}T${hhmm}`;
    return {
      nudgeType: 'one_time',
      frequency: 'once',
      timesOfDay: [hhmm],
      scheduledAt,
      scheduledDateLabel: formatFixedScheduleLabel(scheduledAt),
      cleanedTitleHint: cleanedTitleHint || raw,
    };
  }

  // 3. Check for weekly cadence (e.g., "every monday", "weekly on friday", "every sunday")
  const dayMatches: number[] = [];
  const dayPatterns: Array<{ re: RegExp; day: number }> = [
    { re: /\b(?:sun(?:day)?s?)\b/i, day: 0 },
    { re: /\b(?:mon(?:day)?s?)\b/i, day: 1 },
    { re: /\b(?:tue(?:s(?:day)?)?s?)\b/i, day: 2 },
    { re: /\b(?:wed(?:nesday)?s?)\b/i, day: 3 },
    { re: /\b(?:thu(?:r(?:s(?:day)?)?)?s?)\b/i, day: 4 },
    { re: /\b(?:fri(?:day)?s?)\b/i, day: 5 },
    { re: /\b(?:sat(?:urday)?s?)\b/i, day: 6 },
  ];
  for (const dp of dayPatterns) {
    if (dp.re.test(raw)) {
      dayMatches.push(dp.day);
    }
  }
  const isWeeklyKeyword = /\b(?:weekly|every\s+week|once\s+a\s+week)\b/i.test(raw);
  if (isWeeklyKeyword || dayMatches.length > 0) {
    return {
      nudgeType: 'recurring',
      frequency: 'weekly',
      daysOfWeek: dayMatches.length > 0 ? dayMatches : [1],
      timesOfDay: [hhmm],
      cleanedTitleHint: cleanedTitleHint || raw,
    };
  }

  if (/\b(?:3\s*times|three\s*times|3x|morning.*afternoon.*evening)\b/i.test(raw)) {
    return {
      nudgeType: 'recurring',
      frequency: '3x_daily',
      timesOfDay: ['09:00', '14:00', '20:00'],
      cleanedTitleHint: cleanedTitleHint || raw,
    };
  }

  if (/\b(?:weekdays|mon\s*-\s*fri|monday\s+to\s+friday)\b/i.test(raw)) {
    return {
      nudgeType: 'recurring',
      frequency: 'weekdays',
      timesOfDay: [hhmm],
      cleanedTitleHint: cleanedTitleHint || raw,
    };
  }

  return {
    nudgeType: 'recurring',
    frequency: 'daily',
    timesOfDay: [hhmm],
    cleanedTitleHint: cleanedTitleHint || raw,
  };
}

export function upsertAgentNudge(input: {
  id?: string;
  title: string;
  instruction: string;
  nudgeType?: 'recurring' | 'one_time';
  frequency?: 'daily' | 'weekly' | '3x_daily' | 'weekdays' | 'once';
  daysOfWeek?: number[];
  timesOfDay?: string[];
  scheduledAt?: string;
  scheduledDateLabel?: string;
  category?: string;
  status?: 'active' | 'paused' | 'completed';
  completedAt?: string;
  createdBy?: 'user' | 'agent';
}): AgentNudgeItem {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.nudges)) {
    storeCache.nudges = [];
  }
  const now = new Date().toISOString();
  const cleanTitle = String(input.title || '').trim() || 'Scheduled Task';
  const cleanInstruction = String(input.instruction || cleanTitle).trim();
  const isOneTime =
    input.nudgeType === 'one_time' ||
    input.frequency === 'once' ||
    Boolean(input.scheduledAt && String(input.scheduledAt).trim());
  const nudgeType: 'recurring' | 'one_time' = isOneTime ? 'one_time' : 'recurring';
  const frequency: 'daily' | 'weekly' | '3x_daily' | 'weekdays' | 'once' = isOneTime
    ? 'once'
    : input.frequency === 'weekly' ||
      input.frequency === '3x_daily' ||
      input.frequency === 'weekdays'
    ? input.frequency
    : 'daily';

  const normalizedDaysOfWeek =
    frequency === 'weekly'
      ? Array.isArray(input.daysOfWeek) && input.daysOfWeek.length > 0
        ? input.daysOfWeek.map((d) => Number(d)).filter((d) => d >= 0 && d <= 6)
        : [1]
      : undefined;

  let normalizedTimes = Array.isArray(input.timesOfDay)
    ? input.timesOfDay
        .map((t) => String(t || '').trim())
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
    : [];
  if (isOneTime && input.scheduledAt) {
    const tMatch = String(input.scheduledAt).match(/[T\s](\d{2}:\d{2})/);
    if (tMatch?.[1] && normalizedTimes.length === 0) {
      normalizedTimes = [tMatch[1]];
    }
  }
  if (normalizedTimes.length === 0) {
    normalizedTimes =
      frequency === '3x_daily' ? ['09:00', '14:00', '20:00'] : ['09:00'];
  }

  const cleanScheduledAt = isOneTime && input.scheduledAt ? String(input.scheduledAt).trim() : undefined;
  const cleanScheduledDateLabel = isOneTime
    ? String(input.scheduledDateLabel || formatFixedScheduleLabel(cleanScheduledAt) || '').trim() || undefined
    : undefined;

  let existing = storeCache.nudges.find(
    (n) =>
      (input.id && n.id === input.id) ||
      (n.status !== 'completed' &&
        (n.title.toLowerCase() === cleanTitle.toLowerCase() ||
          n.instruction.toLowerCase() === cleanInstruction.toLowerCase()))
  );

  if (existing) {
    existing.title = cleanTitle;
    existing.instruction = cleanInstruction;
    existing.nudgeType = nudgeType;
    existing.frequency = frequency;
    existing.daysOfWeek = normalizedDaysOfWeek;
    existing.timesOfDay = normalizedTimes;
    existing.scheduledAt = cleanScheduledAt;
    existing.scheduledDateLabel = cleanScheduledDateLabel;
    if (input.category) existing.category = String(input.category).trim();
    if (input.status) existing.status = input.status;
    if (input.completedAt) existing.completedAt = input.completedAt;
    existing.updatedAt = now;
  } else {
    existing = {
      id: input.id || `nudge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      instruction: cleanInstruction,
      nudgeType,
      frequency,
      daysOfWeek: normalizedDaysOfWeek,
      timesOfDay: normalizedTimes,
      scheduledAt: cleanScheduledAt,
      scheduledDateLabel: cleanScheduledDateLabel,
      category:
        String(input.category || (isOneTime ? 'Nudge Schedule' : 'Daily Routine')).trim() ||
        'Daily Routine',
      status:
        input.status === 'completed'
          ? 'completed'
          : input.status === 'paused'
          ? 'paused'
          : 'active',
      completedAt: input.completedAt,
      runCount: 0,
      createdBy: input.createdBy || 'user',
      createdAt: now,
      updatedAt: now,
    };
    storeCache.nudges.unshift(existing);
  }

  saveStoreToDisk();
  saveNudgeToSupabase(existing).catch(() => {});
  return existing;
}

export function toggleAgentNudgeStatus(
  id: string,
  explicitStatus?: 'active' | 'paused' | 'completed'
): AgentNudgeItem | null {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.nudges)) return null;
  const item = storeCache.nudges.find((n) => n.id === id);
  if (!item) return null;
  const now = new Date().toISOString();
  item.status = explicitStatus || (item.status === 'active' ? 'paused' : 'active');
  if (item.status === 'completed') {
    item.completedAt = now;
  } else if (explicitStatus === 'active') {
    item.completedAt = undefined;
  }
  item.updatedAt = now;
  saveStoreToDisk();
  saveNudgeToSupabase(item).catch(() => {});
  return item;
}

export function recordAgentNudgeRun(
  id: string,
  summary: string,
  dateKeySlot?: string,
  autoExpireIfOneTime = true
): AgentNudgeItem | null {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.nudges)) return null;
  const item = storeCache.nudges.find((n) => n.id === id);
  if (!item) return null;
  const now = new Date().toISOString();
  item.lastRunAt = now;
  if (dateKeySlot) {
    item.lastRunDateKey = dateKeySlot;
  }
  item.lastRunSummary = String(summary || '').slice(0, 500);
  item.runCount = (item.runCount || 0) + 1;
  if (autoExpireIfOneTime && (item.nudgeType === 'one_time' || item.frequency === 'once')) {
    item.status = 'completed';
    item.completedAt = now;
  }
  item.updatedAt = now;
  saveStoreToDisk();
  saveNudgeToSupabase(item).catch(() => {});
  return item;
}

export function deleteAgentNudge(idOrTitle: string): boolean {
  syncStoreFromDiskIfNewer();
  if (!Array.isArray(storeCache.nudges)) return false;
  const target = String(idOrTitle || '').trim().toLowerCase();
  if (!target) return false;
  const match = storeCache.nudges.find(
    (n) => n.id.toLowerCase() === target || n.title.toLowerCase() === target
  );
  if (!match) return false;
  storeCache.nudges = storeCache.nudges.filter((n) => n.id !== match.id);
  saveStoreToDisk();
  deleteNudgeFromSupabase(match.id).catch(() => {});
  return true;
}

export function buildNudgesSystemPromptContext(): string {
  const nudges = getAgentNudges();
  const proactive = getProactiveConfig();
  const activeNudges = nudges.filter((n) => n.status === 'active');
  const lines = nudges.slice(0, 20).map((n, idx) => {
    const isOneTime = n.nudgeType === 'one_time' || n.frequency === 'once';
    const sched = isOneTime
      ? `Nudge Schedule (${n.scheduledDateLabel || formatFixedScheduleLabel(n.scheduledAt) || n.timesOfDay.join(', ')})`
      : n.frequency === 'weekly'
      ? `Weekly on ${formatWeeklyDaysLabel(n.daysOfWeek)} at ${n.timesOfDay.join(', ')}`
      : n.frequency === '3x_daily'
      ? `3× Daily (${n.timesOfDay.join(', ')})`
      : n.frequency === 'weekdays'
      ? `Weekdays at ${n.timesOfDay.join(', ')}`
      : `Daily at ${n.timesOfDay.join(', ')}`;
    return `${idx + 1}. [${n.status.toUpperCase()}] "${n.title}" (${sched} · Category: ${n.category}) — Instruction: ${n.instruction}${
      n.lastRunAt ? ` | Last run: ${n.lastRunAt}` : ''
    }${n.completedAt ? ` | Completed & Expired: ${n.completedAt}` : ''}`;
  });

  return `\n\n[Agent Nudges — Recurring (Daily/Weekly) & Nudge Schedules (${activeNudges.length} Active / ${nudges.length} Total | 3×/Day Proactive Engine: ${
    proactive.enabled ? 'ACTIVE' : 'PAUSED'
  })]:
${
  lines.length > 0
    ? lines.join('\n')
    : '- (No nudges scheduled yet. When the user asks for a daily/weekly repetitive task or a fixed-date one-time task like "2 November at 9pm", call `nudge_create_repetitive_task` to schedule and persist it!)'
}`;
}




