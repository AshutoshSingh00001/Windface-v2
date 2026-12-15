const SSR_DASHBOARD_MASCOT_MAP: Record<string, { name: string; src: string }> = {
  rose: { name: 'Rose', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015256-xigABOHKIATRxx7q7fwKvqSRjKIluk.png' },
  sunny: { name: 'Sunny', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015258-Abkrdxqz06meqSf30YXCnttEX1C6jp.png' },
  tangerine: { name: 'Tangerine', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015259-ZodY17tdGQbEygBtunsh6d9hulN9BG.png' },
  sky: { name: 'Sky', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015261-oVS5HgpM0sQaq0BGeQieHvbWI3biaq.png' },
  violet: { name: 'Violet', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015263-SIegBuAQ0mmMEyKvkn60hO5w8UU1Z2.png' },
  lemon: { name: 'Lemon', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015281-vf2mIBmkfZW2523QJeeGa0eIgrLeEe.png' },
  mint: { name: 'Mint', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015276-RcQ5Hu78gdyEb6dbDjmO9rsbZsaN7m.png' },
  matcha: { name: 'Matcha', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015260-LAKLigbjhIWXPofEeIY1uIaIQMVYaA.png' },
  peach: { name: 'Peach', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015269-rvfxUHLXL1FXFNvHur0j3nCdeaWmuG.png' },
};

function escapeDashboardHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderWindfaceDashboardHtml(initialMascot?: {
  id?: string;
  name?: string;
  updatedAt?: string;
}): string {
  const rawInitialMascotId = String(initialMascot?.id || '').trim().toLowerCase();
  const ssrMascotId = SSR_DASHBOARD_MASCOT_MAP[rawInitialMascotId] ? rawInitialMascotId : 'rose';
  const ssrMascotPreset = SSR_DASHBOARD_MASCOT_MAP[ssrMascotId] || SSR_DASHBOARD_MASCOT_MAP.rose;
  const ssrMascotName =
    String(initialMascot?.name || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 32) || ssrMascotPreset.name;
  const ssrMascotUpdatedAt = typeof initialMascot?.updatedAt === 'string' ? initialMascot.updatedAt : '';
  const safeSsrMascotNameHtml = escapeDashboardHtmlAttr(ssrMascotName);
  const safeSsrMascotSrcHtml = escapeDashboardHtmlAttr(ssrMascotPreset.src);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Windface — User Dashboard</title>
  <meta name="description" content="Windface User Dashboard — Chat Interface, Connections & Active Logins, OAuth Integrations, Nudges, and Memory & Data." />
  <meta property="og:title" content="Windface — User Dashboard" />
  <meta property="og:description" content="Windface User Dashboard — Chat Interface, Connections & Active Logins, OAuth Integrations, Nudges, and Memory & Data." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
          },
          colors: {
            windpink: '#E60076',
            windpinkHover: '#CC0069',
            windpinkDark: '#B8005E',
            windpinkSoft: '#F9C2DE',
            windpinkLight: '#FCE7F3',
          }
        }
      }
    }
  </script>
  <style>
    :root {
      /* Homepage Brand Pastels & Paired High-Contrast Inks */
      --wf-mint: #AAF0D1;
      --wf-mint-ink: #146C50;
      --wf-lavender: #E6E6FA;
      --wf-lavender-ink: #5B3FA3;
      --wf-sky: #89CFF0;
      --wf-sky-ink: #1E75A6;
      --wf-peach: #FFE5B4;
      --wf-peach-ink: #9A5314;
    }
    * {
      box-sizing: border-box;
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
    }
    body {
      margin: 0;
      background-color: #FFFFFF;
      color: #09090B;
      -webkit-font-smoothing: antialiased;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums;
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    /* Generous Rounded Corner Surface & Tactile Grey Shadow Tokens */
    .glass-btn {
      background: #FFFFFF;
      border: 1px solid rgba(228, 228, 231, 0.95);
      border-radius: 16px;
      box-shadow: 0 1px 2px rgba(24, 24, 27, 0.04);
      transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
    }
    .glass-btn:hover {
      background: #FFFFFF;
      border-color: rgba(212, 212, 216, 1);
      box-shadow: 0 5px 14px -2px rgba(161, 161, 170, 0.42), 0 2px 5px -1px rgba(161, 161, 170, 0.25);
    }
    .glass-btn:active {
      transform: translateY(0.5px) scale(0.99);
      background: #FAFAFA;
      border-color: rgba(161, 161, 170, 0.9);
      box-shadow: 0 5px 16px -1px rgba(82, 82, 91, 0.45), 0 2px 6px -1px rgba(82, 82, 91, 0.32);
    }
    .glass-btn-primary {
      background: linear-gradient(180deg, rgba(242, 56, 150, 0.98) 0%, rgba(230, 0, 118, 0.96) 100%);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(204, 0, 105, 0.78);
      border-radius: 16px;
      color: #ffffff;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.32),
        0 3px 10px -2px rgba(230, 0, 118, 0.28);
      transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background 150ms ease, box-shadow 150ms ease;
    }
    .glass-btn-primary:hover {
      background: linear-gradient(180deg, rgba(230, 0, 118, 1) 0%, rgba(204, 0, 105, 0.98) 100%);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.4),
        0 5px 14px -2px rgba(204, 0, 105, 0.36);
    }
    .glass-btn-primary:active {
      transform: translateY(0.5px) scale(0.99);
      background: #B8005E;
      box-shadow: 0 5px 16px -1px rgba(184, 0, 94, 0.42);
    }
    .glass-btn-pastel-green {
      background: linear-gradient(180deg, rgba(167, 243, 208, 0.95) 0%, rgba(110, 231, 183, 0.92) 100%);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(52, 211, 153, 0.8);
      border-radius: 16px;
      color: #064e3b;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.65),
        0 3px 10px -2px rgba(16, 185, 129, 0.25);
      transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background 150ms ease, box-shadow 150ms ease;
    }
    .glass-btn-pastel-green:hover {
      background: linear-gradient(180deg, rgba(110, 231, 183, 1) 0%, rgba(52, 211, 153, 0.95) 100%);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.75),
        0 5px 14px -2px rgba(16, 185, 129, 0.35);
    }
    .glass-btn-pastel-green:active {
      transform: translateY(0.5px) scale(0.99);
      box-shadow: 0 5px 16px -1px rgba(16, 185, 129, 0.35);
    }
    .glass-icon-box {
      background: rgba(244, 244, 245, 0.85);
      border: 1px solid rgba(228, 228, 231, 0.9);
      border-radius: 12px;
      color: #52525B;
      transition: all 150ms ease;
    }
    .glass-icon-box-active {
      background: #FCE7F3;
      border: 1px solid rgba(230, 0, 118, 0.24);
      border-radius: 12px;
      color: #BE185D;
      transition: all 150ms ease;
    }
    .glass-nav-active {
      background-color: #ECEAE5;
      border: 1px solid transparent;
      border-radius: 12px;
      color: #09090B;
      box-shadow: none;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .glass-nav-active:hover {
      background-color: #E4E1DB;
      color: #09090B;
      box-shadow: none;
    }
    .glass-nav-active:active {
      background-color: #DDD9D2;
      color: #09090B;
      box-shadow: none;
    }
    .glass-nav-inactive {
      background-color: transparent;
      border: 1px solid transparent;
      border-radius: 12px;
      color: #52525B;
      box-shadow: none;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .glass-nav-inactive:hover {
      background-color: rgba(236, 234, 229, 0.65);
      color: #09090B;
      box-shadow: none;
    }
    .glass-nav-inactive:active {
      background-color: #E4E1DB;
      color: #09090B;
      box-shadow: none;
    }
    .glass-card {
      background: #FFFFFF;
      border: 1px solid rgba(228, 228, 231, 0.92);
      border-radius: 18px;
      box-shadow:
        0 2px 6px rgba(24, 24, 27, 0.03),
        0 1px 2px rgba(24, 24, 27, 0.02);
    }
    .glass-dock {
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(212, 212, 216, 0.95);
      border-radius: 20px;
      box-shadow:
        0 6px 20px -6px rgba(24, 24, 27, 0.07),
        0 1px 3px rgba(24, 24, 27, 0.03);
    }
    .glass-bubble-user {
      background: #F9C2DE;
      color: #18181B;
      border: none;
      border-radius: 18px;
    }
    @media (max-width: 639px) {
      #chat-top-header-bar > div.pointer-events-auto.flex > div.inline-flex.items-center {
        width: 40px;
        height: 40px;
        padding: 0;
        gap: 0;
        justify-content: center;
        border-radius: 9999px;
      }
      #chat-top-header-bar > div.pointer-events-auto.flex > div.inline-flex.items-center > button {
        margin-left: 0;
      }
    }
    .liquid-glass-orb {
      isolation: isolate;
      background:
        radial-gradient(90% 70% at 50% 110%, rgba(230, 0, 118, 0.18) 0%, rgba(230, 0, 118, 0) 70%),
        radial-gradient(80% 80% at 30% 18%, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.06) 65%),
        rgba(252, 231, 243, 0.34);
      backdrop-filter: blur(14px) saturate(170%);
      -webkit-backdrop-filter: blur(14px) saturate(170%);
      border: 0;
      box-shadow:
        inset 0 -8px 14px -8px rgba(230, 0, 118, 0.20),
        inset 0 1px 1px rgba(255, 255, 255, 0.45),
        0 10px 26px -10px rgba(230, 0, 118, 0.34),
        0 2px 6px -2px rgba(24, 24, 27, 0.12);
    }
    /* Gradient hairline rim: bright at top-left, fading to a pink tint — avoids the flat white border */
    .liquid-glass-orb::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      background: linear-gradient(155deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.08) 42%, rgba(255, 255, 255, 0) 60%, rgba(230, 0, 118, 0.32) 100%);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      mask-composite: exclude;
      pointer-events: none;
      z-index: 20;
    }
    /* Soft specular glint layered above the mascot */
    .liquid-glass-orb::after {
      content: "";
      position: absolute;
      top: 5%;
      left: 20%;
      width: 44%;
      height: 24%;
      border-radius: 9999px;
      background: radial-gradient(ellipse at 50% 30%, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 70%);
      transform: rotate(-18deg);
      pointer-events: none;
      z-index: 20;
    }
    #chat-empty-hero .liquid-glass-orb {
      background: #ffffff;
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.9),
        0 10px 26px -10px rgba(24, 24, 27, 0.14),
        0 2px 6px -2px rgba(24, 24, 27, 0.12);
    }
    #chat-empty-hero .liquid-glass-orb::before {
      background: linear-gradient(155deg, rgba(255, 255, 255, 0.95) 0%, rgba(228, 228, 231, 0.5) 58%, rgba(212, 212, 216, 0.45) 100%);
    }
    .dashboard-mascot-choice {
      transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease, border-color 180ms ease, background-color 180ms ease;
    }
    .dashboard-mascot-choice:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 22px -12px rgba(24, 24, 27, 0.34);
    }
    .dashboard-mascot-choice:focus-visible {
      outline: 3px solid rgba(230, 0, 118, 0.28);
      outline-offset: 3px;
    }
    .dashboard-mascot-choice img {
      transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .dashboard-mascot-choice:hover img,
    .dashboard-mascot-choice[aria-pressed="true"] img {
      transform: scale(1.06) translateY(-3px);
    }
    .dashboard-avatar-swatch {
      transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease;
    }
    .dashboard-avatar-swatch:hover {
      transform: translateY(-2px);
    }
    .dashboard-avatar-swatch:focus-visible {
      outline: 3px solid rgba(230, 0, 118, 0.24);
      outline-offset: 3px;
    }
    @media (prefers-reduced-motion: reduce) {
      .dashboard-mascot-choice,
      .dashboard-mascot-choice img,
      .dashboard-avatar-swatch {
        transition: none;
      }
    }
    .glass-bubble-assistant {
      background: #FFFFFF;
      border: 1px solid rgba(228, 228, 231, 0.95);
      border-radius: 18px;
      box-shadow: 0 2px 6px rgba(24, 24, 27, 0.04);
    }
    .glass-step-pill {
      background: #FAFAFA;
      border: 1px solid rgba(228, 228, 231, 0.95);
      border-radius: 14px;
      box-shadow: 0 1px 2px rgba(24, 24, 27, 0.03);
      transition: all 140ms ease;
    }
    .glass-step-pill:hover {
      background: #FFFFFF;
      border-color: rgba(230, 0, 118, 0.32);
    }
    ::-webkit-scrollbar {
      width: 5px;
      height: 5px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: #E4E4E7;
      border-radius: 3px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #A1A1AA;
    }
  </style>
</head>
<body class="bg-white text-zinc-900 h-[100dvh] w-full overflow-hidden flex relative">

  <!-- Left Sidebar -->
  <aside id="app-sidebar" class="fixed inset-y-0 left-0 z-50 w-[248px] -translate-x-full lg:static lg:translate-x-0 border-r border-zinc-200/80 bg-[#FAF9F7] flex flex-col justify-between shrink-0 h-full select-none transition-all duration-200 ease-out shadow-2xl lg:shadow-none">
    <!-- Top & Middle Scrollable Area -->
    <div class="flex-1 flex flex-col min-h-0">
      <!-- Sidebar Brand Header -->
      <div class="px-4 pt-4 pb-3 flex items-center justify-between shrink-0">
        <a href="/" class="flex items-center gap-2 text-[16px] font-bold tracking-tight text-zinc-950 whitespace-nowrap">
          <span>Windface</span>
        </a>
        <div class="flex items-center gap-1">
          <button
            type="button"
            onclick="toggleDesktopSidebar()"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            class="hidden lg:flex w-7 h-7 rounded-lg items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/50 transition-colors cursor-pointer"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2"/>
              <path d="M9 3v18"/>
            </svg>
          </button>
          <button type="button" onclick="closeMobileSidebar()" aria-label="Close Menu" class="lg:hidden w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
              <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Sidebar Navigation Options -->
      <nav class="px-3 py-0.5 space-y-0.5 shrink-0" aria-label="Main Navigation">
        <!-- New -->
        <button type="button" onclick="startNewChatSession()" id="side-nav-new-chat" class="w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          <span>New</span>
        </button>

        <!-- 1. Chat -->
        <button onclick="switchTab('chat')" id="side-nav-chat" class="w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
          <span>Chat</span>
        </button>

        <!-- 2. Connections -->
        <button onclick="switchTab('control')" id="side-nav-control" class="w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          <span>Connections</span>
        </button>

        <!-- 3. Integrations -->
        <button onclick="switchTab('integrations')" id="side-nav-integrations" class="w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22v-5" />
            <path d="M9 8V2" />
            <path d="M15 8V2" />
            <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
          </svg>
          <span>Integrations</span>
        </button>

        <!-- 5. Nudges -->
        <button onclick="switchTab('nudges')" id="side-nav-nudges" class="w-full h-[38px] flex items-center justify-between gap-2 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <div class="flex items-center gap-2.5 min-w-0">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"/>
              <polyline points="12 7 12 12 15.5 14"/>
            </svg>
            <span>Nudges</span>
          </div>
          <span id="badge-nudges-count" class="h-[18px] min-w-[20px] px-1.5 inline-flex items-center justify-center text-[11px] font-semibold text-[#E60076] bg-[#FCE7F3] rounded-full tabular-nums leading-none">0</span>
        </button>
      </nav>

      <!-- Clean Flat Tasks List (No date grouping headers) -->
      <div class="flex-1 min-h-0 flex flex-col border-t border-zinc-200/70 mt-3 pt-3 px-3">
        <div class="px-2 pb-2 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase leading-none">TASKS</span>
            <span id="sidebar-chat-threads-count" class="text-[11px] font-medium text-zinc-400 tabular-nums leading-none">1</span>
          </div>
          <button
            type="button"
            onclick="toggleChatSearchBar()"
            title="Search tasks"
            class="w-6 h-6 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60 transition-colors cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7"/>
              <path d="m20 20-3.5-3.5"/>
            </svg>
          </button>
        </div>

        <!-- Collapsible Instant Thread Filter -->
        <div id="sidebar-chat-search-wrap" class="hidden px-0.5 pb-2 shrink-0">
          <input
            type="text"
            id="sidebar-chat-search-input"
            oninput="renderSidebarChatHistory()"
            placeholder="Search tasks..."
            class="w-full px-2.5 py-1.5 text-xs bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-400"
          />
        </div>

        <!-- Scrollable Clean Threads List -->
        <div id="sidebar-chat-history-list" class="flex-1 overflow-y-auto space-y-0.5 pr-0.5 pb-2">
          <div class="px-2.5 py-2 text-xs text-zinc-400">Loading tasks...</div>
        </div>
      </div>
    </div>

    <!-- Bottom User Profile Card (Opens Profile & Settings Modal with Memory & data) -->
    <div class="p-2.5 border-t border-zinc-200/60 bg-transparent shrink-0">
      <div
        id="sidebar-profile-trigger"
        role="button"
        tabindex="0"
        onclick="openProfileSettingsModal('memory')"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openProfileSettingsModal('memory');}"
        title="Open Memory & data, Preferences, and Profile"
        class="px-2.5 py-2 rounded-2xl border border-zinc-200/85 bg-white hover:bg-zinc-50/90 hover:border-zinc-300 active:scale-[0.99] transition-all flex items-center justify-between gap-2 shadow-2xs cursor-pointer"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-7 h-7 rounded-full bg-[#FCE7F3] text-[#E60076] font-semibold text-xs flex items-center justify-center shrink-0">
            AS
          </div>
          <div class="text-[13px] font-semibold text-zinc-900 truncate leading-tight">Ashutosh Singh</div>
        </div>
        <button
          type="button"
          onclick="event.stopPropagation(); openProfileSettingsModal('preferences')"
          title="Workspace settings &amp; preferences"
          aria-label="Open Settings"
          class="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors shrink-0 cursor-pointer"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </div>
  </aside>

  <!-- Right Main Workspace Column -->
  <div class="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#FAF9F6] relative">
    <!-- Main Viewport Content -->
    <main class="flex-1 bg-white flex flex-col min-w-0 min-h-0 overflow-hidden relative">
      <!-- Notification Banner -->
      <div id="toast-banner" class="hidden absolute top-2 inset-x-3 sm:inset-x-6 z-40 rounded-xl bg-zinc-900/90 backdrop-blur-md border border-zinc-800 px-3.5 sm:px-4 py-2.5 text-xs font-medium text-white flex items-center justify-between shadow-lg shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-2 h-2 rounded-full bg-[#E60076] shrink-0"></span>
          <span id="toast-text" class="truncate">Action completed.</span>
        </div>
        <button onclick="hideToast()" class="text-zinc-300 hover:text-white underline ml-3 shrink-0">Dismiss</button>
      </div>

      <!-- VIEW 1: CHAT INTERFACE (Clean Crisp White Background #FFFFFF) -->
      <section id="view-chat" class="flex-1 flex flex-col min-h-0 relative bg-white overflow-hidden">
        <!-- Floating Clean Top Bar -->
        <div id="chat-top-header-bar" class="absolute top-0 inset-x-0 z-30 px-3 sm:px-6 py-3 pointer-events-none bg-transparent flex items-center justify-between gap-2">
          <!-- Left Cluster: Desktop Expand Sidebar Trigger (when collapsed) + Mobile Menu + Active Thread Title -->
          <div class="pointer-events-auto flex items-center gap-2 min-w-0">
            <button
              type="button"
              onclick="toggleDesktopSidebar()"
              title="Expand sidebar"
              aria-label="Expand sidebar"
              class="desktop-sidebar-expand-btn hidden w-8 h-8 rounded-full bg-white/90 hover:bg-zinc-100 backdrop-blur-md border border-zinc-200/80 shadow-2xs items-center justify-center text-zinc-600 hover:text-zinc-950 shrink-0 transition-colors cursor-pointer"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="2"/>
                <path d="M9 3v18"/>
              </svg>
            </button>
            <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-white/80 backdrop-blur-md border border-zinc-200/90 rounded-full shadow-xs min-w-0">
              <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden w-6 h-6 -ml-1 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 cursor-pointer">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <div class="hidden sm:flex items-center gap-2 min-w-0">
                <span id="header-active-title" class="text-xs sm:text-sm font-semibold text-zinc-900 truncate max-w-[240px] md:max-w-[300px]">New conversation</span>
              </div>
            </div>
          </div>

          <!-- Windface mascot and label shown during active conversations -->
          <button
            type="button"
            id="chat-header-mascot"
            onclick="openDashboardMascotModal()"
            aria-label="Choose your Windface mascot"
            title="Choose your Windface mascot"
            class="hidden pointer-events-auto absolute left-1/2 top-2 -translate-x-1/2 flex-col items-center z-20 select-none cursor-pointer group focus:outline-none"
          >
            <span class="relative w-[64px] h-[64px] sm:w-[72px] sm:h-[72px] rounded-full bg-white border border-zinc-200/70 shadow-[0_2px_10px_rgba(24,24,27,0.06)] overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.04] shrink-0">
              <img id="chat-header-mascot-image" src="${safeSsrMascotSrcHtml}" alt="${safeSsrMascotNameHtml} Windface mascot" class="w-[82%] h-[82%] object-contain translate-y-[4%] drop-shadow-[0_2px_4px_rgba(24,24,27,0.12)]" />
            </span>
            <span id="chat-header-mascot-name" class="-mt-2 relative z-10 inline-flex items-center px-3 py-0.5 rounded-full bg-white border border-zinc-200/80 shadow-[0_2px_8px_rgba(24,24,27,0.06)] text-[11px] font-semibold text-zinc-900 tracking-[-0.01em]">
              ${safeSsrMascotNameHtml}
            </span>
          </button>

          <!-- Action Buttons Capsule -->
          <div class="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button onclick="startNewChatSession()" class="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-white/90 backdrop-blur-md border border-zinc-200/80 rounded-full shadow-2xs whitespace-nowrap cursor-pointer hover:bg-zinc-50 transition-colors">
              <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              <span class="hidden sm:inline">New</span>
            </button>
          </div>
        </div>

        <!-- Chat Messages Stream (Visible for active conversations; hidden during centered New Chat welcome state) -->
        <div id="chat-messages-container" class="flex-1 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 pt-20 sm:pt-16 pb-44 sm:pb-36 space-y-4 sm:space-y-5 bg-white">
          <div id="chat-loading-spiral-wrapper" class="flex-1 min-h-[55vh] flex items-center justify-center p-6 select-none">
            <div class="w-9 h-9 rounded-full border-[3px] border-pink-200 border-t-[#E60076] animate-spin"></div>
          </div>
        </div>

        <!-- New Chat Empty-State Top Flex Spacer (centers hero + composer + cards optically without clipping short viewports) -->
        <div id="chat-empty-top-spacer" class="hidden flex-1 min-h-[60px] shrink-0"></div>

        <!-- New Chat Welcome Hero (Shown only when active chat has 0 messages) -->
        <div id="chat-empty-hero" class="hidden w-full max-w-[660px] mx-auto px-4 sm:px-6 flex flex-col items-center text-center mb-6 sm:mb-7 shrink-0 select-none">
          <div class="flex flex-col items-center">
            <button
              type="button"
              onclick="openDashboardMascotModal()"
              aria-label="Choose your Windface mascot"
              title="Choose your Windface mascot"
              class="group flex flex-col items-center rounded-full cursor-pointer focus:outline-none"
            >
              <span class="relative w-[96px] h-[96px] rounded-full liquid-glass-orb overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.04]">
                <img id="chat-empty-mascot-image" src="${safeSsrMascotSrcHtml}" alt="${safeSsrMascotNameHtml} Windface mascot" class="w-[80%] h-[80%] object-contain translate-y-[4%] relative z-10 drop-shadow-[0_3px_5px_rgba(24,24,27,0.12)]" />
              </span>
              <span id="chat-empty-mascot-name" class="-mt-3 relative z-10 inline-flex items-center px-3 py-0.5 rounded-full bg-white border border-zinc-200/80 shadow-[0_2px_8px_rgba(24,24,27,0.06)] text-[11px] font-semibold text-zinc-900 tracking-[-0.01em]">
                ${safeSsrMascotNameHtml}
              </span>
            </button>
          </div>
          <h1 id="chat-empty-greeting" class="mt-4 text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-zinc-950 leading-tight">
            Good morning
          </h1>
          <p class="mt-1.5 text-[14px] sm:text-[15px] font-normal text-zinc-400">
            What should I take care of today?
          </p>
        </div>

        <!-- Chat Composer Dock (Bottom-docked in active chats; centered between hero & cards in New Chat state) -->
        <div id="chat-composer-wrapper" class="absolute bottom-0 inset-x-0 px-3 sm:px-6 pb-4 pt-6 pointer-events-none z-20 flex flex-col justify-end bg-gradient-to-t from-white via-white/90 to-transparent">
          <!-- Google AI Studio Style Floating Question Modal on Top of the Type Box -->
          <div id="ask-user-floating-dock" class="pointer-events-auto hidden w-[896px] max-w-full mx-auto mb-2.5 z-30 transition-all duration-200"></div>

          <!-- Attached Image Preview Bar -->
          <div id="chat-image-preview-bar" class="pointer-events-auto hidden w-[896px] max-w-full mx-auto mb-2 px-3 py-2 rounded-2xl glass-card flex items-center justify-between gap-3 shadow-md">
            <div class="flex items-center gap-3 min-w-0">
              <img id="chat-image-preview-thumb" src="" alt="Attached image" class="w-11 h-11 rounded-xl object-cover border border-zinc-200/80 shrink-0 bg-zinc-100" />
              <div class="min-w-0">
                <div id="chat-image-preview-name" class="text-xs font-semibold text-zinc-900 truncate">document.jpg</div>
                <div class="text-[11px] text-zinc-500">Windface will read this image &amp; auto-save any profile or delivery address details to Agent Memory</div>
              </div>
            </div>
            <button
              type="button"
              onclick="clearChatImageAttachment()"
              class="px-2.5 py-1 text-xs font-semibold glass-btn text-zinc-700 hover:text-rose-600 rounded-lg shrink-0"
            >
              Remove
            </button>
          </div>

          <form
            id="chat-form"
            onsubmit="handleChatSubmit(event)"
            class="pointer-events-auto w-[896px] max-w-full mx-auto bg-white border border-zinc-200/90 rounded-[24px] shadow-[0_8px_30px_rgba(24,24,27,0.06)] focus-within:border-zinc-300 focus-within:shadow-[0_12px_36px_rgba(24,24,27,0.09)] px-4 sm:px-5 pt-4 pb-3.5 transition-all duration-200 flex flex-col gap-2.5 relative"
          >
            <!-- Active Voice Recording Bar (shown when recording speech) -->
            <div id="chat-voice-recording-bar" class="hidden w-full items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-pink-50/90 border border-pink-200 text-xs font-medium text-pink-700 animate-in fade-in duration-150">
              <div class="flex items-center gap-2 min-w-0">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E60076] opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E60076]"></span>
                </span>
                <span class="font-semibold text-zinc-900 truncate">Listening... speak your message</span>
                <span class="hidden sm:inline text-[11px] text-pink-600">· Click mic or send to finish</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <div class="flex items-center gap-0.5">
                  <span class="w-1 h-3 bg-[#E60076] rounded-full animate-pulse"></span>
                  <span class="w-1 h-4 bg-[#E60076] rounded-full animate-pulse delay-75"></span>
                  <span class="w-1 h-2 bg-[#E60076] rounded-full animate-pulse delay-150"></span>
                  <span class="w-1 h-5 bg-[#E60076] rounded-full animate-pulse"></span>
                </div>
                <button type="button" onclick="cancelVoiceRecording(event)" class="text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 cursor-pointer">Cancel</button>
              </div>
            </div>

            <!-- Top Textarea Area -->
            <div class="w-full min-w-0 flex items-start gap-2">
              <textarea
                id="chat-input"
                rows="1"
                placeholder="Ask Windface a task..."
                oninput="handleChatInputAutoResize(this)"
                onkeydown="handleChatInputKeydown(event)"
                class="w-full min-w-0 resize-none bg-transparent text-zinc-900 placeholder-zinc-400 text-[15px] leading-relaxed focus:outline-none p-0 max-h-44 overflow-y-auto break-words box-border whitespace-pre-wrap"
                autocomplete="off"
              ></textarea>
            </div>

            <!-- Bottom Action Controls Row -->
            <div class="w-full flex items-center justify-between gap-2 shrink-0">
              <!-- Left Action: + Icon Attachment Menu + Active Indicators -->
              <div class="relative flex items-center gap-2 min-w-0 flex-wrap">
                <!-- Hidden inputs for Files, Media, and Camera -->
                <input
                  type="file"
                  id="chat-file-input"
                  accept="*/*"
                  class="hidden"
                  onchange="handleChatFileSelected(event)"
                />
                <input
                  type="file"
                  id="chat-image-input"
                  accept="image/*"
                  class="hidden"
                  onchange="handleChatImageSelected(event)"
                />
                <input
                  type="file"
                  id="chat-camera-input"
                  accept="image/*"
                  capture="environment"
                  class="hidden"
                  onchange="handleChatImageSelected(event)"
                />

                <!-- + Button (Clean White Circle with Stealth Indicator) -->
                <button
                  type="button"
                  id="chat-attach-btn"
                  onclick="toggleChatAttachMenu(event)"
                  title="Add files, use Nudges, or toggle Stealth Mode"
                  aria-label="Attach"
                  class="relative w-9 h-9 rounded-full bg-white hover:bg-zinc-100 active:bg-zinc-200 text-zinc-700 hover:text-zinc-950 border border-zinc-200/90 shadow-2xs active:scale-95 flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0 select-none"
                >
                  <svg id="chat-attach-icon" class="w-4 h-4 transition-transform duration-200 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  <!-- Stealth Mode Dot Badge on + Button -->
                  <span id="chat-attach-stealth-dot" class="hidden absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#E60076] ring-2 ring-white"></span>
                </button>

                <!-- Active Stealth Mode Pill (Shown when Stealth Mode is ON) -->
                <div
                  id="chat-stealth-mode-pill"
                  class="hidden items-center gap-2 px-2.5 py-1 rounded-xl bg-white/95 hover:bg-white backdrop-blur-md border border-pink-200/90 shadow-2xs text-xs font-medium text-zinc-800 transition-all select-none"
                  title="Stealth Mode is active. Agent is ultra-cautious and strictly avoids risky tasks & deletions."
                >
                  <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span class="font-semibold text-zinc-900 whitespace-nowrap">Stealth Mode</span>
                  <span class="text-[10px] font-semibold text-[#BE185D] bg-[#FCE7F3] border border-[#FBCFE8] px-1.5 py-0.5 rounded-md leading-none whitespace-nowrap">Active</span>
                  <button
                    type="button"
                    onclick="revokeStealthMode(event)"
                    class="ml-0.5 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-md p-0.5 cursor-pointer leading-none transition-colors flex items-center justify-center"
                    title="Click to revoke Stealth Mode and restore standard mode"
                  ><svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
                </div>

                <!-- Active Voice Mode Pill (Shown when Voice Mode is active) -->
                <div
                  id="chat-voice-mode-pill"
                  class="hidden items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/95 hover:bg-white backdrop-blur-md border border-zinc-200/90 shadow-2xs text-xs font-medium text-zinc-800 transition-all select-none"
                  title="Voice Mode is active · Agent speaks back responses out loud"
                >
                  <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  </svg>
                  <span class="font-semibold text-zinc-900 whitespace-nowrap">Voice</span>
                  <button
                    type="button"
                    onclick="toggleVoiceModeAudioResponse(event)"
                    id="chat-voice-mode-toggle-label"
                    class="text-[10px] font-semibold text-[#BE185D] bg-[#FCE7F3] border border-[#FBCFE8] px-1.5 py-0.5 rounded-md leading-none whitespace-nowrap cursor-pointer hover:bg-pink-100"
                  >Audio ON</button>
                  <button
                    type="button"
                    onclick="turnOffVoiceMode(event)"
                    class="ml-0.5 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-md p-0.5 cursor-pointer leading-none transition-colors flex items-center justify-center"
                    title="Turn off Voice Mode"
                  ><svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
                </div>

                <!-- Subtle inline pill shown only when /nudge or a /<nudge-slug> is in the input -->
                <div
                  id="chat-slash-nudge-pill"
                  class="hidden items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/90 border border-zinc-200/90 text-xs font-medium text-zinc-700 select-none"
                >
                  <span id="chat-slash-nudge-pill-label" class="font-mono font-semibold text-[#E60076]">/nudge</span>
                  <span id="chat-slash-nudge-pill-sub" class="text-[11px] text-zinc-500 hidden sm:inline">Daily task</span>
                  <button
                    type="button"
                    onclick="clearSlashNudgeCommand()"
                    class="ml-0.5 text-zinc-400 hover:text-zinc-700 cursor-pointer leading-none"
                    title="Clear /nudge"
                  >&times;</button>
                </div>

                <!-- Solid Opaque White Popover Menu + Side Flyout for Nudges -->
                <div
                  id="chat-attach-dropdown"
                  class="hidden absolute bottom-11 left-0 z-50 w-56 p-1.5 bg-white border border-zinc-200 rounded-2xl shadow-[0_14px_38px_-4px_rgba(24,24,27,0.16),0_4px_12px_-2px_rgba(24,24,27,0.08)] flex flex-col gap-0.5"
                >
                  <button
                    type="button"
                    onclick="triggerAttachAction('file')"
                    class="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <svg class="w-4 h-4 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                      </svg>
                      <span class="truncate">Upload or add files</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onclick="triggerAttachAction('camera')"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
                  >
                    <svg class="w-4 h-4 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
                      <circle cx="12" cy="13" r="3"/>
                    </svg>
                    <span class="truncate">Take a photo</span>
                  </button>

                  <button
                    type="button"
                    onclick="triggerAttachAction('image')"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
                  >
                    <svg class="w-4 h-4 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                      <circle cx="9" cy="9" r="2"/>
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
                    </svg>
                    <span class="truncate">Photos &amp; media</span>
                  </button>

                  <div class="my-1 border-t border-zinc-100"></div>

                  <!-- Split Nudges Row: Click main area -> inserts /nudge; Click > arrow (or hover) -> opens Nudges list flyout -->
                  <div
                    id="chat-attach-nudges-row"
                    onmouseenter="openNudgesFlyoutOnHover()"
                    class="relative w-full flex items-center rounded-xl text-zinc-800 hover:bg-zinc-100 transition-colors"
                  >
                    <button
                      type="button"
                      onclick="insertSlashNudgeCommand('/nudge')"
                      class="flex-1 flex items-center gap-2.5 pl-3 pr-1.5 py-2 text-left text-[13px] font-medium text-zinc-800 hover:text-zinc-950 cursor-pointer min-w-0 rounded-l-xl"
                      title="Click to insert /nudge in chat"
                    >
                      <svg class="w-4 h-4 text-zinc-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <line x1="9" y1="13" x2="15" y2="13"/>
                        <line x1="9" y1="17" x2="13" y2="17"/>
                      </svg>
                      <span class="truncate">Nudges</span>
                    </button>
                    <button
                      type="button"
                      id="chat-nudges-arrow-btn"
                      onclick="toggleNudgesFlyoutMenu(event)"
                      class="px-2.5 py-2 rounded-r-xl text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200 transition-colors cursor-pointer shrink-0 flex items-center justify-center"
                      title="Select an existing nudge or manage nudges"
                      aria-label="Open nudges list"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </button>

                    <!-- Side Flyout Submenu: Solid Opaque White List of Nudges + New Nudge + Manage Nudges -->
                    <div
                      id="chat-nudges-flyout"
                      class="hidden absolute left-full bottom-0 ml-2 z-50 w-60 p-1.5 bg-white border border-zinc-200 rounded-2xl shadow-[0_14px_38px_-4px_rgba(24,24,27,0.16),0_4px_12px_-2px_rgba(24,24,27,0.08)] flex flex-col gap-0.5"
                    >
                      <div id="chat-nudges-flyout-list" class="max-h-52 overflow-y-auto flex flex-col gap-0.5">
                      </div>

                      <div class="my-1 border-t border-zinc-100"></div>

                      <button
                        type="button"
                        onclick="insertSlashNudgeCommand('/nudge')"
                        class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
                      >
                        <svg class="w-4 h-4 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                          <path d="M12 5v14M5 12h14"/>
                        </svg>
                        <span>New nudge</span>
                      </button>

                      <button
                        type="button"
                        onclick="closeChatAttachMenu(); switchTab('nudges');"
                        class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
                      >
                        <svg class="w-4 h-4 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                          <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                        </svg>
                        <span>Manage nudges</span>
                      </button>
                    </div>
                  </div>

                  <div class="my-1 border-t border-zinc-100"></div>

                  <!-- Stealth Mode Row in + Menu -->
                  <button
                    type="button"
                    id="stealth-mode-menu-item"
                    onclick="toggleStealthMode(event)"
                    class="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-800 hover:bg-pink-50/50 hover:text-zinc-950 transition-colors cursor-pointer group select-none"
                    title="Toggle Stealth Mode for ultra-cautious execution"
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div id="stealth-mode-menu-icon-wrap" class="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-500 border border-zinc-200/60 flex items-center justify-center shrink-0 transition-colors">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                        </svg>
                      </div>
                      <div class="flex flex-col min-w-0">
                        <div class="flex items-center gap-1.5">
                          <span class="truncate font-semibold text-zinc-900 group-hover:text-black">Stealth</span>
                          <span id="stealth-mode-menu-badge" class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-500 uppercase tracking-wider">OFF</span>
                        </div>
                        <span class="text-[10px] text-zinc-400 group-hover:text-zinc-500 leading-tight">Ultra-cautious · Avoids risky tasks</span>
                      </div>
                    </div>
                    <div id="stealth-mode-toggle-track" class="w-8 h-[18px] rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0">
                      <div id="stealth-mode-toggle-thumb" class="w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0"></div>
                    </div>
                  </button>
                </div>
              </div>

              <!-- Right Action: Voice Input & Circular Send / Stop Button -->
              <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <!-- Voice Mode / Speech Recognition Button -->
                <button
                  type="button"
                  id="chat-voice-btn"
                  onclick="toggleVoiceRecording(event)"
                  title="Voice message (Speech-to-Text) · Click to speak your task"
                  aria-label="Voice input"
                  class="w-9 h-9 rounded-full bg-transparent hover:bg-zinc-100 active:bg-zinc-200 text-zinc-700 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer shrink-0 select-none"
                >
                  <svg id="chat-voice-icon" class="w-4 h-4 text-zinc-700 transition-colors pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="22"></line>
                  </svg>
                </button>

                <button
                  type="submit"
                  id="chat-send-btn"
                  title="Send"
                  aria-label="Send"
                  class="w-9 h-9 rounded-full bg-[#E60076] hover:bg-[#CC0069] active:bg-[#B8005E] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 19V5M5 12l7-7 7 7"/>
                  </svg>
                </button>
              </div>
            </div>
          </form>
        </div>

        <!-- New Chat Quick-Action Cards -->
        <div id="chat-empty-suggestions" class="hidden w-full px-4 sm:px-6 mt-5 shrink-0">
          <div class="w-full max-w-[660px] mx-auto">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <!-- Card 1: Book a train -->
            <button
              type="button"
              onclick="useEmptyChatSuggestion('Book a train ticket on IRCTC from ')"
              class="group flex flex-col items-start p-4 rounded-[18px] bg-[#F4F4F5]/80 hover:bg-[#ECECEE] active:scale-[0.99] border border-zinc-200/50 transition-all text-left cursor-pointer"
            >
              <div class="w-8 h-8 rounded-[10px] bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center mb-3.5 shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="3" width="16" height="14" rx="3"/>
                  <path d="M4 11h16"/>
                  <path d="M12 3v8"/>
                  <circle cx="8.5" cy="14" r="1" fill="currentColor" stroke="none"/>
                  <circle cx="15.5" cy="14" r="1" fill="currentColor" stroke="none"/>
                  <path d="m8 17-2 4"/>
                  <path d="m16 17 2 4"/>
                </svg>
              </div>
              <span class="text-[13.5px] font-semibold text-zinc-950 leading-snug">Book a train</span>
              <span class="text-[11.5px] font-normal text-zinc-500 mt-0.5 leading-snug">IRCTC · ConfirmTkt</span>
            </button>

            <!-- Card 2: Order groceries -->
            <button
              type="button"
              onclick="useEmptyChatSuggestion('Order groceries on Blinkit: ')"
              class="group flex flex-col items-start p-4 rounded-[18px] bg-[#F4F4F5]/80 hover:bg-[#ECECEE] active:scale-[0.99] border border-zinc-200/50 transition-all text-left cursor-pointer"
            >
              <div class="w-8 h-8 rounded-[10px] bg-[#FEF3C7] text-[#D97706] flex items-center justify-center mb-3.5 shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m5 11 4-7"/>
                  <path d="m19 11-4-7"/>
                  <path d="M2 11h20"/>
                  <path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.6-7.4"/>
                  <path d="m9 11 1 9"/>
                  <path d="m15 11-1 9"/>
                </svg>
              </div>
              <span class="text-[13.5px] font-semibold text-zinc-950 leading-snug">Order groceries</span>
              <span class="text-[11.5px] font-normal text-zinc-500 mt-0.5 leading-snug">Blinkit · Zepto</span>
            </button>

            <!-- Card 3: Pay a bill -->
            <button
              type="button"
              onclick="useEmptyChatSuggestion('Pay my electricity bill ')"
              class="group flex flex-col items-start p-4 rounded-[18px] bg-[#F4F4F5]/80 hover:bg-[#ECECEE] active:scale-[0.99] border border-zinc-200/50 transition-all text-left cursor-pointer"
            >
              <div class="w-8 h-8 rounded-[10px] bg-[#D1FAE5] text-[#059669] flex items-center justify-center mb-3.5 shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13 2L4.09 12.63A1 1 0 0 0 4.86 14.27H11L10 22L18.91 11.37A1 1 0 0 0 18.14 9.73H12L13 2Z"/>
                </svg>
              </div>
              <span class="text-[13.5px] font-semibold text-zinc-950 leading-snug">Pay a bill</span>
              <span class="text-[11.5px] font-normal text-zinc-500 mt-0.5 leading-snug">Electricity · Water</span>
            </button>

            <!-- Card 4: Recharge mobile -->
            <button
              type="button"
              onclick="useEmptyChatSuggestion('Recharge my Jio mobile number ')"
              class="group flex flex-col items-start p-4 rounded-[18px] bg-[#F4F4F5]/80 hover:bg-[#ECECEE] active:scale-[0.99] border border-zinc-200/50 transition-all text-left cursor-pointer"
            >
              <div class="w-8 h-8 rounded-[10px] bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center mb-3.5 shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="6" y="2" width="12" height="20" rx="2.5"/>
                  <line x1="12" y1="18" x2="12.01" y2="18"/>
                </svg>
              </div>
              <span class="text-[13.5px] font-semibold text-zinc-950 leading-snug">Recharge mobile</span>
              <span class="text-[11.5px] font-normal text-zinc-500 mt-0.5 leading-snug">Jio · Airtel</span>
            </button>
          </div>
          </div>
        </div>

        <!-- New Chat Empty-State Bottom Flex Spacer -->
        <div id="chat-empty-bottom-spacer" class="hidden flex-[1.2] min-h-[36px] shrink-0"></div>
      </section>

      <!-- VIEW 2: CONNECTIONS (CONTROL CENTER + CONSUMER APP DIRECTORY) -->
      <section id="view-control" class="hidden flex-1 px-5 sm:px-8 lg:px-10 py-6 sm:py-8 overflow-y-auto bg-white">
        <div class="max-w-[1140px] mx-auto space-y-7">
          <!-- Header Row -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="flex items-start gap-3">
              <button type="button" onclick="toggleDesktopSidebar()" title="Expand sidebar" aria-label="Expand sidebar" class="desktop-sidebar-expand-btn hidden w-8 h-8 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 shadow-2xs items-center justify-center text-zinc-600 hover:text-zinc-950 shrink-0 mt-1 transition-colors cursor-pointer">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="18" x="3" y="3" rx="2"/>
                  <path d="M9 3v18"/>
                </svg>
              </button>
              <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-1 cursor-pointer">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <div>
                <h1 class="text-[26px] sm:text-[28px] font-bold text-zinc-950 tracking-tight leading-tight" style="text-wrap: balance;">Connections</h1>
                <p class="text-[13.5px] text-zinc-500 mt-1">
                  Connect popular Indian and daily-life apps in real time, and manage Windface's active website sessions.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                id="btn-refresh-logins"
                onclick="loadWebsiteLogins(true, true)"
                title="Refresh connections"
                aria-label="Refresh connections"
                class="w-9 h-9 rounded-full bg-white hover:bg-zinc-50 active:scale-95 border border-zinc-200/90 flex items-center justify-center text-zinc-700 hover:text-zinc-950 transition-all cursor-pointer shrink-0"
              >
                <svg id="icon-refresh-logins" class="w-4 h-4 transition-transform" viewBox="0 0 24 24" fill="none">
                  <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
              <button
                type="button"
                onclick="openWebsiteLoginModal()"
                class="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.98] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-all shrink-0"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
                <span>Add login</span>
              </button>
            </div>
          </div>

          <!-- Summary KPI Row -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="bg-[#F4F4F5]/90 rounded-[20px] px-5 py-4 flex items-center gap-4">
              <div class="w-11 h-11 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0 text-emerald-600">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9"/>
                  <path d="M3.6 9h16.8M3.6 15h16.8"/>
                  <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/>
                </svg>
              </div>
              <div class="min-w-0">
                <div id="metric-active-logins" class="text-[22px] font-bold text-zinc-950 leading-none [font-variant-numeric:tabular-nums]">0</div>
                <div class="text-xs text-zinc-500 mt-1.5">Signed in now</div>
              </div>
            </div>

            <div class="bg-[#F4F4F5]/90 rounded-[20px] px-5 py-4 flex items-center gap-4">
              <div class="w-11 h-11 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0 text-zinc-800">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="7.5" cy="15.5" r="4.5"/>
                  <path d="m21 2-9.6 9.6"/>
                  <path d="m15.5 7.5 3 3L22 7l-3-3"/>
                </svg>
              </div>
              <div class="min-w-0">
                <div id="metric-saved-credentials" class="text-[22px] font-bold text-zinc-950 leading-none [font-variant-numeric:tabular-nums]">0</div>
                <div class="text-xs text-zinc-500 mt-1.5">Saved logins</div>
              </div>
            </div>

            <div class="bg-[#F4F4F5]/90 rounded-[20px] px-5 py-4 flex items-center gap-4">
              <div class="w-11 h-11 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0 text-amber-600">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2a10 10 0 1 0 10 10c0-.46-.03-.92-.09-1.36a.75.75 0 0 0-1.08-.57 3 3 0 0 1-3.98-3.98.75.75 0 0 0-.57-1.08A10.1 10.1 0 0 0 12 2Zm-3 7.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm1.5 6.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm4.75-2.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"/>
                </svg>
              </div>
              <div class="min-w-0">
                <div id="metric-total-cookies" class="text-[22px] font-bold text-zinc-950 leading-none [font-variant-numeric:tabular-nums]">0</div>
                <div class="text-xs text-zinc-500 mt-1.5">Session cookies</div>
              </div>
            </div>
          </div>

          <!-- Unified View Mode Switcher -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-3.5">
            <div class="inline-flex items-center p-1 rounded-full bg-[#F4F4F5] gap-1">
              <button
                type="button"
                id="connections-view-discover"
                onclick="setConnectionsViewMode('discover')"
                class="px-3.5 h-8 rounded-full bg-white text-zinc-950 text-xs font-semibold shadow-2xs whitespace-nowrap transition-all cursor-pointer"
              >
                App Directory
              </button>
              <button
                type="button"
                id="connections-view-active"
                onclick="setConnectionsViewMode('active')"
                class="px-3.5 h-8 rounded-full bg-transparent text-zinc-500 hover:text-zinc-900 text-xs font-medium whitespace-nowrap transition-all cursor-pointer"
              >
                Active Logins &amp; Permissions
              </button>
            </div>
            <div id="connections-directory-summary" class="text-xs text-zinc-500 [font-variant-numeric:tabular-nums]">
              54 apps · 9 categories
            </div>
          </div>

          <!-- PART 1: APP STORE CONSUMER DIRECTORY -->
          <div id="connections-discover-section" class="space-y-4">
            <!-- Explore by Category Grid -->
            <div class="space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 class="text-[17px] font-bold text-zinc-950 tracking-tight leading-snug">Explore apps</h2>
                  <p class="text-xs text-zinc-500 mt-0.5">Local Indian consumer portals and global daily-life apps across every category.</p>
                </div>
                <div class="w-full sm:w-[320px] h-10 rounded-full bg-[#F4F4F5]/90 border border-transparent focus-within:border-zinc-300 focus-within:bg-white px-4 flex items-center gap-2.5 transition-all">
                  <svg class="w-4 h-4 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="7"/>
                    <path d="m20 20-3.5-3.5"/>
                  </svg>
                  <input
                    type="text"
                    id="connections-app-search"
                    oninput="renderConsumerAppsDirectory()"
                    placeholder="Search apps, trains, food, bills, ID..."
                    autocomplete="off"
                    class="flex-1 min-w-0 bg-transparent text-[13px] text-zinc-900 placeholder-zinc-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    id="connections-app-search-clear"
                    onclick="clearConsumerAppSearch()"
                    aria-label="Clear search"
                    class="hidden w-5 h-5 rounded-full bg-zinc-200/80 hover:bg-zinc-300 text-zinc-600 flex items-center justify-center text-[11px] cursor-pointer shrink-0"
                  >
                    &times;
                  </button>
                </div>
              </div>

              <!-- App Store Category Filter Strip -->
              <div id="connections-category-tabs" class="flex flex-wrap items-center gap-1.5">
                <!-- Rendered dynamically by renderConsumerCategoryTabs() -->
              </div>

              <!-- Consumer Apps Listing Grid -->
              <div id="connections-catalog-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                <!-- Rendered dynamically by renderConsumerAppsDirectory() -->
              </div>
            </div>
          </div>

          <!-- PART 2: ACTIVE LOGINS & GLOBAL AGENT PERMISSIONS -->
          <div id="connections-active-section" class="hidden space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 class="text-[17px] font-bold text-zinc-950 tracking-tight leading-snug">Active logins &amp; guardrails</h2>
                <p class="text-xs text-zinc-500 mt-0.5">Live browser sessions, saved credentials, and global safety settings.</p>
              </div>
            </div>

            <!-- Two-Column Workspace Body -->
            <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_304px] xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
              <!-- Left Column: Search, Filter & Websites Accordion -->
              <div class="min-w-0 space-y-4">
                <div class="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div class="flex-1 min-w-0 h-10 rounded-full bg-[#F4F4F5]/90 border border-transparent focus-within:border-zinc-300 focus-within:bg-white px-4 flex items-center gap-2.5 transition-all">
                    <svg class="w-4 h-4 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="11" cy="11" r="7"/>
                      <path d="m20 20-3.5-3.5"/>
                    </svg>
                    <input
                      type="text"
                      id="control-search-input"
                      oninput="renderWebsiteLogins()"
                      placeholder="Search active logins"
                      autocomplete="off"
                      class="flex-1 min-w-0 bg-transparent text-[13.5px] text-zinc-900 placeholder-zinc-400 focus:outline-none"
                    />
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      id="control-filter-all"
                      onclick="setControlFilter('all')"
                      class="px-3.5 h-9 rounded-full bg-white border border-zinc-200/90 text-zinc-950 text-xs font-semibold shadow-2xs whitespace-nowrap transition-all cursor-pointer"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      id="control-filter-signed_in"
                      onclick="setControlFilter('signed_in')"
                      class="px-3 h-9 rounded-full bg-transparent border border-transparent text-zinc-500 hover:text-zinc-900 text-xs font-medium whitespace-nowrap transition-all cursor-pointer"
                    >
                      Signed in
                    </button>
                    <button
                      type="button"
                      id="control-filter-signed_out"
                      onclick="setControlFilter('signed_out')"
                      class="px-3 h-9 rounded-full bg-transparent border border-transparent text-zinc-500 hover:text-zinc-900 text-xs font-medium whitespace-nowrap transition-all cursor-pointer"
                    >
                      Signed out
                    </button>
                  </div>
                </div>

                <!-- Websites Accordion Card -->
                <div id="logins-accordion-list" class="bg-white rounded-[22px] border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden">
                  <div class="py-12 px-6 text-center text-sm text-zinc-500">Loading website logins...</div>
                </div>
              </div>

              <!-- Right Column: Global Agent Permissions & Sign Out Everywhere -->
              <div class="space-y-4">
                <!-- Agent Permissions Card -->
                <div class="bg-white rounded-[22px] border border-zinc-200/80 p-5">
                  <div class="pb-3.5">
                    <h3 class="text-[14.5px] font-semibold text-zinc-950 leading-snug">Agent permissions</h3>
                    <p class="text-xs text-zinc-500 mt-0.5">Applies to every website.</p>
                  </div>
                  <div id="control-global-permissions" class="divide-y divide-zinc-100">
                    <!-- Rendered dynamically by renderControlGlobalPermissions() -->
                  </div>
                </div>

                <!-- Sign Out Everywhere Danger Card -->
                <div class="bg-white rounded-[20px] border border-red-200/80 p-5 space-y-3.5">
                  <div>
                    <h3 class="text-[14px] font-semibold text-zinc-950 leading-snug">Sign out everywhere</h3>
                    <p class="text-xs text-zinc-500 mt-1">Clears all cookies and saved logins.</p>
                  </div>
                  <button
                    type="button"
                    id="btn-revoke-all-access"
                    onclick="handleRevokeAllAccess()"
                    class="inline-flex items-center gap-2 px-4 h-9 rounded-full bg-[#FEE2E2]/80 hover:bg-[#FECACA]/90 active:scale-[0.98] text-xs font-semibold text-[#DC2626] whitespace-nowrap transition-all cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                      <polyline points="16 17 21 12 16 7"/>
                      <line x1="21" x2="9" y1="12" y2="12"/>
                    </svg>
                    <span id="text-revoke-all-access">Revoke all access</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ADD / EDIT WEBSITE LOGIN MODAL -->
        <div
          id="website-login-modal"
          onclick="if(event.target===this) closeWebsiteLoginModal()"
          class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 backdrop-blur-sm"
        >
          <div class="bg-white rounded-[24px] border border-zinc-200/80 shadow-[0_24px_64px_rgba(0,0,0,0.14)] max-w-[560px] w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
            <!-- Modal Header -->
            <div class="px-6 py-5 border-b border-zinc-100 flex items-start justify-between gap-4 bg-white shrink-0">
              <div class="flex items-center gap-3.5 min-w-0">
                <div class="w-10 h-10 rounded-[14px] bg-zinc-950 text-white flex items-center justify-center shrink-0">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="7.5" cy="15.5" r="4.5"/>
                    <path d="m21 2-9.6 9.6"/>
                    <path d="m15.5 7.5 3 3L22 7l-3-3"/>
                  </svg>
                </div>
                <div class="min-w-0">
                  <h3 id="website-login-modal-title" class="text-[16px] font-semibold text-zinc-950 tracking-tight leading-snug truncate">Add website login</h3>
                  <p id="website-login-modal-subtitle" class="text-xs text-zinc-500 mt-0.5 leading-snug">Saved securely for automatic sign-in when sessions expire.</p>
                </div>
              </div>
              <button
                type="button"
                onclick="closeWebsiteLoginModal()"
                aria-label="Close modal"
                class="w-8 h-8 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition-colors shrink-0 cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>

            <!-- Modal Form Body -->
            <form id="website-login-form" onsubmit="handleSaveWebsiteLogin(event)" class="flex flex-col min-h-0 flex-1">
              <div class="p-6 space-y-5 overflow-y-auto flex-1">
                <!-- WEBSITE -->
                <div>
                  <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Website</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label for="wl-domain" class="block text-xs font-medium text-zinc-800 mb-1.5">Website domain or URL <span class="text-rose-500">*</span></label>
                      <input type="text" id="wl-domain" required placeholder="e.g. parivahan.gov.in" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                    <div>
                      <label for="wl-site-name" class="block text-xs font-medium text-zinc-800 mb-1.5">Portal name</label>
                      <input type="text" id="wl-site-name" placeholder="e.g. Parivahan Sewa" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                </div>

                <!-- SIGN-IN METHOD -->
                <div>
                  <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Sign-in method</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label for="wl-auth-method" class="block text-xs font-medium text-zinc-800 mb-1.5">Login type</label>
                      <div class="relative">
                        <select id="wl-auth-method" onchange="handleLoginAuthMethodChange()" class="w-full appearance-none px-3.5 pr-9 h-10 text-[13.5px] bg-white text-zinc-900 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors cursor-pointer">
                          <option value="password">Fixed password</option>
                          <option value="otp_only">OTP / verification code</option>
                        </select>
                        <svg class="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m6 9 6 6 6-6"/>
                        </svg>
                      </div>
                    </div>
                    <div>
                      <label for="wl-category" class="block text-xs font-medium text-zinc-800 mb-1.5">Category</label>
                      <input type="text" id="wl-category" placeholder="e.g. Government, Shopping" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                </div>

                <!-- CREDENTIALS -->
                <div>
                  <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Credentials</div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label for="wl-username" class="block text-xs font-medium text-zinc-800 mb-1.5">Username or ID</label>
                      <input type="text" id="wl-username" placeholder="Username or ID" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                    <div>
                      <label for="wl-email" class="block text-xs font-medium text-zinc-800 mb-1.5">Email address</label>
                      <input type="email" id="wl-email" placeholder="you@example.com" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                    <div>
                      <label for="wl-phone" class="block text-xs font-medium text-zinc-800 mb-1.5">Phone / mobile</label>
                      <input type="text" id="wl-phone" placeholder="10-digit number" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                </div>

                <!-- PASSWORD -->
                <div id="wl-password-container">
                  <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Password</div>
                  <label for="wl-password" class="block text-xs font-medium text-zinc-800 mb-1.5">Fixed account password</label>
                  <div class="relative">
                    <input type="password" id="wl-password" placeholder="Enter fixed account password" class="w-full px-3.5 pr-16 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    <button
                      type="button"
                      onclick="toggleModalPasswordVisibility()"
                      id="wl-password-toggle-btn"
                      class="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
                    >
                      Show
                    </button>
                  </div>
                  <div class="mt-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#92400E] leading-relaxed">
                    <svg class="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2.25 4.5 5.4v5.35c0 4.95 3.2 9.48 7.5 11 4.3-1.52 7.5-6.05 7.5-11V5.4L12 2.25Zm-.75 5.5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5v-1.5Z"/>
                    </svg>
                    <span>Never enter OTPs or temporary codes. 4–8 digit one-time codes are automatically rejected and never stored.</span>
                  </div>
                </div>

                <!-- OTP NOTICE (shown when OTP login type is chosen) -->
                <div id="wl-otp-notice" class="hidden rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#92400E] leading-relaxed">
                  <svg class="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2.25 4.5 5.4v5.35c0 4.95 3.2 9.48 7.5 11 4.3-1.52 7.5-6.05 7.5-11V5.4L12 2.25Zm-.75 5.5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5v-1.5Z"/>
                  </svg>
                  <span><strong>OTP-based login selected.</strong> Only your fixed identifier (phone, email, or username) is saved. When signed out, Windface will pre-fill your identifier and ask you for the live OTP.</span>
                </div>

                <!-- OPTIONAL -->
                <div>
                  <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Optional</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label for="wl-login-url" class="block text-xs font-medium text-zinc-800 mb-1.5">Login page URL</label>
                      <input type="text" id="wl-login-url" placeholder="https://" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                    <div>
                      <label for="wl-notes" class="block text-xs font-medium text-zinc-800 mb-1.5">Notes or portal hint</label>
                      <input type="text" id="wl-notes" placeholder="e.g. Select the Citizen Login tab" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                </div>

                <!-- AUTO SIGN-IN CARD -->
                <label class="flex items-start gap-3 rounded-2xl border border-zinc-200/80 px-4 py-3.5 hover:bg-zinc-50/70 transition-colors cursor-pointer select-none">
                  <input type="checkbox" id="wl-auto-relogin" checked class="w-4 h-4 mt-0.5 rounded accent-zinc-950 cursor-pointer shrink-0" />
                  <div class="min-w-0">
                    <div class="text-[13px] font-semibold text-zinc-950 leading-snug">Sign back in automatically</div>
                    <div class="text-xs text-zinc-500 mt-0.5 leading-snug">Use these credentials when the website session expires.</div>
                  </div>
                </label>
              </div>

              <!-- Modal Footer -->
              <div class="px-6 py-4 border-t border-zinc-100 bg-white flex items-center justify-between gap-3 shrink-0">
                <span class="text-xs text-zinc-400"><span class="text-rose-500">*</span> Required</span>
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    onclick="closeWebsiteLoginModal()"
                    class="px-4 h-9 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/90 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="wl-save-btn"
                    class="inline-flex items-center gap-2 px-5 h-9 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.98] text-xs font-semibold text-white transition-all cursor-pointer disabled:opacity-60"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 13v8"/>
                      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
                      <path d="m8 17 4-4 4 4"/>
                    </svg>
                    <span id="wl-save-btn-text">Save login</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      <!-- VIEW 3: INTEGRATIONS -->
      <section id="view-integrations" class="hidden flex-1 p-5 sm:p-6 lg:p-8 overflow-y-auto space-y-5 sm:space-y-6 bg-white">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-200/80">
          <div class="flex items-start gap-3">
            <button type="button" onclick="toggleDesktopSidebar()" title="Expand sidebar" aria-label="Expand sidebar" class="desktop-sidebar-expand-btn hidden w-8 h-8 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 shadow-2xs items-center justify-center text-zinc-600 hover:text-zinc-950 shrink-0 mt-0.5 transition-colors cursor-pointer">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="2"/>
                <path d="M9 3v18"/>
              </svg>
            </button>
            <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-0.5">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight" style="text-wrap: balance;">Integrations</h1>
              <p class="text-xs sm:text-sm text-zinc-500 mt-1">
                Connect external apps and services via official auth links so Windface can execute actions on your behalf.
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <button id="btn-sync-integrations" onclick="loadIntegrations(true, false)" class="glass-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-800 rounded-xl whitespace-nowrap shrink-0">
              <svg id="icon-sync-integrations" class="w-3.5 h-3.5 text-zinc-600" viewBox="0 0 24 24" fill="none">
                <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span id="text-sync-integrations">Sync Connections</span>
            </button>
          </div>
        </div>

        <!-- Summary KPI Bar -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-200/80 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Connected Apps</span>
              <div class="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-600 border border-zinc-200/70 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
            </div>
            <div class="mt-2.5">
              <div id="composio-kpi-connected" class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">0 / 100</div>
              <div class="text-[11px] text-zinc-400 mt-1 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-[#146C50]"></span>
                <span>Active OAuth &amp; API credentials</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-200/80 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">App Toolkits</span>
              <div class="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-600 border border-zinc-200/70 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </div>
            </div>
            <div class="mt-2.5">
              <div id="composio-kpi-catalog" class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">100 Apps · 8 Categories</div>
              <div class="text-[11px] text-zinc-400 mt-1">Workspace, Developer, CRM, Social &amp; India Stack</div>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-200/80 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Agent Action Schemas</span>
              <div class="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-600 border border-zinc-200/70 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div class="mt-2.5">
              <div id="composio-kpi-actions" class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">110+ Live Actions</div>
              <div class="text-[11px] text-zinc-400 mt-1">Autonomous multi-step tool execution</div>
            </div>
          </div>
        </div>

        <!-- Search & Category Filter Tabs -->
        <div class="space-y-3">
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div class="relative flex-1 min-w-0">
              <input
                type="text"
                id="integrations-search-input"
                oninput="renderIntegrations()"
                placeholder="Search apps by name, category, scope, or capability (e.g. Gmail, GitHub, Slack, Notion, Zoho, Razorpay, Cashfree, Splitwise)..."
                class="w-full px-4 py-2.5 text-sm bg-zinc-50/90 text-zinc-900 placeholder-zinc-400 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#1E75A6]/60 focus:ring-2 focus:ring-[#89CFF0]/30"
              />
            </div>
          </div>

          <div id="integrations-category-tabs" class="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button onclick="setIntegrationCategory('all')" id="int-cat-all" class="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[#1E75A6] text-white shadow-2xs whitespace-nowrap shrink-0 cursor-pointer">All (100)</button>
            <button onclick="setIntegrationCategory('connected')" id="int-cat-connected" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Connected</button>
            <button onclick="setIntegrationCategory('Google Workspace')" id="int-cat-Google Workspace" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Google Workspace</button>
            <button onclick="setIntegrationCategory('Developer')" id="int-cat-Developer" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Developer</button>
            <button onclick="setIntegrationCategory('Communication')" id="int-cat-Communication" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Communication</button>
            <button onclick="setIntegrationCategory('Productivity')" id="int-cat-Productivity" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Productivity</button>
            <button onclick="setIntegrationCategory('Project Mgmt')" id="int-cat-Project Mgmt" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Project Mgmt</button>
            <button onclick="setIntegrationCategory('CRM & Sales')" id="int-cat-CRM & Sales" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">CRM &amp; Sales</button>
            <button onclick="setIntegrationCategory('Media & Social')" id="int-cat-Media & Social" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Media &amp; Social</button>
            <button onclick="setIntegrationCategory('Finance & Commerce')" id="int-cat-Finance & Commerce" class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Finance &amp; Commerce</button>
          </div>
        </div>

        <div id="integrations-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div class="p-8 text-center text-sm text-zinc-500">Loading integrations...</div>
        </div>
      </section>

      <!-- TAB 5: NUDGES (ROUTINES, SCHEDULED TASKS & PROACTIVE CHECK-INS) -->
      <section id="view-nudges" class="hidden flex-1 overflow-y-auto bg-white px-5 sm:px-8 lg:px-10 py-6 sm:py-8">
        <div class="max-w-[1040px] mx-auto space-y-5">
          <!-- Header Row -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-start gap-3">
              <button type="button" onclick="toggleDesktopSidebar()" title="Expand sidebar" aria-label="Expand sidebar" class="desktop-sidebar-expand-btn hidden w-8 h-8 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 shadow-2xs items-center justify-center text-zinc-600 hover:text-zinc-950 shrink-0 mt-1 transition-colors cursor-pointer">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="18" x="3" y="3" rx="2"/>
                  <path d="M9 3v18"/>
                </svg>
              </button>
              <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-1 cursor-pointer">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <div>
                <h1 class="text-2xl font-bold tracking-tight text-zinc-950" style="text-wrap: balance;">Nudges</h1>
                <p class="text-[13px] text-zinc-400 mt-0.5">
                  Routines Windface runs for you, on time.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onclick="openNudgeModal(null, 'one_time')"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-white hover:bg-zinc-50 active:bg-zinc-100 text-zinc-800 border border-zinc-200/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-zinc-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>Schedule once</span>
              </button>
              <button
                type="button"
                onclick="openNudgeModal()"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1E75A6] hover:bg-[#18608A] active:bg-[#134E70] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                <span>New nudge</span>
              </button>
            </div>
          </div>

          <!-- Quick Natural Routine Bar + Try Presets -->
          <div class="space-y-3">
            <form
              onsubmit="handleQuickRoutineInputSubmit(event)"
              class="w-full rounded-full bg-white border border-zinc-200/90 shadow-[0_2px_10px_rgba(24,24,27,0.03)] focus-within:border-zinc-300 focus-within:shadow-[0_4px_16px_rgba(24,24,27,0.06)] pl-4 pr-2 py-1.5 flex items-center gap-3 transition-all"
            >
              <svg class="w-4 h-4 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="9"/>
                <polyline points="12 7 12 12 15.5 14"/>
              </svg>
              <input
                type="text"
                id="nudges-quick-routine-input"
                placeholder='Describe a routine — &ldquo;Every Friday 10 AM, check IRCTC Tatkal for Patna&rdquo;'
                class="flex-1 min-w-0 bg-transparent text-[13.5px] text-zinc-900 placeholder-zinc-400 focus:outline-none py-1"
                autocomplete="off"
              />
              <button
                type="submit"
                id="nudges-quick-routine-submit"
                title="Create nudge from description"
                aria-label="Create routine"
                class="w-8 h-8 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white flex items-center justify-center shrink-0 transition-all cursor-pointer"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 19V5M5 12l7-7 7 7"/>
                </svg>
              </button>
            </form>

            <!-- Quick Preset Try Chips -->
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="text-zinc-400 font-medium mr-0.5">Try</span>
              <button
                type="button"
                onclick="quickCreatePresetNudge('Morning Blinkit check', 'Open Blinkit and check the current price and availability of Amul Taaza 500ml milk and daily essentials, and confirm delivery slot.', '08:30', 'Daily Routine', 'daily')"
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100/90 hover:bg-zinc-200/80 text-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span class="font-mono font-medium text-zinc-900">/morning</span>
                <span class="text-zinc-500 tabular-nums">08:30</span>
              </button>
              <button
                type="button"
                onclick="quickCreatePresetNudge('Weekly IRCTC Tatkal', 'Every Friday morning, check official IRCTC train availability and active PNR status updates from my recent travel queries.', '10:00', 'Travel & IRCTC', 'weekly', [5])"
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100/90 hover:bg-zinc-200/80 text-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span class="font-mono font-medium text-zinc-900">/weekly-irctc</span>
                <span class="text-zinc-500 tabular-nums">Fri 10:00</span>
              </button>
              <button
                type="button"
                onclick="quickCreatePresetNudge('Monthly bill check', 'Check my upcoming electricity, mobile postpaid, and broadband bills from saved portals and summarize amounts due.', '09:00', 'Finance & Bills', 'daily')"
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100/90 hover:bg-zinc-200/80 text-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span class="font-mono font-medium text-zinc-900">/bill</span>
                <span class="text-zinc-500">Monthly</span>
              </button>
            </div>
          </div>

          <!-- 2-Column Main Content + Right Schedule Rail -->
          <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start pt-1">
            <!-- Left Main Column: Filter Tabs + Unified List Card -->
            <div class="min-w-0 space-y-4">
              <!-- Toolbar Row -->
              <div class="flex flex-wrap items-center justify-between gap-3">
                <!-- Primary View Tabs (Routines / Scheduled / Completed) -->
                <div class="inline-flex items-center p-1 rounded-full bg-zinc-100/90">
                  <button
                    type="button"
                    onclick="setNudgesViewMode('routines')"
                    id="nudges-tab-routines"
                    class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Routines</span>
                    <span id="nudges-tab-count-routines" class="text-zinc-400 font-normal tabular-nums">0</span>
                  </button>
                  <button
                    type="button"
                    onclick="setNudgesViewMode('scheduled')"
                    id="nudges-tab-scheduled"
                    class="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Scheduled</span>
                    <span id="nudges-tab-count-scheduled" class="text-zinc-400 font-normal tabular-nums">0</span>
                  </button>
                  <button
                    type="button"
                    onclick="setNudgesViewMode('completed')"
                    id="nudges-tab-completed"
                    class="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Completed</span>
                    <span id="nudges-tab-count-completed" class="text-zinc-400 font-normal tabular-nums">0</span>
                  </button>
                </div>

                <!-- Secondary Cadence Sub-filters -->
                <div id="nudges-frequency-filters" class="flex items-center gap-1 text-xs">
                  <button type="button" onclick="setNudgesFilter('all')" id="nudge-filter-all" class="px-3 py-1 rounded-full text-xs font-semibold bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs transition-all cursor-pointer">All</button>
                  <button type="button" onclick="setNudgesFilter('daily')" id="nudge-filter-daily" class="px-2.5 py-1 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer">Daily</button>
                  <button type="button" onclick="setNudgesFilter('weekly')" id="nudge-filter-weekly" class="px-2.5 py-1 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer">Weekly</button>
                  <button type="button" onclick="setNudgesFilter('paused')" id="nudge-filter-paused" class="px-2.5 py-1 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer">Paused</button>
                </div>
              </div>

              <!-- Unified Nudges List Card -->
              <div id="nudges-list-container" class="bg-white rounded-2xl border border-zinc-200/85 divide-y divide-zinc-100">
              </div>
            </div>

            <!-- Right Rail: Up Next Today + Proactive Check-Ins -->
            <div class="space-y-4">
              <!-- Card 1: Up next today -->
              <div class="rounded-2xl bg-[#F4F4F5]/75 border border-zinc-200/60 p-4 space-y-3.5">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-xs font-bold text-zinc-900">Up next today</h2>
                  <span id="nudges-today-date-label" class="text-[11px] font-medium text-zinc-400 tabular-nums">Today</span>
                </div>
                <div id="nudges-up-next-timeline" class="relative pl-5 space-y-3.5">
                </div>
              </div>

              <!-- Card 2: Proactive check-ins -->
              <div class="rounded-2xl bg-white border border-zinc-200/85 p-4 space-y-3.5">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-[13px] font-bold text-zinc-900">Proactive check-ins</h2>
                  <button
                    type="button"
                    onclick="toggleProactiveEngine()"
                    id="proactive-toggle-switch"
                    role="switch"
                    aria-checked="true"
                    title="Toggle Proactive Check-Ins"
                    class="w-9 h-5 rounded-full bg-zinc-950 p-0.5 flex items-center justify-end transition-colors cursor-pointer shrink-0"
                  >
                    <span class="w-4 h-4 rounded-full bg-white shadow-xs transition-transform"></span>
                  </button>
                </div>
                <p class="text-xs text-zinc-400 leading-relaxed">
                  When you're idle, I look through your memory, connected apps and chats and ping you if something needs you.
                </p>

                <!-- 3 Daily Check-In Slots -->
                <div class="space-y-2" id="proactive-slots-grid">
                </div>

                <!-- Check now Button -->
                <button
                  type="button"
                  onclick="triggerProactiveCheckNow('manual')"
                  id="nudges-trigger-proactive-btn"
                  class="w-full py-2 px-3 rounded-xl bg-white hover:bg-zinc-50 active:bg-zinc-100 border border-zinc-200/90 text-xs font-semibold text-zinc-900 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <svg class="w-3.5 h-3.5 text-[#E60076]" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  <span>Check now</span>
                </button>

                <!-- Optional Recent Proactive Logs -->
                <div id="proactive-logs-list" class="space-y-2 empty:hidden pt-1 border-t border-zinc-100">
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>

  <!-- MODAL: CREATE / EDIT NUDGE -->
  <div id="nudge-modal" onclick="if(event.target===this) closeNudgeModal()" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 backdrop-blur-sm">
    <div class="bg-white rounded-[24px] border border-zinc-200/80 shadow-[0_24px_64px_rgba(0,0,0,0.14)] max-w-[560px] w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
      <!-- Modal Header -->
      <div class="px-6 py-5 border-b border-zinc-100 flex items-start justify-between gap-4 bg-white shrink-0">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-10 h-10 rounded-[14px] bg-zinc-950 text-white flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"/>
              <polyline points="12 7 12 12 15.5 14"/>
            </svg>
          </div>
          <div class="min-w-0">
            <h2 id="nudge-modal-title" class="text-[16px] font-semibold text-zinc-950 tracking-tight leading-snug truncate">New nudge</h2>
            <p id="nudge-modal-subtitle" class="text-xs text-zinc-500 mt-0.5 leading-snug">Automate a recurring routine or schedule a one-time task.</p>
          </div>
        </div>
        <button
          type="button"
          onclick="closeNudgeModal()"
          aria-label="Close modal"
          class="w-8 h-8 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition-colors shrink-0 cursor-pointer"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
            <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>

      <!-- Modal Form -->
      <form onsubmit="handleSaveNudgeModal(event)" class="flex flex-col min-h-0 flex-1">
        <input type="hidden" id="nudge-form-id" />
        <input type="hidden" id="nudge-form-type" value="recurring" />

        <div class="p-6 space-y-5 overflow-y-auto flex-1">
          <!-- SCHEDULE TYPE -->
          <div>
            <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Schedule type</div>
            <div class="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#F4F4F5]">
              <button
                type="button"
                id="nudge-mode-tab-recurring"
                onclick="setNudgeModalType('recurring')"
                class="px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-zinc-950 shadow-xs transition-all cursor-pointer"
              >
                Daily / Weekly routine
              </button>
              <button
                type="button"
                id="nudge-mode-tab-onetime"
                onclick="setNudgeModalType('one_time')"
                class="px-3.5 py-2 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer"
              >
                One-time schedule
              </button>
            </div>
          </div>

          <!-- TASK DETAILS -->
          <div>
            <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Task details</div>
            <div class="flex items-end gap-3.5">
              <div id="nudge-form-icon-preview" title="Auto-matched icon from Integrations, Connections & activities" class="w-14 h-14 rounded-2xl bg-[#FDF2F8] text-[#E60076] flex items-center justify-center shrink-0 transition-all">
                <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
              </div>
              <div class="flex-1 min-w-0">
                <label for="nudge-form-title" class="block text-xs font-medium text-zinc-800 mb-1.5">Task title <span class="text-rose-500">*</span></label>
                <input type="text" id="nudge-form-title" required oninput="updateNudgeModalIconPreview()" placeholder="e.g. Blinkit Price Check, Slack Digest, Morning Jogging" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
              </div>
            </div>

            <div class="mt-3.5">
              <label id="nudge-form-instruction-label" for="nudge-form-instruction" class="block text-xs font-medium text-zinc-800 mb-1.5">Instructions for Windface <span class="text-rose-500">*</span></label>
              <textarea id="nudge-form-instruction" rows="3" required oninput="updateNudgeModalIconPreview()" placeholder="Describe the task you want Windface to perform..." class="w-full px-3.5 py-2.5 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors resize-none leading-relaxed"></textarea>
            </div>
          </div>

          <!-- RECURRING CADENCE FIELDS -->
          <div id="nudge-recurring-fields" class="space-y-4">
            <div>
              <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase mb-2.5">Cadence &amp; category</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label for="nudge-form-frequency" class="block text-xs font-medium text-zinc-800 mb-1.5">Frequency</label>
                  <div class="relative">
                    <select id="nudge-form-frequency" onchange="handleNudgeFrequencyChange()" class="w-full appearance-none px-3.5 pr-9 h-10 text-[13.5px] bg-white text-zinc-900 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors cursor-pointer">
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="weekdays">Weekdays (Mon–Fri)</option>
                      <option value="3x_daily">3× A Day</option>
                    </select>
                    <svg class="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m6 9 6 6 6-6"/>
                    </svg>
                  </div>
                </div>
                <div>
                  <label for="nudge-form-category" class="block text-xs font-medium text-zinc-800 mb-1.5">Category</label>
                  <input type="text" id="nudge-form-category" value="Daily Routine" placeholder="e.g. Shopping, Travel, Fitness" class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                </div>
              </div>
            </div>

            <!-- Interactive Time Chooser Card -->
            <div class="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label class="block text-[13px] font-semibold text-zinc-950 leading-snug">Time of day (IST)</label>
                  <p class="text-xs text-zinc-500 mt-0.5 leading-snug">Set an exact time on the clock dial or pick a quick slot.</p>
                </div>
                <div class="relative flex items-center gap-1.5">
                  <input type="hidden" id="nudge-form-recurring-clock" value="09:00" />
                  <button
                    type="button"
                    onclick="toggleNudgeRecurringClockPanel()"
                    class="inline-flex items-center gap-2 px-3.5 h-9 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200/90 transition-colors cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5 text-zinc-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    <span id="nudge-form-recurring-clock-label" class="font-mono font-semibold">09:00 AM</span>
                    <svg class="w-3.5 h-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
                  </button>
                </div>
              </div>

              <!-- Interactive Analog Dial Clock Panel for Recurring Nudge -->
              <div id="nudge-recurring-clock-panel" class="hidden p-4 rounded-2xl bg-white border border-zinc-200/90 shadow-sm space-y-3 select-none">
                <div id="nudge-rec-analog-clock-mount"></div>
              </div>

              <div class="space-y-2">
                <input type="text" id="nudge-form-times" value="09:00" oninput="handleRecurringTimesManualInput(this.value)" placeholder="09:00 or 09:00, 14:00, 20:00" class="w-full px-3.5 h-9 text-xs font-mono bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors" />
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" onclick="applyModalRecurringClockTime('08:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">08:00</button>
                  <button type="button" onclick="applyModalRecurringClockTime('08:30')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">08:30</button>
                  <button type="button" onclick="applyModalRecurringClockTime('09:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">09:00</button>
                  <button type="button" onclick="applyModalRecurringClockTime('14:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">14:00</button>
                  <button type="button" onclick="applyModalRecurringClockTime('20:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">20:00</button>
                  <button type="button" onclick="applyModalRecurringClockTime('21:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">21:00</button>
                </div>
              </div>
            </div>

            <div id="nudge-weekly-days-wrap" class="hidden rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4 space-y-2.5">
              <label class="block text-xs font-medium text-zinc-800">Days of the week</label>
              <div class="flex flex-wrap items-center gap-1.5" id="nudge-weekly-days-buttons">
                <button type="button" data-day="0" onclick="toggleNudgeWeeklyDay(0)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Sun</button>
                <button type="button" data-day="1" onclick="toggleNudgeWeeklyDay(1)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-semibold border border-zinc-950 bg-zinc-950 text-white cursor-pointer">Mon</button>
                <button type="button" data-day="2" onclick="toggleNudgeWeeklyDay(2)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Tue</button>
                <button type="button" data-day="3" onclick="toggleNudgeWeeklyDay(3)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Wed</button>
                <button type="button" data-day="4" onclick="toggleNudgeWeeklyDay(4)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Thu</button>
                <button type="button" data-day="5" onclick="toggleNudgeWeeklyDay(5)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Fri</button>
                <button type="button" data-day="6" onclick="toggleNudgeWeeklyDay(6)" class="nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 bg-white text-zinc-700 cursor-pointer">Sat</button>
              </div>
            </div>
          </div>

          <!-- ONE-TIME FIXED NUDGE SCHEDULE FIELDS -->
          <div id="nudge-onetime-fields" class="hidden space-y-3">
            <div class="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase">Date &amp; time</div>
            <div class="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4 space-y-3.5">
              <div>
                <div class="text-[13px] font-semibold text-zinc-950 leading-snug">Choose schedule date &amp; time</div>
                <p class="text-xs text-zinc-500 mt-0.5 leading-snug">Pick a date on the calendar and set an exact time on the clock dial.</p>
              </div>

              <input type="hidden" id="nudge-form-date-picker" />
              <input type="hidden" id="nudge-form-time-picker" value="21:00" />

              <!-- Interactive Choose Date & Choose Time Buttons -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="relative">
                  <button
                    type="button"
                    onclick="toggleNudgeOneTimeDatePanel()"
                    class="w-full h-10 flex items-center justify-between gap-2 px-3.5 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-50 text-zinc-800 hover:text-zinc-950 border border-zinc-200/90 transition-colors cursor-pointer"
                  >
                    <span class="inline-flex items-center gap-2 min-w-0">
                      <svg class="w-4 h-4 text-zinc-900 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                      </svg>
                      <span id="nudge-form-date-btn-label" class="font-semibold truncate">Choose Date</span>
                    </span>
                    <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                  </button>
                </div>

                <div class="relative">
                  <button
                    type="button"
                    onclick="toggleNudgeOneTimeTimePanel()"
                    class="w-full h-10 flex items-center justify-between gap-2 px-3.5 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-50 text-zinc-800 hover:text-zinc-950 border border-zinc-200/90 transition-colors cursor-pointer"
                  >
                    <span class="inline-flex items-center gap-2 min-w-0">
                      <svg class="w-4 h-4 text-zinc-900 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                      </svg>
                      <span id="nudge-form-time-btn-label" class="font-mono font-semibold truncate">09:00 PM</span>
                    </span>
                    <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                  </button>
                </div>
              </div>

              <!-- Inline Interactive Calendar Panel for One-Time Date -->
              <div id="nudge-onetime-date-panel" class="hidden p-3.5 rounded-2xl bg-white border border-zinc-200/90 shadow-sm space-y-2.5 select-none">
                <div class="flex items-center justify-between">
                  <button type="button" onclick="shiftNudgeCalendarMonth(-1)" class="w-7 h-7 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs cursor-pointer">‹</button>
                  <span id="nudge-calendar-month-label" class="text-xs font-semibold text-zinc-950">November 2026</span>
                  <button type="button" onclick="shiftNudgeCalendarMonth(1)" class="w-7 h-7 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs cursor-pointer">›</button>
                </div>
                <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-400">
                  <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
                </div>
                <div id="nudge-calendar-days-grid" class="grid grid-cols-7 gap-1 text-center"></div>
                <div class="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="selectRelativeNudgeDate(0)" class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">Today</button>
                    <button type="button" onclick="selectRelativeNudgeDate(1)" class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">Tomorrow</button>
                    <button type="button" onclick="selectRelativeNudgeDate(7)" class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">+7 Days</button>
                  </div>
                  <button type="button" onclick="toggleNudgeOneTimeDatePanel(false)" class="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-950 text-white hover:bg-zinc-800 cursor-pointer">Done</button>
                </div>
              </div>

              <!-- Inline Interactive Analog Clock Panel for One-Time Time -->
              <div id="nudge-onetime-time-panel" class="hidden p-4 rounded-2xl bg-white border border-zinc-200/90 shadow-sm space-y-3 select-none">
                <div id="nudge-one-analog-clock-mount"></div>
              </div>

              <!-- Quick Preset Date/Time Buttons -->
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-medium text-zinc-400 mr-0.5">Quick pick:</span>
                <button type="button" onclick="applyModalQuickSchedulePreset('2 November at 9pm', '2026-11-02', '21:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">2 Nov · 9:00 PM</button>
                <button type="button" onclick="applyModalQuickSchedulePreset('15 November at 10am', '2026-11-15', '10:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">15 Nov · 10:00 AM</button>
                <button type="button" onclick="applyModalQuickSchedulePreset('5 December at 8pm', '2026-12-05', '20:00')" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 transition-colors cursor-pointer">5 Dec · 8:00 PM</button>
              </div>

              <div>
                <label for="nudge-form-natural-schedule" class="block text-xs font-medium text-zinc-800 mb-1.5">Scheduled summary (or type naturally)</label>
                <input
                  type="text"
                  id="nudge-form-natural-schedule"
                  placeholder="e.g. 2 November at 9pm"
                  class="w-full px-3.5 h-10 text-[13.5px] bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-200/90 rounded-xl focus:outline-none focus:border-zinc-900 transition-colors"
                />
                <input type="hidden" id="nudge-form-scheduled-at" />
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="px-6 py-4 border-t border-zinc-100 bg-white flex items-center justify-between gap-3 shrink-0">
          <span class="text-xs text-zinc-400"><span class="text-rose-500">*</span> Required</span>
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              onclick="closeNudgeModal()"
              class="px-4 h-9 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/90 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="nudge-form-save-btn"
              class="inline-flex items-center gap-2 px-5 h-9 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.98] text-xs font-semibold text-white transition-all cursor-pointer disabled:opacity-60"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              <span id="nudge-form-save-btn-text">Save nudge</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>

  <!-- Mobile & Tablet Sidebar Backdrop Overlay -->
  <div id="mobile-sidebar-backdrop" onclick="closeMobileSidebar()" class="hidden fixed inset-0 z-40 bg-zinc-900/25 backdrop-blur-xs lg:hidden"></div>

  <!-- MODAL: COMPOSIO OFFICIAL AUTH CONNECTION -->
  <div id="oauth-modal" onclick="if(event.target===this) closeOAuthModal()" class="hidden fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
    <div id="oauth-modal-body" class="bg-white rounded-[28px] border border-zinc-200/70 shadow-[0_24px_80px_rgba(15,23,42,0.16)] max-w-[460px] w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 duration-150">
    </div>
  </div>

  <!-- MODAL: WINDFACE MASCOT CUSTOMIZATION -->
  <div
    id="dashboard-mascot-modal"
    onclick="if(event.target===this) closeDashboardMascotModal()"
    class="hidden fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
  >
      <div class="w-full max-w-[600px] max-h-[92dvh] overflow-y-auto rounded-[32px] border border-zinc-200/90 bg-white p-5 sm:p-7 shadow-[0_28px_90px_rgba(24,24,27,0.22)]">
      <div class="flex items-start justify-between gap-4">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E60076]">Agent avatar</p>
          <h2 class="mt-1 text-2xl sm:text-[28px] font-bold tracking-[-0.04em] text-zinc-950">Choose your Windface</h2>
          <p class="mt-1.5 max-w-[420px] text-sm leading-5 text-zinc-500">Pick a colour to change your avatar, then give it a name for this chat.</p>
        </div>
        <button type="button" onclick="closeDashboardMascotModal()" aria-label="Close avatar picker" class="w-9 h-9 rounded-2xl bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 flex items-center justify-center cursor-pointer shrink-0 transition-colors">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <div id="dashboard-mascot-choices" class="mt-6"></div>
      <form onsubmit="saveDashboardMascot(event)" class="mt-5 rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-3 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-end shadow-[0_8px_24px_rgba(24,24,27,0.04)]">
        <label class="flex-1">
          <span class="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">Avatar name</span>
          <input id="dashboard-mascot-name-input" type="text" maxlength="32" required autocomplete="off" placeholder="e.g. Rose" class="w-full h-12 rounded-xl border border-zinc-200 bg-white px-4 text-[15px] font-medium text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-[#E60076] focus:ring-4 focus:ring-pink-100/80" />
        </label>
        <button id="dashboard-mascot-save-btn" type="submit" class="h-12 rounded-xl bg-[#E60076] px-6 text-[15px] font-bold text-white shadow-[0_8px_18px_rgba(230,0,118,0.22)] transition hover:bg-[#CC0069] hover:shadow-[0_10px_22px_rgba(230,0,118,0.28)] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">Save Avatar</button>
      </form>
    </div>
  </div>

  <!-- SLIDE-OVER DRAWER: COMPOSIO ACTIONS INSPECTOR & TEST RUNNER -->
  <div id="composio-actions-drawer" class="hidden fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-sm flex justify-end">
    <div class="bg-white border-l border-zinc-200 shadow-2xl w-full max-w-xl h-full flex flex-col justify-between overflow-hidden">
      <div class="p-4 sm:p-6 border-b border-zinc-200/80 flex items-center justify-between gap-3 bg-white shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div id="drawer-app-icon-wrap" class="w-10 h-10 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-center p-2 shrink-0"></div>
          <div class="min-w-0">
            <div id="drawer-app-meta" class="text-xs text-zinc-500 truncate">Composio Toolkit · OAuth 2.0</div>
            <h2 id="drawer-app-title" class="text-lg font-bold text-zinc-900 mt-0.5 truncate">Inspect &amp; Test Actions</h2>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button id="drawer-connect-btn" onclick="" class="hidden px-3.5 py-1.5 text-xs font-semibold glass-btn-primary text-white rounded-xl whitespace-nowrap">
            Connect App
          </button>
          <button onclick="closeComposioActionsDrawer()" class="glass-btn px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-700 hover:text-zinc-900">
            Close
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        <!-- Available Actions List -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold text-zinc-900">Available Agent Actions</h3>
            <span id="drawer-actions-count" class="text-xs text-zinc-500 tabular-nums">0 actions</span>
          </div>
          <div id="drawer-actions-list" class="space-y-2.5">
            <div class="p-4 text-center text-xs text-zinc-500">Loading actions...</div>
          </div>
        </div>

        <!-- Interactive Test-Run Form -->
        <div class="pt-4 border-t border-zinc-200/80 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold text-zinc-900">Live Action Test Runner</h3>
            <span class="text-[11px] text-zinc-500">Executes via Composio Router</span>
          </div>
          <form onsubmit="handleRunComposioTestAction(event)" class="space-y-3">
            <input type="hidden" id="composio-test-app-id" />
            <div>
              <label class="block text-xs font-semibold text-zinc-700 mb-1">Selected Action Slug</label>
              <input
                type="text"
                id="composio-test-slug"
                required
                readonly
                class="w-full px-3 py-2 text-xs font-mono bg-zinc-100 text-zinc-900 border border-zinc-200 rounded-xl tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-zinc-700 mb-1">Action Input Parameters (JSON)</label>
              <textarea
                id="composio-test-args"
                rows="5"
                class="w-full px-3 py-2 text-xs font-mono bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-[#E60076]"
              >{}</textarea>
            </div>
            <div class="flex items-center justify-end gap-2">
              <button
                type="submit"
                id="composio-test-run-btn"
                class="glass-btn-primary px-4 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap"
              >
                Run Test Action
              </button>
            </div>
          </form>

          <div id="composio-test-output-wrap" class="hidden space-y-1.5 pt-2">
            <div class="text-xs font-semibold text-zinc-700">Execution Result</div>
            <pre id="composio-test-output" class="p-3.5 rounded-xl bg-zinc-900 text-zinc-100 text-xs font-mono overflow-x-auto max-h-60 leading-relaxed tabular-nums"></pre>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- RIGHT-HAND SLIDE-OVER ACTIVITY INSPECTOR BAR -->
  <div id="steps-inspector-drawer" class="fixed inset-0 z-50 hidden">
    <div
      class="absolute inset-0 bg-zinc-950/25 backdrop-blur-[1px] transition-opacity"
      onclick="closeStepsInspectorDrawer()"
    ></div>
    <aside
      class="relative ml-auto h-full w-full max-w-md sm:max-w-lg bg-white border-l border-zinc-200/90 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200"
    >
      <!-- Slide-Over Header -->
      <div class="px-5 py-4 border-b border-zinc-200/80 flex items-center justify-between gap-3 bg-white shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-700 shrink-0">
            <svg class="w-4 h-4 text-[#E60076]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
          </div>
          <div class="min-w-0">
            <h3 id="steps-inspector-title" class="text-sm font-bold text-zinc-900 truncate">What Windface Did</h3>
            <p id="steps-inspector-subtitle" class="text-xs text-zinc-500 truncate">Summary of each step</p>
          </div>
        </div>
        <button
          type="button"
          onclick="closeStepsInspectorDrawer()"
          class="w-8 h-8 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-600 hover:text-zinc-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Close panel (Esc)"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- Slide-Over Body -->
      <div id="steps-inspector-body" class="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8F8F9]"></div>
    </aside>
  </div>

  <!-- PROFILE & SETTINGS MODAL (Memory & data, Agent preferences, Data & session, Profile) -->
  <div
    id="profile-settings-modal"
    onclick="if(event.target===this) closeProfileSettingsModal()"
    class="hidden fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
  >
    <div class="bg-white border border-zinc-200/90 shadow-[0_24px_70px_rgba(24,24,27,0.16)] rounded-2xl w-full max-w-[880px] h-[min(88dvh,680px)] flex flex-col sm:flex-row overflow-hidden">
      <!-- Left Modal Navigation Rail -->
      <div class="w-full sm:w-[228px] shrink-0 bg-[#FAF9F7] border-b sm:border-b-0 sm:border-r border-zinc-200/80 p-3 sm:p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2 px-1">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-full bg-[#FCE7F3] text-[#E60076] font-semibold text-xs flex items-center justify-center shrink-0">
              AS
            </div>
            <div class="min-w-0">
              <div class="text-[13px] font-semibold text-zinc-950 truncate leading-tight">Ashutosh Singh</div>
              <div class="text-[11px] text-zinc-500 truncate">Workspace settings</div>
            </div>
          </div>
          <button
            type="button"
            onclick="closeProfileSettingsModal()"
            aria-label="Close modal"
            class="sm:hidden w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <nav class="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible pb-0.5 sm:pb-0" aria-label="Profile Settings Navigation">
          <button
            type="button"
            id="profile-nav-memory"
            onclick="switchProfileModalTab('memory')"
            class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold glass-nav-active transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5a3 3 0 1 0-5.997.125a4 4 0 0 0-2.526 5.77a4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
              <path d="M12 5a3 3 0 1 1 5.997.125a4 4 0 0 1 2.526 5.77a4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
              <path d="M12 5v13" />
            </svg>
            <span>Memory &amp; data</span>
          </button>

          <button
            type="button"
            id="profile-nav-preferences"
            onclick="switchProfileModalTab('preferences')"
            class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <line x1="21" x2="14" y1="4" y2="4" />
              <line x1="10" x2="3" y1="4" y2="4" />
              <line x1="21" x2="12" y1="12" y2="12" />
              <line x1="8" x2="3" y1="12" y2="12" />
              <line x1="21" x2="16" y1="20" y2="20" />
              <line x1="12" x2="3" y1="20" y2="20" />
              <circle cx="12" cy="4" r="2" />
              <circle cx="10" cy="12" r="2" />
              <circle cx="14" cy="20" r="2" />
            </svg>
            <span>Agent preferences</span>
          </button>

          <button
            type="button"
            id="profile-nav-data"
            onclick="switchProfileModalTab('data')"
            class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <ellipse cx="12" cy="5" rx="9" ry="3"/>
              <path d="M3 5v14a9 3 0 0 0 18 0V5"/>
              <path d="M3 12a9 3 0 0 0 18 0"/>
            </svg>
            <span>Data &amp; session</span>
          </button>

          <button
            type="button"
            id="profile-nav-profile"
            onclick="switchProfileModalTab('profile')"
            class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            <span>Profile</span>
          </button>
        </nav>

        <div class="hidden sm:block mt-auto pt-3 border-t border-zinc-200/70 px-1 text-[11px] text-zinc-400 leading-relaxed">
          All memory and workspace data stays private to your workspace.
        </div>
      </div>

      <!-- Right Modal Content Pane -->
      <div class="flex-1 min-w-0 flex flex-col bg-white overflow-hidden">
        <!-- Modal Top Bar -->
        <div class="px-5 sm:px-7 py-4 border-b border-zinc-200/75 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div class="min-w-0">
            <h2 id="profile-modal-pane-title" class="text-base sm:text-lg font-bold text-zinc-950 tracking-tight truncate">Memory &amp; data</h2>
            <p id="profile-modal-pane-subtitle" class="text-xs text-zinc-500 truncate mt-0.5">Edit or clear everything Windface remembers across sessions.</p>
          </div>
          <button
            type="button"
            onclick="closeProfileSettingsModal()"
            title="Close (Esc)"
            aria-label="Close modal"
            class="hidden sm:flex w-8 h-8 rounded-xl bg-white/80 hover:bg-zinc-100 border border-zinc-200/80 text-zinc-500 hover:text-zinc-900 items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <!-- Scrollable Tab Panels -->
        <div class="flex-1 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6">
          <!-- TAB 1: MEMORY & DATA -->
          <div id="profile-tab-memory" class="space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-0.5 min-w-0 flex-1">
                <div class="flex items-center gap-2 text-xs">
                  <span class="font-semibold text-zinc-900">Agent Memory</span>
                  <span class="text-zinc-300" aria-hidden="true">·</span>
                  <span id="memory-sync-status" class="font-medium text-emerald-700">Synced</span>
                </div>
                <p id="memory-updated-meta" class="text-xs text-zinc-500 tabular-nums truncate">
                  Loaded from Database · 0 lines
                </p>
              </div>
              <div class="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onclick="loadMemoryContext(true)"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200/90 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <svg class="w-3.5 h-3.5 text-zinc-500" viewBox="0 0 24 24" fill="none">
                    <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span>Sync</span>
                </button>
                <button
                  type="button"
                  id="memory-delete-btn"
                  onclick="clearAgentMemoryFromUi()"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-red-200/80 bg-red-50/70 text-red-600 hover:bg-red-100 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Delete All</span>
                </button>
                <button
                  type="button"
                  id="memory-save-btn"
                  onclick="saveAgentMemoryFromUi()"
                  class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Save Memory</span>
                </button>
              </div>
            </div>

            <div class="rounded-2xl border border-zinc-200/90 bg-zinc-50/40 focus-within:bg-white focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-900/5 transition-all overflow-hidden">
              <textarea
                id="agent-memory-editor"
                rows="12"
                oninput="handleMemoryEditorInput()"
                placeholder="Agent memory is currently empty.&#10;&#10;Add your personal profile, delivery/residential addresses, phone numbers, or standing preferences for Windface here (e.g.&#10;• Personal profile: Full Name; Residential address: ...&#10;• Delivery address: ...&#10;• Prefer morning delivery slots)..."
                class="w-full p-4 text-[13px] font-mono leading-relaxed bg-transparent text-zinc-900 placeholder-zinc-400 border-0 focus:outline-none resize-y min-h-[260px]"
              ></textarea>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs text-zinc-500">
              <span id="memory-char-counter" class="tabular-nums font-medium text-zinc-600 text-[11px]">0 characters · 0 lines</span>
              <span class="text-[11px] text-zinc-400">Injected into Windface context on every task</span>
            </div>
          </div>

          <!-- TAB 2: AGENT PREFERENCES -->
          <div id="profile-tab-preferences" class="hidden divide-y divide-zinc-100">
            <!-- Stealth Mode -->
            <div class="py-4 first:pt-0 flex items-center justify-between gap-4">
              <div class="min-w-0">
                <div class="text-sm font-semibold text-zinc-950">Stealth Mode</div>
                <p class="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Ultra-cautious execution that strictly avoids risky actions, irreversible purchases, or deletions.
                </p>
              </div>
              <button
                type="button"
                id="modal-pref-stealth-toggle"
                role="switch"
                aria-checked="false"
                onclick="toggleStealthMode(event)"
                class="w-10 h-6 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer"
              >
                <span id="modal-pref-stealth-thumb" class="w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0"></span>
              </button>
            </div>

            <!-- Voice Audio Replies -->
            <div class="py-4 flex items-center justify-between gap-4">
              <div class="min-w-0">
                <div class="text-sm font-semibold text-zinc-950">Voice audio replies</div>
                <p class="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Read Windface replies out loud automatically when voice mode is enabled.
                </p>
              </div>
              <button
                type="button"
                id="modal-pref-voice-toggle"
                role="switch"
                aria-checked="false"
                onclick="toggleVoiceModeAudioResponse(event)"
                class="w-10 h-6 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer"
              >
                <span id="modal-pref-voice-thumb" class="w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0"></span>
              </button>
            </div>

            <!-- Proactive Check-ins -->
            <div class="py-4 flex items-center justify-between gap-4">
              <div class="min-w-0">
                <div class="text-sm font-semibold text-zinc-950">Proactive check-ins</div>
                <p class="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Let Windface review your Memory, Connected Apps, and Nudges at scheduled times when you are idle.
                </p>
              </div>
              <button
                type="button"
                id="modal-pref-proactive-toggle"
                role="switch"
                aria-checked="true"
                onclick="toggleProactiveEngine()"
                class="w-10 h-6 rounded-full bg-zinc-950 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer"
              >
                <span id="modal-pref-proactive-thumb" class="w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-4"></span>
              </button>
            </div>
          </div>

          <!-- TAB 3: DATA & SESSION -->
          <div id="profile-tab-data" class="hidden space-y-6">
            <!-- Workspace Overview Strip -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onclick="closeProfileSettingsModal(); switchTab('control');"
                class="p-3.5 rounded-xl bg-zinc-50/80 hover:bg-zinc-100/80 border border-zinc-200/80 text-left transition-colors cursor-pointer"
              >
                <div id="modal-stat-logins" class="text-lg font-bold text-zinc-950 tabular-nums">0</div>
                <div class="text-xs text-zinc-500 mt-0.5">Saved logins</div>
              </button>
              <button
                type="button"
                onclick="closeProfileSettingsModal(); switchTab('chat');"
                class="p-3.5 rounded-xl bg-zinc-50/80 hover:bg-zinc-100/80 border border-zinc-200/80 text-left transition-colors cursor-pointer"
              >
                <div id="modal-stat-tasks" class="text-lg font-bold text-zinc-950 tabular-nums">0</div>
                <div class="text-xs text-zinc-500 mt-0.5">Chat tasks</div>
              </button>
              <button
                type="button"
                onclick="switchProfileModalTab('memory')"
                class="p-3.5 rounded-xl bg-zinc-50/80 hover:bg-zinc-100/80 border border-zinc-200/80 text-left transition-colors cursor-pointer"
              >
                <div id="modal-stat-memory" class="text-lg font-bold text-zinc-950 tabular-nums">0</div>
                <div class="text-xs text-zinc-500 mt-0.5">Memory lines</div>
              </button>
            </div>

            <div class="divide-y divide-zinc-100 border-t border-zinc-100">
              <div class="py-4 flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-zinc-950">Export Agent Memory</div>
                  <p class="text-xs text-zinc-500 mt-0.5">Download your saved Windface memory directives as a plain text file.</p>
                </div>
                <button
                  type="button"
                  onclick="exportAgentMemoryFile()"
                  class="px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200/90 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Download .txt
                </button>
              </div>

              <div class="py-4 flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-zinc-950">Reset active session</div>
                  <p class="text-xs text-zinc-500 mt-0.5">Clears the current agent runtime state without deleting your saved memory.</p>
                </div>
                <button
                  type="button"
                  onclick="sendResetCommand()"
                  class="px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200/90 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset Session
                </button>
              </div>

              <div class="py-4 flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-zinc-950">Delete all saved memory</div>
                  <p class="text-xs text-zinc-500 mt-0.5">Permanently removes all custom memory directives stored for the agent.</p>
                </div>
                <button
                  type="button"
                  onclick="clearAgentMemoryFromUi()"
                  class="px-3.5 py-2 text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50/70 hover:bg-red-100 border border-red-200/80 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Delete Memory
                </button>
              </div>
            </div>
          </div>

          <!-- TAB 4: PROFILE -->
          <div id="profile-tab-profile" class="hidden space-y-6">
            <div class="flex items-center gap-4 pb-5 border-b border-zinc-100">
              <div class="w-14 h-14 rounded-full bg-[#FCE7F3] text-[#E60076] font-bold text-lg flex items-center justify-center shrink-0">
                AS
              </div>
              <div class="min-w-0">
                <div class="text-base font-bold text-zinc-950">Ashutosh Singh</div>
                <div class="text-xs text-zinc-500 mt-0.5">Personal workspace · Single-user mode</div>
              </div>
            </div>

            <div class="space-y-3">
              <div class="text-xs font-semibold text-zinc-900">Keyboard shortcuts</div>
              <div class="divide-y divide-zinc-100 border border-zinc-200/80 rounded-xl px-4">
                <div class="py-2.5 flex items-center justify-between text-xs">
                  <span class="text-zinc-600">Start a new chat</span>
                  <kbd class="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200/80 font-mono text-[11px] text-zinc-700">⌘K</kbd>
                </div>
                <div class="py-2.5 flex items-center justify-between text-xs">
                  <span class="text-zinc-600">Close active modal or panel</span>
                  <kbd class="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200/80 font-mono text-[11px] text-zinc-700">Esc</kbd>
                </div>
                <div class="py-2.5 flex items-center justify-between text-xs">
                  <span class="text-zinc-600">Send message</span>
                  <kbd class="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200/80 font-mono text-[11px] text-zinc-700">Enter</kbd>
                </div>
                <div class="py-2.5 flex items-center justify-between text-xs">
                  <span class="text-zinc-600">Insert new line in composer</span>
                  <kbd class="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200/80 font-mono text-[11px] text-zinc-700">Shift + Enter</kbd>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- FULLSCREEN IMAGE LIGHTBOX MODAL -->
  <div
    id="image-viewer-modal"
    class="fixed inset-0 z-[70] hidden bg-zinc-950/90 backdrop-blur-md flex flex-col select-none"
    onclick="handleImageViewerBackdropClick(event)"
  >
    <div class="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-zinc-950/60 shrink-0" onclick="event.stopPropagation()">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-2 h-2 rounded-full bg-[#E60076] shrink-0"></span>
        <span id="image-viewer-title" class="text-xs sm:text-sm font-semibold text-white truncate">Image Preview</span>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          onclick="toggleImageViewerZoom(event)"
          id="image-viewer-zoom-btn"
          class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
        >
          Zoom 1.75×
        </button>
        <a
          id="image-viewer-download"
          href="#"
          download="windface-image.png"
          onclick="event.stopPropagation()"
          class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span>Download</span>
        </a>
        <button
          type="button"
          onclick="closeImageLightbox()"
          class="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          title="Close fullscreen (Esc)"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
    <div id="image-viewer-stage" class="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8">
      <img
        id="image-viewer-img"
        src=""
        alt="Fullscreen Preview"
        onclick="toggleImageViewerZoom(event)"
        class="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border border-white/15 bg-zinc-900 transition-transform duration-200 cursor-zoom-in"
      />
    </div>
  </div>

  <script>
    let currentTab = 'chat';
    let activeChatId = 0;
    let chatThreads = [];
    let inlineRenamingChatId = null;
    let activeThreadMenuId = null;
    let websiteLogins = [];
    let oauthIntegrations = [];
    let supabaseContext = { activeChatId: 0, users: [], messages: [] };
    let richEvents = [];
    let isTaskRunning = false;
    let lastRenderedChatSignature = '';
    var agentNudgesList = [];

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const mascotModal = document.getElementById('dashboard-mascot-modal');
        if (mascotModal && !mascotModal.classList.contains('hidden')) {
          closeDashboardMascotModal();
          return;
        }
        const profileModal = document.getElementById('profile-settings-modal');
        if (profileModal && !profileModal.classList.contains('hidden')) {
          closeProfileSettingsModal();
          return;
        }
        const imgModal = document.getElementById('image-viewer-modal');
        if (imgModal && !imgModal.classList.contains('hidden')) {
          closeImageLightbox();
          return;
        }
        const inspectorDrawer = document.getElementById('steps-inspector-drawer');
        if (inspectorDrawer && !inspectorDrawer.classList.contains('hidden')) {
          closeStepsInspectorDrawer();
          return;
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        startNewChatSession();
        return;
      }
      if (activeThreadMenuId !== null) {
        if (e.key === 'Escape') {
          activeThreadMenuId = null;
          renderSidebarChatHistory();
          return;
        }
        if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey) {
          const cid = activeThreadMenuId;
          activeThreadMenuId = null;
          togglePinThread(cid, e);
          return;
        }
        if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey) {
          const cid = activeThreadMenuId;
          activeThreadMenuId = null;
          startInlineRenameThread(cid, e);
          return;
        }
      }
    });

    document.addEventListener('click', (e) => {
      if (activeThreadMenuId !== null && !e.target.closest('[data-thread-menu]')) {
        activeThreadMenuId = null;
        renderSidebarChatHistory();
      }
      if (typeof openNudgeActionMenuId !== 'undefined' && openNudgeActionMenuId !== null && !e.target.closest('[data-nudge-menu]')) {
        openNudgeActionMenuId = null;
        renderNudgesPage();
      }
    });

    function toggleMobileSidebar() {
      const sb = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('mobile-sidebar-backdrop');
      if (!sb) return;
      const isClosed = sb.classList.contains('-translate-x-full');
      if (isClosed) {
        sb.classList.remove('-translate-x-full');
        sb.classList.add('translate-x-0');
        if (backdrop) backdrop.classList.remove('hidden');
      } else {
        closeMobileSidebar();
      }
    }

    function openMobileSidebar() {
      const sb = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('mobile-sidebar-backdrop');
      if (!sb) return;
      sb.classList.remove('-translate-x-full');
      sb.classList.add('translate-x-0');
      if (backdrop) backdrop.classList.remove('hidden');
    }

    function closeMobileSidebar() {
      const sb = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('mobile-sidebar-backdrop');
      if (sb) {
        sb.classList.add('-translate-x-full');
        sb.classList.remove('translate-x-0');
      }
      if (backdrop) backdrop.classList.add('hidden');
    }

    let isDesktopSidebarCollapsed = false;
    function toggleDesktopSidebar() {
      const sb = document.getElementById('app-sidebar');
      const expandBtns = document.querySelectorAll('.desktop-sidebar-expand-btn');
      if (!sb) return;
      isDesktopSidebarCollapsed = !isDesktopSidebarCollapsed;
      if (isDesktopSidebarCollapsed) {
        sb.classList.add('lg:hidden');
        expandBtns.forEach((btn) => {
          btn.classList.add('hidden', 'lg:inline-flex');
        });
      } else {
        sb.classList.remove('lg:hidden');
        expandBtns.forEach((btn) => {
          btn.classList.add('hidden');
          btn.classList.remove('lg:inline-flex');
        });
      }
    }

    function showToast(msg) {
      const banner = document.getElementById('toast-banner');
      const text = document.getElementById('toast-text');
      if (banner && text) {
        text.textContent = msg;
        banner.classList.remove('hidden');
        setTimeout(() => {
          banner.classList.add('hidden');
        }, 4500);
      }
    }

    function hideToast() {
      const banner = document.getElementById('toast-banner');
      if (banner) banner.classList.add('hidden');
    }

    const dashboardMascots = [
      { id: 'rose', name: 'Rose', vibe: 'Everyday companion', swatch: '#FF8AC6', tint: 'rgba(255, 232, 244, 0.72)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015256-xigABOHKIATRxx7q7fwKvqSRjKIluk.png' },
      { id: 'sunny', name: 'Sunny', vibe: 'Morning reorders', swatch: '#FFC928', tint: 'rgba(255, 247, 214, 0.76)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015258-Abkrdxqz06meqSf30YXCnttEX1C6jp.png' },
      { id: 'tangerine', name: 'Tangerine', vibe: 'Dinner cravings', swatch: '#FF7A29', tint: 'rgba(255, 236, 222, 0.76)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015259-ZodY17tdGQbEygBtunsh6d9hulN9BG.png' },
      { id: 'sky', name: 'Sky', vibe: 'Travel plans', swatch: '#4AB8FF', tint: 'rgba(226, 244, 255, 0.76)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015261-oVS5HgpM0sQaq0BGeQieHvbWI3biaq.png' },
      { id: 'violet', name: 'Violet', vibe: 'Smart nudges', swatch: '#B66BFF', tint: 'rgba(241, 231, 255, 0.76)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015263-SIegBuAQ0mmMEyKvkn60hO5w8UU1Z2.png' },
      { id: 'lemon', name: 'Lemon', vibe: 'Quick bill pay', swatch: '#D8F268', tint: 'rgba(247, 252, 220, 0.80)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015281-vf2mIBmkfZW2523QJeeGa0eIgrLeEe.png' },
      { id: 'mint', name: 'Mint', vibe: 'Calm checkouts', swatch: '#6BE7F0', tint: 'rgba(224, 252, 254, 0.78)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015276-RcQ5Hu78gdyEb6dbDjmO9rsbZsaN7m.png' },
      { id: 'matcha', name: 'Matcha', vibe: 'Daily essentials', swatch: '#59E66A', tint: 'rgba(226, 252, 230, 0.78)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015260-LAKLigbjhIWXPofEeIY1uIaIQMVYaA.png' },
      { id: 'peach', name: 'Peach', vibe: 'Weekend plans', swatch: '#F6958E', tint: 'rgba(254, 235, 232, 0.78)', src: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015269-rvfxUHLXL1FXFNvHur0j3nCdeaWmuG.png' },
    ];
    const DASHBOARD_MASCOT_CACHE_KEY = 'windface_dashboard_mascot_v1';
    const SSR_INITIAL_MASCOT = ${JSON.stringify({ id: ssrMascotId, name: ssrMascotName, updatedAt: ssrMascotUpdatedAt })};
    let selectedDashboardMascotId = SSR_INITIAL_MASCOT.id || 'rose';
    let draftDashboardMascotId = selectedDashboardMascotId;
    let dashboardMascotCustomName = SSR_INITIAL_MASCOT.name || 'Rose';
    let dashboardMascotUpdatedAt = SSR_INITIAL_MASCOT.updatedAt || '';
    let isSavingDashboardMascot = false;

    function readCachedDashboardMascot() {
      try {
        const raw = localStorage.getItem(DASHBOARD_MASCOT_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        const found = dashboardMascots.find((m) => m.id === String(parsed.id || '').toLowerCase());
        if (!found) return null;
        const cleanName = String(parsed.name || '').trim().replace(/\\s+/g, ' ').slice(0, 32) || found.name;
        return {
          id: found.id,
          name: cleanName,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        };
      } catch {
        return null;
      }
    }

    function writeCachedDashboardMascot(mascot) {
      try {
        localStorage.setItem(DASHBOARD_MASCOT_CACHE_KEY, JSON.stringify(mascot));
      } catch {}
    }

    function hydrateDashboardMascotFromRecord(record, force = false) {
      if (!record || typeof record !== 'object') return;
      const found = dashboardMascots.find((m) => m.id === String(record.id || '').toLowerCase());
      if (!found) return;
      const nextName = String(record.name || '').trim().replace(/\\s+/g, ' ').slice(0, 32) || found.name;
      const nextUpdatedAt = typeof record.updatedAt === 'string' ? record.updatedAt : '';
      const currentTs = dashboardMascotUpdatedAt ? new Date(dashboardMascotUpdatedAt).getTime() : 0;
      const nextTs = nextUpdatedAt ? new Date(nextUpdatedAt).getTime() : 0;
      if (!force && currentTs > 0 && nextTs > 0 && nextTs < currentTs) return;
      selectedDashboardMascotId = found.id;
      dashboardMascotCustomName = nextName;
      dashboardMascotUpdatedAt = nextUpdatedAt || dashboardMascotUpdatedAt;
      const modal = document.getElementById('dashboard-mascot-modal');
      if (!modal || modal.classList.contains('hidden')) {
        draftDashboardMascotId = found.id;
      }
      writeCachedDashboardMascot({
        id: selectedDashboardMascotId,
        name: dashboardMascotCustomName,
        updatedAt: dashboardMascotUpdatedAt,
      });
      applyDashboardMascot();
    }

    async function loadDashboardMascot(forceSync = false) {
      try {
        const res = await fetch('/api/dashboard/mascot?sync=true' + (forceSync ? '&force=true' : ''));
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok && data.mascot && !isSavingDashboardMascot) {
          // Only overwrite cached state if server has a saved record or we have no cached timestamp yet
          if (data.mascot.updatedAt || !dashboardMascotUpdatedAt) {
            hydrateDashboardMascotFromRecord(data.mascot, Boolean(data.mascot.updatedAt));
          }
        }
      } catch {}
    }

    function applyDashboardMascot() {
      const selected = dashboardMascots.find((mascot) => mascot.id === selectedDashboardMascotId) || dashboardMascots[0];
      const name = dashboardMascotCustomName || selected.name;
      const targets = [
        { imgId: 'chat-empty-mascot-image', labelId: 'chat-empty-mascot-name' },
        { imgId: 'chat-header-mascot-image', labelId: 'chat-header-mascot-name' },
      ];
      targets.forEach(({ imgId, labelId }) => {
        const img = document.getElementById(imgId);
        const label = document.getElementById(labelId);
        if (img) {
          img.src = selected.src;
          img.alt = name + ' Windface mascot';
        }
        if (label) label.textContent = name;
      });
    }

    function renderDashboardMascotChoices() {
      const choices = document.getElementById('dashboard-mascot-choices');
      if (!choices) return;
      const selected = dashboardMascots.find((mascot) => mascot.id === draftDashboardMascotId) || dashboardMascots[0];
      choices.innerHTML = '<div class="relative overflow-hidden rounded-[28px] border border-zinc-200/80 p-5 sm:p-7 text-center" style="background: radial-gradient(circle at 50% 18%, rgba(255,255,255,0.92), ' + selected.tint + ' 68%, rgba(255,255,255,0.9))">' +
        '<div class="absolute inset-x-10 top-0 h-px bg-white/90"></div>' +
        '<div class="mx-auto flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full border border-white/90 bg-white/60 shadow-[0_18px_38px_rgba(24,24,27,0.12)] backdrop-blur-sm">' +
          '<img src="' + selected.src + '" alt="' + selected.name + ' Windface avatar" class="h-[78%] w-[78%] object-contain select-none drop-shadow-[0_8px_10px_rgba(24,24,27,0.15)]" />' +
        '</div>' +
        '<p class="mt-4 text-lg font-bold tracking-[-0.02em] text-zinc-900">' + selected.name + '</p>' +
        '<p class="mt-1 text-sm text-zinc-500">' + selected.vibe + '</p>' +
        '<div class="mt-5 flex flex-wrap justify-center gap-2.5" role="group" aria-label="Choose avatar colour">' +
          dashboardMascots.map((mascot) => {
            const isSelected = mascot.id === selected.id;
            return '<button type="button" onclick="selectDashboardMascot(\\'' + mascot.id + '\\')" aria-label="Choose ' + mascot.name + ' avatar colour" aria-pressed="' + String(isSelected) + '" class="dashboard-avatar-swatch relative h-10 w-10 rounded-full cursor-pointer" style="background:' + mascot.swatch + ';box-shadow:' + (isSelected ? '0 0 0 3px white, 0 0 0 5px ' + mascot.swatch : 'inset 0 1px 2px rgba(24,24,27,0.16)') + '"><span class="sr-only">' + mascot.name + '</span></button>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    function openDashboardMascotModal() {
      const modal = document.getElementById('dashboard-mascot-modal');
      const input = document.getElementById('dashboard-mascot-name-input');
      if (!modal || !input) return;
      draftDashboardMascotId = selectedDashboardMascotId;
      renderDashboardMascotChoices();
      input.value = dashboardMascotCustomName;
      modal.classList.remove('hidden');
      window.setTimeout(() => input.focus(), 0);
    }

    function closeDashboardMascotModal() {
      const modal = document.getElementById('dashboard-mascot-modal');
      if (modal) modal.classList.add('hidden');
      draftDashboardMascotId = selectedDashboardMascotId;
    }

    function selectDashboardMascot(id) {
      const selected = dashboardMascots.find((mascot) => mascot.id === id);
      if (!selected) return;
      draftDashboardMascotId = selected.id;
      const input = document.getElementById('dashboard-mascot-name-input');
      if (input) {
        const currentVal = input.value.trim();
        const isDefaultName = !currentVal || dashboardMascots.some((m) => m.name === currentVal);
        if (isDefaultName) input.value = selected.name;
      }
      renderDashboardMascotChoices();
    }

    async function saveDashboardMascot(event) {
      event.preventDefault();
      if (isSavingDashboardMascot) return;
      const input = document.getElementById('dashboard-mascot-name-input');
      const saveBtn = document.getElementById('dashboard-mascot-save-btn');
      const nextName = input ? input.value.trim().replace(/\\s+/g, ' ').slice(0, 32) : '';
      if (!nextName) return;
      const targetId = draftDashboardMascotId || selectedDashboardMascotId || 'rose';

      isSavingDashboardMascot = true;
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
      }

      try {
        const res = await fetch('/api/dashboard/mascot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: targetId, name: nextName }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !data.mascot) {
          throw new Error((data && data.error) || 'Could not save avatar.');
        }
        hydrateDashboardMascotFromRecord(data.mascot, true);
        closeDashboardMascotModal();
        showToast(
          data.savedToSupabase
            ? data.mascot.name + ' saved as your Windface avatar.'
            : data.mascot.name + ' updated locally (Supabase sync pending).'
        );
      } catch (err) {
        showToast('Failed to save avatar. Please try again.');
      } finally {
        isSavingDashboardMascot = false;
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Avatar';
        }
      }
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const modal = document.getElementById('dashboard-mascot-modal');
        if (modal && !modal.classList.contains('hidden')) closeDashboardMascotModal();
      }
    });

    const initialCachedMascot = readCachedDashboardMascot();
    if (initialCachedMascot) {
      const ssrTs = dashboardMascotUpdatedAt ? new Date(dashboardMascotUpdatedAt).getTime() : 0;
      const cacheTs = initialCachedMascot.updatedAt ? new Date(initialCachedMascot.updatedAt).getTime() : 0;
      if (!ssrTs || cacheTs > ssrTs) {
        selectedDashboardMascotId = initialCachedMascot.id;
        draftDashboardMascotId = initialCachedMascot.id;
        dashboardMascotCustomName = initialCachedMascot.name;
        dashboardMascotUpdatedAt = initialCachedMascot.updatedAt;
      }
    }
    if (dashboardMascotUpdatedAt) {
      writeCachedDashboardMascot({
        id: selectedDashboardMascotId,
        name: dashboardMascotCustomName,
        updatedAt: dashboardMascotUpdatedAt,
      });
    }
    applyDashboardMascot();

    let activeProfileModalTab = 'memory';

    function openProfileSettingsModal(initialTab = 'memory') {
      closeMobileSidebar();
      const modal = document.getElementById('profile-settings-modal');
      if (!modal) return;
      modal.classList.remove('hidden');
      switchProfileModalTab(initialTab || 'memory');
      loadMemoryContext();
      syncProfileModalPreferencesUI();
      syncProfileModalDataStats();
    }

    function closeProfileSettingsModal() {
      const modal = document.getElementById('profile-settings-modal');
      if (modal) modal.classList.add('hidden');
    }

    function switchProfileModalTab(tabName) {
      const validTabs = ['memory', 'preferences', 'data', 'profile'];
      const target = validTabs.includes(tabName) ? tabName : 'memory';
      activeProfileModalTab = target;

      const metaMap = {
        memory: {
          title: 'Memory & data',
          subtitle: 'Edit or clear everything Windface remembers across sessions.',
        },
        preferences: {
          title: 'Agent preferences',
          subtitle: 'Control safety, voice responses, and scheduled check-ins.',
        },
        data: {
          title: 'Data & session',
          subtitle: 'Overview of workspace records, memory export, and session reset.',
        },
        profile: {
          title: 'Profile',
          subtitle: 'Workspace details and helpful keyboard shortcuts.',
        },
      };

      const titleEl = document.getElementById('profile-modal-pane-title');
      const subEl = document.getElementById('profile-modal-pane-subtitle');
      if (titleEl) titleEl.textContent = metaMap[target].title;
      if (subEl) subEl.textContent = metaMap[target].subtitle;

      for (const t of validTabs) {
        const panel = document.getElementById('profile-tab-' + t);
        const navBtn = document.getElementById('profile-nav-' + t);
        if (panel) {
          if (t === target) panel.classList.remove('hidden');
          else panel.classList.add('hidden');
        }
        if (navBtn) {
          navBtn.className =
            t === target
              ? 'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold glass-nav-active transition-colors whitespace-nowrap shrink-0 cursor-pointer'
              : 'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap shrink-0 cursor-pointer';
        }
      }

      if (target === 'memory') loadMemoryContext();
      if (target === 'preferences') syncProfileModalPreferencesUI();
      if (target === 'data') syncProfileModalDataStats();
    }

    function syncProfileModalPreferencesUI() {
      const stealthOn = typeof isStealthModeEnabled === 'function' ? isStealthModeEnabled() : false;
      const stealthBtn = document.getElementById('modal-pref-stealth-toggle');
      const stealthThumb = document.getElementById('modal-pref-stealth-thumb');
      if (stealthBtn && stealthThumb) {
        stealthBtn.setAttribute('aria-checked', String(stealthOn));
        stealthBtn.className = stealthOn
          ? 'w-10 h-6 rounded-full bg-zinc-950 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer'
          : 'w-10 h-6 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer';
        stealthThumb.className = stealthOn
          ? 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-4'
          : 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0';
      }

      const voiceOn = typeof isVoiceResponseEnabled === 'function' ? isVoiceResponseEnabled() : false;
      const voiceBtn = document.getElementById('modal-pref-voice-toggle');
      const voiceThumb = document.getElementById('modal-pref-voice-thumb');
      if (voiceBtn && voiceThumb) {
        voiceBtn.setAttribute('aria-checked', String(voiceOn));
        voiceBtn.className = voiceOn
          ? 'w-10 h-6 rounded-full bg-zinc-950 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer'
          : 'w-10 h-6 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer';
        voiceThumb.className = voiceOn
          ? 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-4'
          : 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0';
      }

      const proactiveOn = proactiveEngineConfig ? proactiveEngineConfig.enabled !== false : true;
      const proBtn = document.getElementById('modal-pref-proactive-toggle');
      const proThumb = document.getElementById('modal-pref-proactive-thumb');
      if (proBtn && proThumb) {
        proBtn.setAttribute('aria-checked', String(proactiveOn));
        proBtn.className = proactiveOn
          ? 'w-10 h-6 rounded-full bg-zinc-950 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer'
          : 'w-10 h-6 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0 cursor-pointer';
        proThumb.className = proactiveOn
          ? 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-4'
          : 'w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0';
      }
    }

    function syncProfileModalDataStats() {
      const loginsEl = document.getElementById('modal-stat-logins');
      const tasksEl = document.getElementById('modal-stat-tasks');
      const memEl = document.getElementById('modal-stat-memory');
      if (loginsEl) loginsEl.textContent = String(Array.isArray(websiteLogins) ? websiteLogins.length : 0);
      if (tasksEl) tasksEl.textContent = String(Array.isArray(chatThreads) ? chatThreads.length : 0);
      if (memEl) {
        const editor = document.getElementById('agent-memory-editor');
        const txt = editor ? editor.value : (typeof lastLoadedAgentMemory === 'string' ? lastLoadedAgentMemory : '');
        const lines = txt.trim() ? txt.split('\\n').filter((l) => l.trim().length > 0).length : 0;
        memEl.textContent = String(lines);
      }
    }

    function exportAgentMemoryFile() {
      const editor = document.getElementById('agent-memory-editor');
      const content = editor ? editor.value : (typeof lastLoadedAgentMemory === 'string' ? lastLoadedAgentMemory : '');
      const blob = new Blob([content || ''], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'windface-memory.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Exported windface-memory.txt');
    }

    function switchTab(tab) {
      if (tab === 'memory') {
        openProfileSettingsModal('memory');
        return;
      }
      currentTab = tab;
      closeMobileSidebar();
      const tabs = ['chat', 'control', 'integrations', 'nudges'];
      for (const t of tabs) {
        const viewEl = document.getElementById('view-' + t);
        const sideBtn = document.getElementById('side-nav-' + t);
        if (viewEl) {
          if (t === tab) viewEl.classList.remove('hidden');
          else viewEl.classList.add('hidden');
        }
        if (sideBtn) {
          if (t === 'nudges') {
            sideBtn.className =
              t === tab
                ? 'w-full h-[38px] flex items-center justify-between gap-2 px-2.5 rounded-xl text-[13px] font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer'
                : 'w-full h-[38px] flex items-center justify-between gap-2 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer';
          } else {
            sideBtn.className =
              t === tab
                ? 'w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer'
                : 'w-full h-[38px] flex items-center justify-start gap-2.5 px-2.5 rounded-xl text-[13px] font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer';
          }
        }
      }
      if (tab === 'control') {
        renderConsumerAppsDirectory();
        loadWebsiteLogins(true);
      }
      if (tab === 'integrations') {
        loadIntegrations(false, true);
        loadIntegrations(true, true);
      }
      if (tab === 'nudges') loadNudgesData(true);
    }

    function formatNaturalCase(str) {
      const cleaned = String(str || '').trim();
      if (!cleaned) return '';
      if (cleaned === cleaned.toUpperCase() && cleaned.length > 4) {
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
      }
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    function formatRelativeTimeShort(isoStr) {
      if (!isoStr) return 'Now';
      const diffMs = Date.now() - new Date(isoStr).getTime();
      if (isNaN(diffMs) || diffMs < 45000) return 'Just now';
      const mins = Math.floor(diffMs / 60000);
      if (mins < 60) return mins + 'm';
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return hrs + 'h';
      const days = Math.floor(hrs / 24);
      if (days < 7) return days + 'd';
      return new Date(isoStr).toLocaleDateString([], { month: 'short', day: 'numeric' });
    }

    function formatMessageDate(isoStr) {
      if (!isoStr) return '';
      try {
        const d = new Date(isoStr);
        const ms = d.getTime();
        if (isNaN(ms)) return '';
        const now = Date.now();
        const diffMs = now - ms;

        // Future-proof against minor clock drift
        if (diffMs < 45000 && diffMs >= -15000) {
          return 'Just now';
        }

        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHours = Math.floor(diffMin / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMin < 60) {
          return diffMin <= 1 ? '1 min ago' : diffMin + ' mins ago';
        }
        if (diffHours < 24) {
          return diffHours === 1 ? '1 hour ago' : diffHours + ' hours ago';
        }
        if (diffDays === 1) {
          return '1 day ago';
        }
        if (diffDays < 7) {
          return diffDays + ' days ago';
        }
        const diffWeeks = Math.floor(diffDays / 7);
        if (diffWeeks < 4) {
          return diffWeeks === 1 ? '1 week ago' : diffWeeks + ' weeks ago';
        }
        return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      } catch {
        return '';
      }
    }

    function formatMessageDateExact(isoStr) {
      if (!isoStr) return '';
      try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) + ' at ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      } catch {
        return '';
      }
    }

    function renderMarkdownText(raw) {
      if (!raw) return '';
      let rawStr = String(raw);
      if (
        /AI_APICallError|AI_RetryError|All accounts are invalid|Account banned|Gemini disabled|Terms of Service violation/i.test(
          rawStr
        )
      ) {
        rawStr = '❌ LLM call failed.';
      }
      const lines = rawStr.split('\\n');
      const blocks = [];
      let currentList = null;
      let currentParagraph = [];

      function flushParagraph() {
        if (currentParagraph.length > 0) {
          blocks.push({ type: 'p', text: currentParagraph.join(' ') });
          currentParagraph = [];
        }
      }

      function flushList() {
        if (currentList && currentList.length > 0) {
          blocks.push({ type: 'ul', items: currentList });
        }
        currentList = null;
      }

      function isRedundantInlineUpiLinkLine(lineStr) {
        const lower = lineStr.toLowerCase();
        if (
          lower.includes('/pay?u=') ||
          lower.includes('upi://pay') ||
          lower.includes('tap to pay via upi') ||
          lower.includes('tap to pay on mobile') ||
          lower.includes('open in google pay') ||
          lower.includes('open in phonepe') ||
          lower.includes('open in paytm') ||
          lower.includes('open in bhim')
        ) {
          return true;
        }
        return false;
      }

      for (const rawLine of lines) {
        let line = rawLine.trim();
        if (!line) {
          flushParagraph();
          flushList();
          continue;
        }
        // Skip redundant inline UPI payment buttons/links since the dedicated UPI QR card already provides them
        if (isRedundantInlineUpiLinkLine(line)) {
          continue;
        }
        // Clean trailing prompt text that introduces the removed inline payment buttons
        line = line
          .replace(/\\s*You can also tap below to pay directly in your UPI app:?\\s*/gi, ' ')
          .trim();
        if (!line || /^[-*_]{3,}$/.test(line)) {
          flushParagraph();
          flushList();
          continue;
        }
        const listMatch = line.match(/^[-*•]\\s+(.*)/);
        if (listMatch) {
          if (isRedundantInlineUpiLinkLine(listMatch[1])) continue;
          flushParagraph();
          if (!currentList) currentList = [];
          currentList.push(listMatch[1]);
          continue;
        }
        const numListMatch = line.match(/^(\\d+)\\.\\s+(.*)/);
        if (numListMatch) {
          if (isRedundantInlineUpiLinkLine(numListMatch[2])) continue;
          flushParagraph();
          if (!currentList) currentList = [];
          currentList.push(numListMatch[2]);
          continue;
        }
        const headerMatch = line.match(/^#{1,3}\\s+(.*)/);
        if (headerMatch) {
          flushParagraph();
          flushList();
          blocks.push({ type: 'h', text: headerMatch[1] });
          continue;
        }
        flushList();
        currentParagraph.push(line);
      }
      flushParagraph();
      flushList();

      function inlineFormat(str) {
        if (!str) return '';
        // 1. Extract markdown links [label](url) so their URLs and labels can be formatted safely
        const linkPlaceholderPrefix = '___MD_LINK_TOKEN_';
        const linkReplacements = [];
        let cleanStr = String(str).replace(/\\[([^\\]]+)\\]\\(((?:https?:\\/\\/|upi:)[^\\s)]+)\\)/g, function (fullMatch, label, url) {
          const idx = linkReplacements.length;
          linkReplacements.push({ label, url });
          return linkPlaceholderPrefix + idx + '___';
        });

        // 2. Escape HTML for the non-link text
        let s = escapeHtml(cleanStr);
        // Bold: **text**
        s = s.replace(/\\*\\*(.+?)\\*\\*/g, '<strong class="font-semibold text-zinc-950">$1</strong>');
        // Italic: *text*
        s = s.replace(/(^|[^*])\\*([^*]+)\\*([^*]|$)/g, '$1<em>$2</em>$3');
        // Inline code formatting without raw backtick literal
        const tick = String.fromCharCode(96);
        const parts = s.split(tick);
        if (parts.length >= 3) {
          let rebuilt = '';
          for (let j = 0; j < parts.length; j++) {
            if (j % 2 === 1 && j < parts.length - 1) {
              rebuilt += '<code class="px-1.5 py-0.5 rounded bg-zinc-200/70 font-mono text-xs text-zinc-900">' + parts[j] + '</code>';
            } else {
              rebuilt += (j > 0 && j % 2 === 1 ? tick : '') + parts[j];
            }
          }
          s = rebuilt;
        }

        // 3. Auto-linkify any standalone bare URLs BEFORE restoring markdown link tokens so href attributes are never corrupted
        s = s.replace(/(^|[^"'>])(https?:\\/\\/[^\\s<"']+)/g, function (fullMatch, prefix, rawUrl) {
          const safeUrl = escapeHtml(rawUrl);
          let displayUrl = rawUrl;
          try {
            const parsed = new URL(rawUrl);
            displayUrl = parsed.hostname + (parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.slice(0, 22) + (parsed.pathname.length > 22 ? '...' : '') : '');
          } catch {
            if (displayUrl.length > 36) displayUrl = displayUrl.slice(0, 33) + '...';
          }
          return (
            prefix +
            '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-medium text-[#E60076] hover:text-[#CC0069] underline decoration-[#E60076]/30 hover:decoration-[#E60076] transition-colors break-words">' +
            '<span>' + escapeHtml(displayUrl) + '</span>' +
            '<svg class="w-3 h-3 text-[#E60076]/70 shrink-0 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
            '</a>'
          );
        });

        // 4. Restore markdown link placeholders as clean inline hyperlinks
        if (linkReplacements.length > 0) {
          s = s.replace(/___MD_LINK_TOKEN_(\\d+)___/g, function (_, idxStr) {
            const entry = linkReplacements[Number(idxStr)];
            if (!entry) return '';
            const safeUrl = escapeHtml(entry.url);
            const safeLabel = escapeHtml(entry.label);
            return (
              '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#E60076] hover:text-[#CC0069] underline decoration-[#E60076]/30 hover:decoration-[#E60076] transition-colors break-words">' +
              '<span>' + safeLabel + '</span>' +
              '<svg class="w-3 h-3 text-[#E60076]/70 shrink-0 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
              '</a>'
            );
          });
        }

        return s;
      }

      return blocks
        .map((b) => {
          if (b.type === 'ul') {
            return (
              '<ul class="space-y-1.5 my-2 pl-4 list-disc marker:text-[#E60076] text-zinc-900">' +
              b.items
                .map((it) => '<li class="leading-relaxed break-words">' + inlineFormat(it) + '</li>')
                .join('') +
              '</ul>'
            );
          }
          if (b.type === 'h') {
            return '<div class="font-semibold text-zinc-900 mt-2 mb-1">' + inlineFormat(b.text) + '</div>';
          }
          return '<p class="leading-relaxed text-zinc-900">' + inlineFormat(b.text) + '</p>';
        })
        .join('');
    }

    function toggleChatSearchBar() {
      const wrap = document.getElementById('sidebar-chat-search-wrap');
      const input = document.getElementById('sidebar-chat-search-input');
      if (!wrap) return;
      const isHidden = wrap.classList.contains('hidden');
      if (isHidden) {
        wrap.classList.remove('hidden');
        if (input) input.focus();
      } else {
        wrap.classList.add('hidden');
        if (input) {
          input.value = '';
          renderSidebarChatHistory();
        }
      }
    }

    let lastSidebarRenderedHtml = '';

    function renderSidebarChatHistory() {
      const listEl = document.getElementById('sidebar-chat-history-list');
      const countEl = document.getElementById('sidebar-chat-threads-count');
      if (countEl) {
        const nextCount = String(chatThreads.length || 1);
        if (countEl.textContent !== nextCount) countEl.textContent = nextCount;
      }
      if (!listEl) return;

      const activeThreadObj = chatThreads.find((t) => Number(t.chatId) === Number(activeChatId));
      const headerTitleEl = document.getElementById('header-active-title');
      const headerTagEl = document.getElementById('header-active-tag');
      if (headerTitleEl) {
        const nextTitle = formatNaturalCase(activeThreadObj ? activeThreadObj.title : 'New conversation');
        if (headerTitleEl.textContent !== nextTitle) headerTitleEl.textContent = nextTitle;
      }
      if (headerTagEl) {
        const nextTag = formatNaturalCase(activeThreadObj && activeThreadObj.tag ? activeThreadObj.tag : 'General');
        if (headerTagEl.textContent !== nextTag) headerTagEl.textContent = nextTag;
      }

      const q = (document.getElementById('sidebar-chat-search-input')?.value || '').trim().toLowerCase();
      const filtered = chatThreads.filter((t) => {
        if (!q) return true;
        const hay = ((t.title || '') + ' ' + (t.preview || '') + ' ' + (t.tag || '')).toLowerCase();
        return hay.includes(q);
      });

      if (filtered.length === 0) {
        const emptyHtml = \`
          <div class="px-2 py-3 text-center rounded-xl border border-dashed border-zinc-200 text-xs text-zinc-400">
            \${q ? 'No matching tasks found' : 'No tasks yet'}
          </div>
        \`;
        if (lastSidebarRenderedHtml !== emptyHtml) {
          lastSidebarRenderedHtml = emptyHtml;
          listEl.innerHTML = emptyHtml;
        }
        return;
      }

      const nextSidebarHtml = filtered
        .map((t, idx) => {
          const isCurrent = Number(t.chatId) === Number(activeChatId);
          const isRunningThread = Boolean(t.isRunning);
          const isMenuOpen = Number(activeThreadMenuId) === Number(t.chatId);
          const naturalTitle = formatNaturalCase(t.title || 'New conversation');
          const openUpward = idx >= 3 && idx >= filtered.length - 2;

          if (Number(inlineRenamingChatId) === Number(t.chatId)) {
            return \`
              <form onsubmit="submitInlineRenameThread(event, \${Number(t.chatId)})" class="w-full h-[36px] px-2 rounded-xl bg-white border border-zinc-300 flex items-center gap-1.5 shadow-2xs">
                <input
                  type="text"
                  id="inline-rename-input-\${Number(t.chatId)}"
                  value="\${escapeHtml(naturalTitle)}"
                  class="flex-1 min-w-0 px-2 py-1 text-xs font-medium text-zinc-900 bg-zinc-50 rounded-lg border border-zinc-200 focus:outline-none focus:border-zinc-500"
                  autocomplete="off"
                />
                <button type="submit" class="px-2.5 py-1 text-[11px] font-semibold bg-zinc-900 text-white rounded-lg hover:bg-black transition-colors cursor-pointer">Save</button>
                <button type="button" onclick="cancelInlineRenameThread(event)" class="px-1.5 py-1 text-[11px] text-zinc-500 hover:text-zinc-800 cursor-pointer">✕</button>
              </form>
            \`;
          }

          return \`
            <div
              onclick="switchChatThread(\${Number(t.chatId)})"
              role="button"
              tabindex="0"
              onkeydown="if(event.key==='Enter'){switchChatThread(\${Number(t.chatId)});}"
              class="group relative w-full h-[36px] px-2.5 flex items-center justify-between gap-2 rounded-xl cursor-pointer transition-colors duration-140 select-none \${
                isMenuOpen
                  ? 'z-30 bg-[#EBEAE6] text-zinc-950 font-medium'
                  : isCurrent
                  ? 'z-10 bg-[#EBEAE6]/90 text-zinc-950 font-medium'
                  : 'z-0 bg-transparent hover:bg-[#F2F1ED] active:bg-[#EBEAE6] text-zinc-600 hover:text-zinc-950 font-normal'
              }"
            >
              <div class="flex items-center gap-2 min-w-0 flex-1">
                \${
                  isRunningThread
                    ? '<span class="w-1.5 h-1.5 rounded-full bg-[#E60076] animate-pulse shrink-0" title="Task running"></span>'
                    : t.pinned
                    ? '<svg class="w-3 h-3 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"/></svg>'
                    : ''
                }
                <span class="text-[13px] truncate leading-normal min-w-0 flex-1">
                  \${escapeHtml(naturalTitle)}
                </span>
              </div>

              <!-- 3-Dots Menu Trigger & Popover -->
              <div class="relative shrink-0 flex items-center">
                <button
                  type="button"
                  onclick="toggleThreadMenu(\${Number(t.chatId)}, event)"
                  title="More actions"
                  class="w-6 h-6 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-black/5 transition-colors cursor-pointer \${
                    isMenuOpen ? 'opacity-100 bg-black/5 text-zinc-950' : isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="5" cy="12" r="1.6"/>
                    <circle cx="12" cy="12" r="1.6"/>
                    <circle cx="19" cy="12" r="1.6"/>
                  </svg>
                </button>

                \${
                  isMenuOpen
                    ? \`
                      <div
                        data-thread-menu
                        onclick="event.stopPropagation()"
                        class="absolute right-0 \${openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'} z-50 bg-white border border-zinc-200/90 rounded-2xl shadow-xl p-1.5 w-44 space-y-0.5 select-none"
                      >
                        <button
                          type="button"
                          onclick="handleMenuPin(\${Number(t.chatId)}, event)"
                          class="w-full h-8 px-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                        >
                          <div class="flex items-center gap-2 min-w-0">
                            <svg class="w-3.5 h-3.5 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"/>
                            </svg>
                            <span>\${t.pinned ? 'Unpin' : 'Pin'}</span>
                          </div>
                          <span class="text-[10px] font-mono text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded leading-none shrink-0">P</span>
                        </button>
                        <button
                          type="button"
                          onclick="handleMenuRename(\${Number(t.chatId)}, event)"
                          class="w-full h-8 px-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                        >
                          <div class="flex items-center gap-2 min-w-0">
                            <svg class="w-3.5 h-3.5 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                            </svg>
                            <span>Rename</span>
                          </div>
                          <span class="text-[10px] font-mono text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded leading-none shrink-0">R</span>
                        </button>
                        <button
                          type="button"
                          onclick="handleMenuDelete(\${Number(t.chatId)}, event)"
                          class="w-full h-8 px-2.5 rounded-xl flex items-center justify-start gap-2 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                        >
                          <svg class="w-3.5 h-3.5 text-red-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z"/>
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    \`
                    : ''
                }
              </div>
            </div>
          \`;
        })
        .join('');

      if (nextSidebarHtml !== lastSidebarRenderedHtml) {
        const prevScrollTop = listEl.scrollTop;
        lastSidebarRenderedHtml = nextSidebarHtml;
        listEl.innerHTML = nextSidebarHtml;
        listEl.scrollTop = prevScrollTop;
      }
    }

    function toggleThreadMenu(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      if (Number(activeThreadMenuId) === Number(targetChatId)) {
        activeThreadMenuId = null;
      } else {
        activeThreadMenuId = Number(targetChatId);
      }
      renderSidebarChatHistory();
    }

    function handleMenuPin(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      activeThreadMenuId = null;
      togglePinThread(targetChatId, ev);
    }

    function handleMenuRename(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      activeThreadMenuId = null;
      startInlineRenameThread(targetChatId, ev);
    }

    function handleMenuDelete(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      activeThreadMenuId = null;
      deleteChatThreadFromUi(targetChatId, ev);
    }

    let chatSwitchEpoch = 0;
    let activePollAbortController = null;
    let isChatPollInFlight = false;
    const chatSnapshotsByChatId = new Map();
    let lastPatchedChatHtml = '';
    let lastPatchedChatId = 0;
    let hasRenderedInitialChat = false;

    function getChatSnapshotFromCache(chatId) {
      const cid = Number(chatId);
      if (!cid) return null;
      const threadMeta = Array.isArray(chatThreads)
        ? chatThreads.find((t) => Number(t.chatId) === cid)
        : null;
      const expectsMessages = Boolean(threadMeta && Number(threadMeta.messageCount) > 0);

      if (chatSnapshotsByChatId.has(cid)) {
        const memSnap = chatSnapshotsByChatId.get(cid);
        if (
          memSnap &&
          memSnap.fetched &&
          (!expectsMessages ||
            (Array.isArray(memSnap.messages) && memSnap.messages.length > 0) ||
            memSnap.isRunning)
        ) {
          return memSnap;
        }
      }
      try {
        const raw = sessionStorage.getItem('windface_chat_snap_' + cid);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed &&
            parsed.fetched &&
            (!expectsMessages ||
              (Array.isArray(parsed.messages) && parsed.messages.length > 0) ||
              parsed.isRunning)
          ) {
            chatSnapshotsByChatId.set(cid, parsed);
            return parsed;
          }
        }
      } catch {}
      return null;
    }

    function saveChatSnapshotToSessionCache(chatId, snapObj) {
      const cid = Number(chatId);
      if (!cid || !snapObj) return;
      const enriched = { ...snapObj, fetched: true };
      chatSnapshotsByChatId.set(cid, enriched);
      try {
        const lightSnap = {
          messages: (snapObj.messages || []).slice(-60),
          richEvents: (snapObj.richEvents || []).slice(-30),
          pendingUserMessage: snapObj.pendingUserMessage || null,
          liveStepLogs: snapObj.liveStepLogs || [],
          isRunning: Boolean(snapObj.isRunning),
          fetched: true,
          cachedAt: Date.now(),
        };
        sessionStorage.setItem('windface_chat_snap_' + cid, JSON.stringify(lightSnap));
      } catch {}
    }

    let hasScheduledPrefetch = false;
    function scheduleBackgroundChatPrefetch() {
      if (hasScheduledPrefetch || !Array.isArray(chatThreads) || chatThreads.length <= 1) return;
      hasScheduledPrefetch = true;
      const otherThreads = chatThreads.filter((t) => Number(t.chatId) !== Number(activeChatId));
      let delay = 500;
      for (const t of otherThreads.slice(0, 12)) {
        const tid = Number(t.chatId);
        if (getChatSnapshotFromCache(tid)) continue;
        setTimeout(async () => {
          if (getChatSnapshotFromCache(tid) || isChatPollInFlight) return;
          try {
            const res = await fetch('/api/dashboard/chat?chatId=' + encodeURIComponent(tid));
            if (!res.ok) return;
            const data = await res.json();
            if (data && data.chatId && Number(data.chatId) === tid) {
              const prefetchedSnap = {
                messages: Array.isArray(data.messages) ? data.messages : [],
                richEvents: Array.isArray(data.richEvents) ? data.richEvents : [],
                pendingUserMessage: data.pendingUserMessage || null,
                liveStepLogs: Array.isArray(data.liveStepLogs) ? data.liveStepLogs : [],
                isRunning: Boolean(data.isRunning),
                cachedAt: Date.now(),
              };
              saveChatSnapshotToSessionCache(tid, prefetchedSnap);
            }
          } catch {}
        }, delay);
        delay += 450;
      }
    }

    function getWindfaceTimeGreeting() {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 12) return 'Good morning';
      if (hour >= 12 && hour < 17) return 'Good afternoon';
      return 'Good evening';
    }

    function setChatEmptyStateLayout(isEmpty) {
      const viewChat = document.getElementById('view-chat');
      const messagesContainer = document.getElementById('chat-messages-container');
      const topSpacer = document.getElementById('chat-empty-top-spacer');
      const hero = document.getElementById('chat-empty-hero');
      const greeting = document.getElementById('chat-empty-greeting');
      const suggestions = document.getElementById('chat-empty-suggestions');
      const bottomSpacer = document.getElementById('chat-empty-bottom-spacer');
      const composerWrapper = document.getElementById('chat-composer-wrapper');
      const chatForm = document.getElementById('chat-form');
      const previewBar = document.getElementById('chat-image-preview-bar');
      const askDock = document.getElementById('ask-user-floating-dock');
      const headerMascot = document.getElementById('chat-header-mascot');

      if (greeting) {
        const nextGreeting = getWindfaceTimeGreeting();
        if (greeting.textContent !== nextGreeting) greeting.textContent = nextGreeting;
      }

      if (isEmpty) {
        if (viewChat) {
          viewChat.classList.remove('overflow-hidden');
          viewChat.classList.add('overflow-y-auto', 'bg-white');
        }
        if (headerMascot) {
          headerMascot.classList.add('hidden');
          headerMascot.classList.remove('flex');
        }
        if (messagesContainer) messagesContainer.classList.add('hidden');
        if (topSpacer) topSpacer.classList.remove('hidden');
        if (hero) hero.classList.remove('hidden');
        if (suggestions) suggestions.classList.remove('hidden');
        if (bottomSpacer) bottomSpacer.classList.remove('hidden');
        if (composerWrapper) {
          composerWrapper.className = 'relative w-full px-4 sm:px-6 py-0 pointer-events-auto z-20 flex flex-col items-center shrink-0';
        }
        if (chatForm) {
          chatForm.className = 'pointer-events-auto w-full max-w-[660px] mx-auto bg-white border border-zinc-200/90 rounded-[24px] shadow-[0_6px_28px_rgba(24,24,27,0.06)] focus-within:border-zinc-300 focus-within:shadow-[0_10px_32px_rgba(24,24,27,0.08)] px-4 sm:px-5 pt-4 pb-3.5 min-h-[124px] justify-between transition-all duration-200 flex flex-col gap-3 relative';
        }
        if (previewBar) {
          previewBar.classList.remove('w-[896px]');
          previewBar.classList.add('w-full', 'max-w-[660px]');
        }
        if (askDock) {
          askDock.classList.remove('w-[896px]');
          askDock.classList.add('w-full', 'max-w-[660px]');
        }
      } else {
        if (viewChat) {
          viewChat.classList.remove('overflow-y-auto');
          viewChat.classList.add('overflow-hidden', 'bg-white');
          viewChat.scrollTop = 0;
        }
        if (headerMascot) {
          headerMascot.classList.remove('hidden');
          headerMascot.classList.add('flex');
        }
        if (messagesContainer) messagesContainer.classList.remove('hidden');
        if (topSpacer) topSpacer.classList.add('hidden');
        if (hero) hero.classList.add('hidden');
        if (suggestions) suggestions.classList.add('hidden');
        if (bottomSpacer) bottomSpacer.classList.add('hidden');
        if (composerWrapper) {
          composerWrapper.className = 'absolute bottom-0 inset-x-0 px-3 sm:px-6 pb-4 pt-6 pointer-events-none z-20 flex flex-col justify-end bg-gradient-to-t from-white via-white/90 to-transparent';
        }
        if (chatForm) {
          chatForm.className = 'pointer-events-auto w-[896px] max-w-full mx-auto bg-white border border-zinc-200/90 rounded-[24px] shadow-[0_8px_30px_rgba(24,24,27,0.06)] focus-within:border-zinc-300 focus-within:shadow-[0_12px_36px_rgba(24,24,27,0.08)] px-4 sm:px-5 pt-3.5 pb-3 transition-all duration-200 flex flex-col gap-2.5 relative';
        }
        if (previewBar) {
          previewBar.classList.remove('w-full', 'max-w-[660px]');
          previewBar.classList.add('w-[896px]');
        }
        if (askDock) {
          askDock.classList.remove('w-full', 'max-w-[660px]');
          askDock.classList.add('w-[896px]');
        }
      }
    }

    function useEmptyChatSuggestion(promptText) {
      const input = document.getElementById('chat-input');
      if (!input) return;
      input.value = String(promptText || '');
      handleChatInputAutoResize(input);
      input.focus();
      try {
        const end = input.value.length;
        input.setSelectionRange(end, end);
      } catch {}
    }

    function renderChatSwitchLoadingSpiral() {
      setChatEmptyStateLayout(false);
      const container = document.getElementById('chat-messages-container');
      if (!container) return;

      lastRenderedChatSignature = '';
      lastPatchedChatHtml = '';
      lastPatchedChatId = 0;

      container.innerHTML = \`
        <div id="chat-loading-spiral-wrapper" class="flex-1 min-h-[55vh] flex items-center justify-center p-6 select-none">
          <div class="w-9 h-9 rounded-full border-[3px] border-pink-200 border-t-[#E60076] animate-spin"></div>
        </div>
      \`;
    }

    function abortInFlightChatPoll() {
      if (activePollAbortController) {
        try {
          activePollAbortController.abort();
        } catch {}
        activePollAbortController = null;
      }
      isChatPollInFlight = false;
    }

    function resetAskUserModalForThreadSwitch() {
      latestPendingAskUser = null;
      latestQueuedTasks = [];
      latestMessageReactions = {};
      if (typeof askPromptsRegistry !== 'undefined' && askPromptsRegistry && typeof askPromptsRegistry.clear === 'function') {
        askPromptsRegistry.clear();
      }
      if (typeof syncActiveAskModalTarget === 'function') {
        syncActiveAskModalTarget('', null, '', false);
      }
      const dock = document.getElementById('ask-user-floating-dock');
      if (dock) {
        dock.classList.add('hidden');
        dock.innerHTML = '';
      }
    }

    async function startNewChatSession() {
      switchTab('chat');
      activeThreadMenuId = null;
      chatSwitchEpoch++;
      abortInFlightChatPoll();
      resetAskUserModalForThreadSwitch();
      try {
        const res = await fetch('/api/dashboard/chat/new', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (data.ok && data.chatId) {
          activeChatId = Number(data.chatId);
          if (Array.isArray(data.threads)) {
            chatThreads = data.threads;
          }
          optimisticUserPrompt = null;
          fallbackScreenshotDataUrl = '';
          hasAttemptedHistoricalScreenshotFetch = false;
          lastRenderedChatSignature = '';
          lastPatchedChatHtml = '';
          lastPatchedChatId = 0;
          resetAskUserModalForThreadSwitch();
          closeStepsInspectorDrawer();
          saveChatSnapshotToSessionCache(activeChatId, {
            messages: [],
            richEvents: [],
            pendingUserMessage: null,
            liveStepLogs: [],
            isRunning: false,
          });
          renderSidebarChatHistory();
          renderChatMessages([], [], null, [], false, true);
          await pollChatState(activeChatId, true);
          const input = document.getElementById('chat-input');
          if (input) input.focus();
        }
      } catch (err) {
        showToast('Could not start a new chat.');
      }
    }

    async function switchChatThread(targetChatId) {
      if (!targetChatId) return;
      const numericTargetId = Number(targetChatId);
      activeThreadMenuId = null;
      if (numericTargetId === Number(activeChatId) && currentTab === 'chat') {
        renderSidebarChatHistory();
        return;
      }
      switchTab('chat');
      chatSwitchEpoch++;
      abortInFlightChatPoll();
      resetAskUserModalForThreadSwitch();
      activeChatId = numericTargetId;
      optimisticUserPrompt = null;
      fallbackScreenshotDataUrl = '';
      hasAttemptedHistoricalScreenshotFetch = false;
      lastRenderedChatSignature = '';
      lastPatchedChatHtml = '';
      lastPatchedChatId = 0;
      if (activeInspectorGroupId) {
        activeInspectorGroupId = null;
        const drawer = document.getElementById('steps-inspector-drawer');
        if (drawer) drawer.classList.add('hidden');
      }
      renderSidebarChatHistory();

      // Check client cache (memory or sessionStorage) for 0ms instant display
      const cachedSnap = getChatSnapshotFromCache(numericTargetId);
      if (cachedSnap) {
        lastChatDataSnapshot = cachedSnap;
        renderChatMessages(
          cachedSnap.messages,
          cachedSnap.richEvents,
          cachedSnap.pendingUserMessage,
          cachedSnap.liveStepLogs,
          cachedSnap.isRunning,
          true
        );
      } else {
        // Show pink loading spiral on every chat switch that hasn't fetched yet
        renderChatSwitchLoadingSpiral(numericTargetId);
      }

      try {
        fetch('/api/dashboard/chat/switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: numericTargetId }),
        }).catch(() => {});
        void pollChatState(numericTargetId, true);
      } catch (err) {
        console.warn('Error switching chat thread:', err);
      }
    }

    async function togglePinThread(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      try {
        const res = await fetch('/api/dashboard/chat/pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: Number(targetChatId) }),
        });
        const data = await res.json();
        if (Array.isArray(data.threads)) {
          chatThreads = data.threads;
          renderSidebarChatHistory();
        }
      } catch {}
    }

    function startInlineRenameThread(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      inlineRenamingChatId = Number(targetChatId);
      renderSidebarChatHistory();
      setTimeout(() => {
        const inp = document.getElementById('inline-rename-input-' + Number(targetChatId));
        if (inp) {
          inp.focus();
          inp.select();
        }
      }, 20);
    }

    function cancelInlineRenameThread(ev) {
      if (ev) ev.stopPropagation();
      inlineRenamingChatId = null;
      renderSidebarChatHistory();
    }

    async function submitInlineRenameThread(ev, targetChatId) {
      if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      const inp = document.getElementById('inline-rename-input-' + Number(targetChatId));
      const newTitle = inp ? inp.value.trim() : '';
      inlineRenamingChatId = null;
      if (!newTitle) {
        renderSidebarChatHistory();
        return;
      }
      try {
        const res = await fetch('/api/dashboard/chat/rename', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: Number(targetChatId), title: newTitle }),
        });
        const data = await res.json();
        if (Array.isArray(data.threads)) {
          chatThreads = data.threads;
        }
        renderSidebarChatHistory();
      } catch {
        renderSidebarChatHistory();
      }
    }

    async function deleteChatThreadFromUi(targetChatId, ev) {
      if (ev) ev.stopPropagation();
      chatSwitchEpoch++;
      abortInFlightChatPoll();
      chatSnapshotsByChatId.delete(Number(targetChatId));
      try {
        const res = await fetch('/api/dashboard/chat/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: Number(targetChatId) }),
        });
        const data = await res.json();
        if (data.ok) {
          if (data.activeChatId) {
            activeChatId = Number(data.activeChatId);
          }
          if (Array.isArray(data.threads)) {
            chatThreads = data.threads;
          }
          optimisticUserPrompt = null;
          fallbackScreenshotDataUrl = '';
          hasAttemptedHistoricalScreenshotFetch = false;
          lastRenderedChatSignature = '';
          lastPatchedChatHtml = '';
          lastPatchedChatId = 0;
          renderSidebarChatHistory();
          await pollChatState(activeChatId, true);
          showToast('Deleted conversation thread.');
        }
      } catch {
        showToast('Could not delete conversation thread.');
      }
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function escapeJsStr(str) {
      return String(str ?? '')
        .split("'")
        .join('')
        .split('"')
        .join('&quot;')
        .split('\\n')
        .join(' ')
        .split('\\r')
        .join(' ');
    }

    const expandedStepGroups = new Set();
    const stepGroupsRegistry = new Map();
    let activeInspectorGroupId = null;
    let isLiveActivityExpanded = false;
    let lastChatDataSnapshot = null;
    let isImageViewerZoomed = false;
    let hasAttemptedHistoricalScreenshotFetch = false;
    let fallbackScreenshotDataUrl = '';

    function openImageLightbox(src, title = 'Shared Image') {
      if (!src) return;
      const modal = document.getElementById('image-viewer-modal');
      const img = document.getElementById('image-viewer-img');
      const titleEl = document.getElementById('image-viewer-title');
      const dl = document.getElementById('image-viewer-download');
      const zoomBtn = document.getElementById('image-viewer-zoom-btn');
      if (!modal || !img) return;
      isImageViewerZoomed = false;
      img.src = src;
      img.style.transform = 'scale(1)';
      img.classList.remove('cursor-zoom-out');
      img.classList.add('cursor-zoom-in');
      if (zoomBtn) zoomBtn.textContent = 'Zoom 1.75×';
      if (titleEl) titleEl.textContent = title || 'Image Preview';
      if (dl) {
        dl.href = src;
        const safeName = String(title || 'windface-image')
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '-')
          .replace(/^-+|-+$/g, '');
        dl.setAttribute('download', (safeName || 'windface-image') + '.png');
      }
      modal.classList.remove('hidden');
    }

    function closeImageLightbox() {
      const modal = document.getElementById('image-viewer-modal');
      if (modal) modal.classList.add('hidden');
      isImageViewerZoomed = false;
    }

    function handleImageViewerBackdropClick(e) {
      if (e && (e.target.id === 'image-viewer-modal' || e.target.id === 'image-viewer-stage')) {
        closeImageLightbox();
      }
    }

    function toggleImageViewerZoom(e) {
      if (e) e.stopPropagation();
      const img = document.getElementById('image-viewer-img');
      const zoomBtn = document.getElementById('image-viewer-zoom-btn');
      if (!img) return;
      isImageViewerZoomed = !isImageViewerZoomed;
      if (isImageViewerZoomed) {
        img.style.transform = 'scale(1.75)';
        img.classList.remove('cursor-zoom-in');
        img.classList.add('cursor-zoom-out');
        if (zoomBtn) zoomBtn.textContent = 'Reset 1×';
      } else {
        img.style.transform = 'scale(1)';
        img.classList.remove('cursor-zoom-out');
        img.classList.add('cursor-zoom-in');
        if (zoomBtn) zoomBtn.textContent = 'Zoom 1.75×';
      }
    }

    function getStepBadgeStyle(badge) {
      const b = String(badge || 'Step').toLowerCase();
      if (b.includes('plan') || b.includes('reason') || b.includes('thought') || b.includes('thinking')) {
        return 'bg-violet-50 text-violet-700 border-violet-200/90';
      }
      if (b.includes('nav') || b.includes('open') || b.includes('visit') || b.includes('website')) {
        return 'bg-sky-50 text-sky-700 border-sky-200/90';
      }
      if (b.includes('click') || b.includes('press') || b.includes('key') || b.includes('select') || b.includes('tap')) {
        return 'bg-amber-50 text-amber-800 border-amber-200/90';
      }
      if (b.includes('type') || b.includes('input') || b.includes('enter') || b.includes('write') || b.includes('search')) {
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/90';
      }
      if (b.includes('capture') || b.includes('screen') || b.includes('image') || b.includes('qr') || b.includes('photo')) {
        return 'bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]';
      }
      if (b.includes('result') || b.includes('done') || b.includes('verified') || b.includes('finish') || b.includes('complete')) {
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
      }
      return 'bg-zinc-100 text-zinc-700 border-zinc-200/90';
    }

    function friendlySiteNameFromUrl(rawUrl) {
      const s = String(rawUrl || '').trim();
      if (!s) return '';
      try {
        const u = new URL(s.startsWith('http') ? s : 'https://' + s);
        const host = u.hostname.replace(/^www\\./i, '');
        return host || s;
      } catch {
        return s.replace(/^https?:\\/\\/(www\\.)?/i, '').split('/')[0] || '';
      }
    }

    function friendlyElementNameFromSelector(rawSelector) {
      const sel = String(rawSelector || '').trim();
      if (!sel) return 'an item on the page';

      // Extract quoted label inside has-text(...) or text=... or aria-label=... or placeholder=...
      const textMatch =
        sel.match(/(?:has-text\\(["']|text=["']?)([^"')]+)/i) ||
        sel.match(/(?:aria-label|placeholder|title|alt|name)\\s*\\*?=\\s*["']([^"']+)["']/i);
      if (textMatch && textMatch[1]) {
        const cleanLabel = textMatch[1].trim().replace(/\\s+/g, ' ').slice(0, 44);
        if (cleanLabel) return '"' + cleanLabel + '"';
      }

      const lower = sel.toLowerCase();
      if (lower.includes('search')) return 'the search box';
      if (lower.includes('login') || lower.includes('sign-in') || lower.includes('signin')) return 'the sign-in button';
      if (lower.includes('phone') || lower.includes('mobile') || lower.includes('tel')) return 'the phone number box';
      if (lower.includes('otp') || lower.includes('pin') || lower.includes('code')) return 'the verification code box';
      if (lower.includes('cart') || lower.includes('bag') || lower.includes('basket')) return 'the shopping cart button';
      if (lower.includes('checkout') || lower.includes('pay') || lower.includes('proceed')) return 'the checkout button';
      if (lower.includes('address') || lower.includes('location')) return 'the delivery address option';
      if (lower.includes('close') || lower.includes('dismiss') || lower.includes('cancel') || lower.includes('modal')) return 'the pop-up close button';
      if (lower.includes('submit') || lower.includes('continue') || lower.includes('next')) return 'the continue button';
      if (lower.includes('input') || lower.includes('textarea')) return 'the text box';
      if (lower.includes('button') || lower.includes('btn') || lower.startsWith('a')) return 'a button on the page';

      // If it's a clean human word without CSS punctuation, keep it
      if (/^[a-zA-Z0-9\\s"'_-]{2,36}$/.test(sel) && !/[.#>[\\]:()]/.test(sel)) {
        return '"' + sel + '"';
      }
      return 'an item on the page';
    }

    function humanizePlainStepBadge(rawBadge, toolName) {
      const b = String(rawBadge || '').toLowerCase();
      const t = String(toolName || '').toLowerCase();
      if (b.includes('plan') || t === 'reasoning') return 'Thinking';
      if (b.includes('intent') || t === 'agent_status') return 'Update';
      if (b.includes('nav') || t.includes('navigate')) return 'Opened Website';
      if (b.includes('click') || t.includes('click')) return 'Clicked';
      if (b.includes('type') || t.includes('type')) return 'Typed Text';
      if (b.includes('key') || t.includes('press_key')) return 'Pressed Key';
      if (b.includes('wait') || t.includes('wait')) return 'Waited';
      if (b.includes('scroll') || t.includes('scroll')) return 'Scrolled Page';
      if (b.includes('script') || t.includes('eval')) return 'Page Action';
      if (b.includes('inspect') || t.includes('get_content')) return 'Read Page';
      if (b.includes('capture') || t.includes('screenshot') || t.includes('image')) return 'Took Screenshot';
      if (b.includes('qr')) return 'Payment QR';
      if (b.includes('prompt') || t.includes('ask_user')) return 'Asked You';
      if (b.includes('summary') || b.includes('result') || t.includes('finish')) return 'Completed';
      if (b.includes('live')) return 'Working Now';
      return 'Step';
    }

    function humanizePlainStepDetail(st) {
      if (!st) return '';
      const rawDetail = String(st.detail || '').trim();
      const rawOutput = String(st.output || '').trim();
      const titleLower = String(st.title || '').toLowerCase();
      const tool = String(st.toolName || '').toLowerCase();

      // Extract friendly page title if present in tool output
      const titleMatch = rawOutput.match(/Title:\\s*([^\\n|]+)/i) || rawOutput.match(/\\[Page Title\\]:\\s*([^\\n|]+)/i);
      const pageTitle = titleMatch && titleMatch[1] ? titleMatch[1].trim().slice(0, 70) : '';

      if (tool.includes('navigate')) {
        const site = friendlySiteNameFromUrl(rawDetail);
        if (pageTitle && site && !pageTitle.toLowerCase().includes(site.toLowerCase())) {
          return 'Opened ' + site + ' — "' + pageTitle + '"';
        }
        if (pageTitle) {
          return 'Page loaded: "' + pageTitle + '"';
        }
        if (site && !titleLower.includes(site.toLowerCase())) {
          return 'Visited website: ' + site;
        }
        return 'The website opened and loaded on screen.';
      }

      if (tool.includes('click')) {
        if (/❌|error|failed|timeout/i.test(rawOutput)) {
          return 'Tried clicking this option, then adjusted to another spot on the page.';
        }
        const target = friendlyElementNameFromSelector(rawDetail);
        if (target && target !== 'an item on the page' && !titleLower.includes(target.toLowerCase().replace(/"/g, ''))) {
          return 'Selected ' + target + ' on the page.';
        }
        return 'Selected this option on the screen to move forward.';
      }

      if (tool.includes('type')) {
        const target = friendlyElementNameFromSelector(rawDetail);
        const pressedEnter = /press enter/i.test(rawDetail);
        if (target && target !== 'an item on the page') {
          return 'Entered the information into ' + target + (pressedEnter ? ' and submitted it.' : '.');
        }
        return pressedEnter
          ? 'Typed the text into the box and pressed Enter.'
          : 'Typed the required information into the box.';
      }

      if (tool.includes('press_key')) {
        return 'Pressed the key on the keyboard to continue.';
      }

      if (tool.includes('wait')) {
        return 'Gave the website a moment to finish loading everything.';
      }

      if (tool.includes('scroll')) {
        return 'Moved down the page to see more items and options.';
      }

      if (tool.includes('eval')) {
        return 'Interacted directly with the page controls so the next screen could open.';
      }

      if (tool.includes('get_content')) {
        if (pageTitle) {
          return 'Checked what is currently visible on "' + pageTitle + '".';
        }
        return 'Looked over the text and buttons currently visible on the page.';
      }

      if (tool.includes('screenshot') || tool.includes('send_sandbox_image')) {
        return 'Took a clear picture of the screen and shared it in the chat.';
      }

      if (tool.includes('qr')) {
        return 'Located the payment QR code on the checkout screen for you to scan.';
      }

      if (tool.includes('register_website_login')) {
        return 'Saved your login status in the Control Center so you stay signed in.';
      }

      if (tool.includes('composio')) {
        return 'Checked your connected apps to help complete your request.';
      }

      if (tool.includes('run_bash')) {
        return 'Ran a quick background helper task on the computer.';
      }

      // If detail is a clean URL, format it nicely
      if (/^https?:\\/\\//i.test(rawDetail)) {
        const site = friendlySiteNameFromUrl(rawDetail);
        if (site && !titleLower.includes(site.toLowerCase())) {
          return 'On website: ' + site;
        }
      }

      return '';
    }

    function renderInspectorDrawerContent(groupId) {
      const entry = stepGroupsRegistry.get(groupId);
      const bodyEl = document.getElementById('steps-inspector-body');
      const titleEl = document.getElementById('steps-inspector-title');
      const subEl = document.getElementById('steps-inspector-subtitle');
      if (!bodyEl) return;
      if (!entry || !Array.isArray(entry.steps) || entry.steps.length === 0) {
        bodyEl.innerHTML = \`
          <div class="p-6 text-center text-xs text-zinc-500">No steps were needed for this reply.</div>
        \`;
        return;
      }

      const steps = entry.steps;
      const meta = entry.meta || {};
      if (titleEl) {
        titleEl.textContent = meta.isLive ? 'What Windface Is Doing Right Now' : \`What Windface Did (\${steps.length} \${steps.length === 1 ? 'Step' : 'Steps'})\`;
      }
      if (subEl) {
        subEl.textContent = 'Summary of each step';
      }

      const summaryBannerHtml = \`
        <div class="rounded-2xl bg-white border border-zinc-200/90 px-4 py-3 shadow-2xs flex items-center gap-3">
          <div class="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 6 9 17l-5-5"/>
            </svg>
          </div>
          <div class="min-w-0">
            <div class="text-xs font-semibold text-zinc-900">
              \${meta.isLive ? 'Windface is working on your request step by step' : \`Completed \${steps.length} \${steps.length === 1 ? 'step' : 'steps'} for your request\`}
            </div>
            <div class="text-[11px] text-zinc-500">
              \${meta.isLive ? 'Live progress of current browser actions.' : 'A clear overview of the actions taken.'}
            </div>
          </div>
        </div>
      \`;

      const stepsHtml = steps
        .map((rawStep, idx) => {
          const st =
            typeof rawStep === 'string'
              ? { title: rawStep, badge: 'Step', detail: '', output: '', reasoning: '' }
              : rawStep;
          const plainBadge = humanizePlainStepBadge(st.badge, st.toolName);
          const badgeStyle = getStepBadgeStyle(plainBadge);
          const plainExplanation = humanizePlainStepDetail(st);
          const isFailedStep = /❌|failed|could not/i.test(String(st.output || ''));

          return \`
            <div class="relative rounded-2xl bg-white border border-zinc-200/90 p-4 shadow-2xs space-y-2 transition-all hover:border-zinc-300">
              <div class="flex items-center justify-between gap-2.5">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-5 h-5 rounded-full bg-zinc-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">\${idx + 1}</span>
                  <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border \${badgeStyle} shrink-0">\${escapeHtml(plainBadge)}</span>
                </div>
                <span class="inline-flex items-center gap-1 text-[11px] font-medium \${isFailedStep ? 'text-amber-600' : 'text-emerald-600'} shrink-0">
                  <span class="w-1.5 h-1.5 rounded-full \${isFailedStep ? 'bg-amber-500' : 'bg-emerald-500'}"></span>
                  <span>\${meta.isLive && idx === steps.length - 1 ? 'In progress' : isFailedStep ? 'Adjusted' : 'Done'}</span>
                </span>
              </div>

              <div class="text-[13px] sm:text-sm font-semibold text-zinc-900 leading-snug break-words">
                \${escapeHtml(st.title || 'Completed a step')}
              </div>

              \${
                plainExplanation
                  ? \`<p class="text-xs text-zinc-600 leading-relaxed break-words">\${escapeHtml(plainExplanation)}</p>\`
                  : ''
              }

              \${
                st.reasoning
                  ? \`<details class="group pt-1">
                      <summary class="text-xs font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer select-none inline-flex items-center gap-1">
                        <span>See why Windface did this</span>
                        <svg class="w-3.5 h-3.5 transition-transform group-open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                      </summary>
                      <div class="mt-2 p-3 rounded-xl bg-zinc-50 border border-zinc-200/70 text-xs text-zinc-600 whitespace-pre-wrap break-words leading-relaxed">\${escapeHtml(st.reasoning)}</div>
                    </details>\`
                  : ''
              }
            </div>
          \`;
        })
        .join('');

      const imagesHtml =
        Array.isArray(meta.images) && meta.images.length > 0
          ? \`
            <div class="pt-2 space-y-2">
              <div class="text-xs font-bold text-zinc-600 px-1">Screen Snapshots (\${meta.images.length})</div>
              \${meta.images
                .map(
                  (imgObj, iIdx) => \`
                  <div
                    onclick="openImageLightbox('\${escapeHtml(imgObj.url)}', '\${escapeHtml(imgObj.caption || imgObj.name || 'Screen Snapshot')}')"
                    class="group relative rounded-2xl overflow-hidden border border-zinc-200/90 bg-white shadow-2xs cursor-pointer"
                  >
                    <img src="\${escapeHtml(imgObj.url)}" alt="Screen Snapshot \${iIdx + 1}" class="w-full max-h-56 object-contain bg-zinc-50 group-hover:scale-[1.01] transition-transform" />
                    <div class="px-3 py-2 flex items-center justify-between bg-white border-t border-zinc-100 text-xs text-zinc-700">
                      <span class="truncate font-medium">\${escapeHtml(imgObj.caption || imgObj.name || 'Screen Snapshot')}</span>
                      <span class="text-[11px] font-semibold text-[#E60076] shrink-0">View Fullscreen ↗</span>
                    </div>
                  </div>
                \`
                )
                .join('')}
            </div>
          \`
          : '';

      bodyEl.innerHTML = summaryBannerHtml + stepsHtml + imagesHtml;
    }

    function openStepsInspectorDrawer(groupId) {
      activeInspectorGroupId = groupId;
      const drawer = document.getElementById('steps-inspector-drawer');
      if (!drawer) return;
      renderInspectorDrawerContent(groupId);
      drawer.classList.remove('hidden');
      if (lastChatDataSnapshot) {
        renderChatMessages(
          lastChatDataSnapshot.messages,
          lastChatDataSnapshot.richEvents,
          lastChatDataSnapshot.pendingUserMessage,
          lastChatDataSnapshot.liveStepLogs,
          lastChatDataSnapshot.isRunning,
          false
        );
      }
    }

    function closeStepsInspectorDrawer() {
      activeInspectorGroupId = null;
      const drawer = document.getElementById('steps-inspector-drawer');
      if (drawer) drawer.classList.add('hidden');
      if (lastChatDataSnapshot) {
        renderChatMessages(
          lastChatDataSnapshot.messages,
          lastChatDataSnapshot.richEvents,
          lastChatDataSnapshot.pendingUserMessage,
          lastChatDataSnapshot.liveStepLogs,
          lastChatDataSnapshot.isRunning,
          false
        );
      }
    }

    function toggleInlineStepGroup(groupId, ev) {
      if (ev) ev.stopPropagation();
      if (expandedStepGroups.has(groupId)) {
        expandedStepGroups.delete(groupId);
      } else {
        expandedStepGroups.add(groupId);
      }
      if (lastChatDataSnapshot) {
        renderChatMessages(
          lastChatDataSnapshot.messages,
          lastChatDataSnapshot.richEvents,
          lastChatDataSnapshot.pendingUserMessage,
          lastChatDataSnapshot.liveStepLogs,
          lastChatDataSnapshot.isRunning,
          false
        );
      }
    }

    function humanizeBatchSubStep(sub, index) {
      if (!sub || typeof sub !== 'object') {
        return {
          badge: 'Step',
          title: 'Completed step #' + (index + 1) + ' on the page',
          detail: '',
          toolName: 'browser_batch_actions',
        };
      }
      const act = String(sub.action || '').toLowerCase();
      if (act === 'navigate') {
        const rawUrl = String(sub.url || '').trim();
        const host = friendlySiteNameFromUrl(rawUrl);
        return {
          badge: 'Opened Website',
          title: host ? 'Opened ' + host : 'Opened the website',
          detail: rawUrl,
          toolName: 'navigate',
        };
      }
      if (act === 'click') {
        const sel = String(sub.selector || '').trim();
        const friendlyTarget = friendlyElementNameFromSelector(sel);
        return {
          badge: 'Clicked',
          title: 'Clicked on ' + friendlyTarget,
          detail: sel,
          toolName: 'click',
        };
      }
      if (act === 'type') {
        const sel = String(sub.selector || '').trim();
        const txt = String(sub.text || '').trim();
        const isSensitive = /password|otp|pin|secret/i.test(sel);
        const friendlyTarget = friendlyElementNameFromSelector(sel);
        return {
          badge: 'Typed Text',
          title: isSensitive
            ? 'Entered your security code into ' + friendlyTarget
            : txt
            ? 'Typed "' + txt.slice(0, 36) + '"' + (friendlyTarget !== 'an item on the page' ? ' into ' + friendlyTarget : '')
            : 'Filled in ' + friendlyTarget,
          detail: sel + (sub.pressEnter ? ' (Press Enter)' : ''),
          toolName: 'type',
        };
      }
      if (act === 'press_key') {
        const keyName = String(sub.key || 'Enter');
        return {
          badge: 'Pressed Key',
          title: 'Pressed the ' + keyName + ' key',
          detail: keyName,
          toolName: 'press_key',
        };
      }
      if (act === 'wait') {
        const ms = Number(sub.ms || 1000);
        const secText = ms >= 1000 ? (ms / 1000).toFixed(1).replace(/\\.0$/, '') + ' seconds' : 'a moment';
        return {
          badge: 'Waited',
          title: 'Waited ' + secText + ' for the page to load',
          detail: ms + 'ms',
          toolName: 'wait',
        };
      }
      if (act === 'scroll') {
        const dir = String(sub.direction || 'down').toLowerCase();
        return {
          badge: 'Scrolled Page',
          title: 'Scrolled ' + dir + ' the page to see more content',
          detail: dir,
          toolName: 'scroll',
        };
      }
      if (act === 'eval') {
        return {
          badge: 'Page Action',
          title: 'Updated or selected an option on the page',
          detail: '',
          toolName: 'eval',
        };
      }
      return {
        badge: 'Step',
        title: 'Interacted with the page',
        detail: String(sub.url || ''),
        toolName: act || 'step',
      };
    }

    function humanizeToolCall(toolName, args, accompanyingText, totalToolsInTurn = 1) {
      if (toolName === 'browser_navigate') {
        const rawUrl = String(args?.url || '').trim();
        try {
          const u = new URL(rawUrl.startsWith('http') ? rawUrl : 'https://' + rawUrl);
          const host = u.hostname.replace(/^www\\./, '');
          const q = u.searchParams.get('q') || u.searchParams.get('k');
          if (q) return 'Searched ' + host + ' for "' + q + '"';
          return 'Opened ' + host;
        } catch {
          return rawUrl ? 'Opened ' + friendlySiteNameFromUrl(rawUrl) : 'Opened the website';
        }
      }
      if (toolName === 'browser_batch_actions') {
        const steps = Array.isArray(args?.steps) ? args.steps : [];
        const navStep = steps.find((s) => s && s.action === 'navigate' && s.url);
        if (navStep && navStep.url) {
          const host = friendlySiteNameFromUrl(navStep.url);
          if (host) {
            return 'Opened ' + host + ' and completed ' + steps.length + ' steps';
          }
        }
        return steps.length > 0
          ? 'Completed ' + steps.length + ' quick steps on the page'
          : 'Completed a set of steps on the page';
      }
      if (toolName === 'browser_checkout_and_extract_qr') {
        return 'Went to checkout and grabbed your payment QR code';
      }
      if (toolName === 'browser_click') {
        const sel = String(args?.selector || '');
        return 'Clicked on ' + friendlyElementNameFromSelector(sel);
      }
      if (toolName === 'browser_type' || toolName === 'type_text') {
        const typed = String(args?.text || '').trim();
        const target = friendlyElementNameFromSelector(args?.selector || '');
        if (typed && typed.length <= 28 && !/password|otp|pin|secret/i.test(String(args?.selector || ''))) {
          return 'Typed "' + typed + '"' + (target !== 'an item on the page' ? ' into ' + target : '');
        }
        return 'Filled in ' + (target !== 'an item on the page' ? target : 'the text box');
      }
      if (toolName === 'browser_press_key' || toolName === 'press_key') {
        return 'Pressed the ' + String(args?.key || 'Enter') + ' key';
      }
      if (toolName === 'browser_scroll') {
        return 'Scrolled ' + (args?.direction || 'down') + ' to see more of the page';
      }
      if (toolName === 'browser_get_content') {
        return 'Read the page to check what is on screen';
      }
      if (toolName === 'browser_extract_qr_code') {
        return 'Scanned the page for the payment QR code';
      }
      if (toolName === 'browser_screenshot') {
        return 'Took a picture of the current web page';
      }
      if (toolName === 'desktop_screenshot') {
        return 'Took a picture of the computer screen';
      }
      if (toolName === 'send_sandbox_image') {
        return 'Shared the picture in your chat';
      }
      if (toolName === 'ask_user') {
        const q = String(args?.question || '').trim();
        return q ? 'Asked you: "' + q.slice(0, 70) + '"' : 'Paused to ask you a quick question';
      }
      if (toolName === 'browser_eval') {
        return 'Updated or selected an option on the page';
      }
      if (toolName === 'register_website_login') {
        const label = args?.siteName || args?.domain || 'the website';
        return 'Saved your ' + label + ' sign-in to the Control Center';
      }
      if (toolName === 'composio_list_connected_apps') {
        return 'Checked which of your apps are connected';
      }
      if (toolName === 'composio_search_actions') {
        const target = args?.appId || args?.query || 'your connected apps';
        return 'Looked up available actions for ' + target;
      }
      if (toolName === 'composio_execute_action') {
        const slug = String(args?.actionSlug || 'action').replace(/_/g, ' ').toLowerCase();
        return 'Ran "' + slug + '" in your connected app';
      }
      if (toolName === 'run_bash') {
        return 'Ran a quick background helper task';
      }
      return 'Worked on ' + String(toolName || 'a step').replace(/_/g, ' ');
    }

    function parseToolResultPayload(rawOutput) {
      const rawVal =
        typeof rawOutput === 'string'
          ? rawOutput
          : rawOutput && typeof rawOutput.value === 'string'
          ? rawOutput.value
          : '';
      if (!rawVal) return { cleanText: '', rawText: '', browserUrl: '', stepLines: {} };
      let browserUrl = '';
      const urlMatch = rawVal.match(/\\[Current Browser URL\\]:\\s*([^\\n\\r]+)/i);
      if (urlMatch && urlMatch[1]) {
        browserUrl = urlMatch[1].trim();
      }
      const lines = rawVal
        .split('\\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('[Current Browser') && !l.startsWith('[Browser State]'));

      const stepLines = {};
      for (const ln of lines) {
        const m = ln.match(/^[✅❌⚠️]?\\s*Step\\s+(\\d+)\\s*\\([^)]*\\):\\s*(.+)$/i);
        if (m && m[1]) {
          stepLines[Number(m[1])] = ln;
        }
      }
      return {
        cleanText: lines.slice(0, 6).join('\\n'),
        rawText: rawVal,
        browserUrl,
        stepLines,
      };
    }

    const askUserDraftInputByCard = {};
    const askUserMultiSelectByCard = {};
    let latestPendingAskUser = null;

    function normalizeClientAskUserPrompt(rawPrompt, fallbackQuestion = '', contextHint = '') {
      const src = rawPrompt && typeof rawPrompt === 'object' ? rawPrompt : {};
      const cleanQuestion = String(src.question || fallbackQuestion || '')
        .replace(/^❓\\s*/, '')
        .trim();
      if (!cleanQuestion) return null;

      const rawOpts = Array.isArray(src.options) ? src.options : [];
      const seen = new Set();
      const dedupedOptions = [];
      for (const item of rawOpts) {
        const clean = String(item || '').trim().replace(/\\s+/g, ' ');
        if (!clean || clean.length > 90) continue;
        const key = clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        dedupedOptions.push(clean);
        if (dedupedOptions.length >= 6) break;
      }

      const lowerQ = cleanQuestion.toLowerCase();
      const combinedCheckText = (cleanQuestion + '\\n' + String(contextHint || '')).toLowerCase();
      let contextTitle = String(src.contextTitle || '').trim();
      let customInputPlaceholder = String(src.customInputPlaceholder || '').trim();

      const isFinalCodConfirmation =
        ((lowerQ.includes('confirm') || lowerQ.includes('place the order') || lowerQ.includes('proceed with cash on delivery')) &&
          (lowerQ.includes('cash on delivery') || /\\bcod\\b/i.test(cleanQuestion)) &&
          !/upi\\s+or\\s+cash\\s+on\\s+delivery|select.*payment|choose.*payment|how\\s+would\\s+you\\s+like\\s+to\\s+pay|which\\s+payment/i.test(
            cleanQuestion
          )) ||
        /confirm\\s+cod/i.test(contextTitle);

      const isPaymentMethodSelection =
        !isFinalCodConfirmation &&
        (/payment\\s+method|select\\s+payment|choose\\s+payment|how\\s+would\\s+you\\s+like\\s+to\\s+pay|how\\s+do\\s+you\\s+want\\s+to\\s+pay|upi\\s+or\\s+cash\\s+on\\s+delivery|upi\\s+or\\s+cod|payment\\s+page|payment\\s+option/i.test(
          cleanQuestion
        ) ||
          /payment\\s+method|select\\s+payment|payment\\s+option/i.test(contextTitle) ||
          (dedupedOptions.length >= 1 &&
            (dedupedOptions.some((o) => /^upi$/i.test(String(o || '').trim())) ||
              dedupedOptions.some((o) => /^(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)$/i.test(String(o || '').trim()))) &&
            !dedupedOptions.some((o) => /yes,\\s*confirm|switch\\s+to\\s+upi/i.test(o))));

      if (isPaymentMethodSelection) {
        // PAYMENT PAGE AVAILABILITY RULE:
        // Show both "UPI" and "Cash on Delivery" ONLY if both exist/are verified available; otherwise show whichever single option is possible or preserve decision options
        const mentionsCodUnavailable =
          /\\b(?:only\\s+upi\\b|lacks\\s+["']?(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)|no\\s+["']?(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)|(?:does\\s+not|doesn't)\\s+(?:allow|support|have|offer)\\s+["']?(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)|(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)\\s+(?:is\\s+)?(?:not\\s+available|unavailable|disabled|not\\s+supported|not\\s+eligible|not\\s+applicable|missing|does\\s+not\\s+exist|doesn't\\s+exist)|recharge|prepaid|postpaid|jio\\.com|myjio|\\bjio\\b|airtel|easebuzz|irctc|train\\s*ticket|dth|fastag|bill\\s*pay)\\b/i.test(
            combinedCheckText
          );
        const mentionsUpiUnavailable =
          /\\b(?:only\\s+(?:cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery)\\b|upi\\s+(?:is\\s+)?(?:not\\s+available|unavailable|disabled|not\\s+supported))\\b/i.test(
            combinedCheckText
          );
        const hasUpiOption = dedupedOptions.some(
          (o) => /\\bupi\\b|\\bqr\\b/i.test(o) && !/\\b(?:not\\s+available|unavailable|disabled)\\b/i.test(o)
        );
        const hasCodOption =
          !mentionsCodUnavailable &&
          dedupedOptions.some(
            (o) =>
              /cash\\s+on\\s+delivery|\\bcod\\b|pay\\s+on\\s+delivery/i.test(o) &&
              !/\\b(?:not\\s+available|unavailable|disabled)\\b/i.test(o)
          );
        const nonPaymentDecisionOptions = dedupedOptions.filter(
          (o) =>
            !/\\b(?:upi|qr|cash\\s+on\\s+delivery|cod|pay\\s+on\\s+delivery|credit\\s*card|debit\\s*card|card|net\\s*banking|netbanking|wallet|emi|pay\\s*later|simpl|lazypay)\\b/i.test(
              o
            )
        );

        let nextPayOpts = [];
        if (mentionsCodUnavailable && !mentionsUpiUnavailable) {
          nextPayOpts = ['UPI', ...nonPaymentDecisionOptions].slice(0, 6);
        } else if (mentionsUpiUnavailable && !mentionsCodUnavailable) {
          nextPayOpts = ['Cash on Delivery', ...nonPaymentDecisionOptions].slice(0, 6);
        } else if (hasUpiOption && hasCodOption) {
          nextPayOpts = ['UPI', 'Cash on Delivery'];
        } else if (hasUpiOption && !hasCodOption) {
          nextPayOpts = ['UPI', ...nonPaymentDecisionOptions].slice(0, 6);
        } else if (hasCodOption && !hasUpiOption) {
          nextPayOpts = ['Cash on Delivery', ...nonPaymentDecisionOptions].slice(0, 6);
        } else if (nonPaymentDecisionOptions.length > 0) {
          nextPayOpts = nonPaymentDecisionOptions.slice(0, 6);
        } else if (/\\bupi\\b/i.test(cleanQuestion)) {
          nextPayOpts = ['UPI'];
        } else {
          nextPayOpts = [];
        }
        dedupedOptions.length = 0;
        dedupedOptions.push(...nextPayOpts);

        if (!contextTitle || /^agent\\s+question$/i.test(contextTitle)) {
          contextTitle = 'Payment Method';
        }
        if (!customInputPlaceholder) {
          customInputPlaceholder = 'Or type a note...';
        }
      } else if (dedupedOptions.length === 0) {
        const lines = cleanQuestion.split(/\\n+/);
        for (const line of lines) {
          const m = line.match(/^(?:[-*•]|\\d+[.)])\\s+(.{2,65})$/);
          if (m) {
            const candidate = m[1].trim().replace(/[.;,]$/, '');
            const key = candidate.toLowerCase();
            if (candidate && !seen.has(key)) {
              seen.add(key);
              dedupedOptions.push(candidate);
              if (dedupedOptions.length >= 5) break;
            }
          }
        }
      }

      if (dedupedOptions.length === 0 && isFinalCodConfirmation) {
        dedupedOptions.push(
          'Yes, confirm Cash on Delivery',
          'Switch to UPI / Online Payment',
          'Cancel order'
        );
      }

      if (!contextTitle || /^agent\\s+question$/i.test(contextTitle) || /^choose\\s+an\\s+option/i.test(contextTitle)) {
        if (lowerQ.includes('cash on delivery') || /\\bcod\\b/i.test(cleanQuestion)) {
          contextTitle = 'Confirm Order';
        } else if (lowerQ.includes('otp') || lowerQ.includes('verification code')) {
          contextTitle = 'Verification Code';
        } else if (lowerQ.includes('address') || lowerQ.includes('delivery')) {
          contextTitle = 'Delivery Details';
        } else {
          contextTitle = 'Quick Question';
        }
      }

      if (!customInputPlaceholder) {
        if (lowerQ.includes('otp') || lowerQ.includes('verification code')) {
          customInputPlaceholder = 'Enter verification code...';
        } else if (lowerQ.includes('phone') || lowerQ.includes('mobile')) {
          customInputPlaceholder = 'Enter phone number...';
        } else if (lowerQ.includes('address') || lowerQ.includes('pincode')) {
          customInputPlaceholder = 'Enter address or pincode...';
        } else {
          customInputPlaceholder = 'Or type your own answer...';
        }
      }

      return {
        id: String(src.id || ''),
        question: cleanQuestion,
        options: dedupedOptions,
        allowMultiple: Boolean(src.allowMultiple),
        customInputPlaceholder,
        contextTitle,
      };
    }

    function stripInternalNudgeDirectiveForChat(str) {
      const s = String(str || '').trim();
      if (!/^\\[NUDGES MODE/i.test(s)) return s;
      const withoutPrefix = s.replace(/^\\[NUDGES MODE[^\\]]*\\]:\\s*/i, '');
      const withoutTrailingNote = withoutPrefix
        .replace(/\\s*\\(Note:\\s*[\\s\\S]*$/i, '')
        .trim();
      if (!withoutTrailingNote) return s;
      return /^\\/(?:nudge|kairos)(?:\\s+|$)/i.test(withoutTrailingNote)
        ? withoutTrailingNote
        : '/nudge ' + withoutTrailingNote;
    }

    function parseMessageForChat(content, toolResultByCallId = new Map()) {
      if (typeof content === 'string') {
        const trimmed = stripInternalNudgeDirectiveForChat(content.trim());
        if (/^\\[Action:\\s*([a-z0-9_]+)\\]$/i.test(trimmed)) {
          const m = trimmed.match(/^\\[Action:\\s*([a-z0-9_]+)\\]$/i);
          const title = humanizeToolCall(m[1], {}, '', 1);
          return {
            text: '',
            steps: [title],
            richSteps: [{ badge: 'Step', title, detail: '', output: '', toolName: m[1] }],
            imageUrl: '',
            imageName: '',
            assistantImages: [],
            hasScreenshotTool: /screenshot/i.test(m[1]),
            askUserPrompt: null,
          };
        }
        if (trimmed === 'Captured and sent the requested browser screenshot.') {
          return {
            text: 'Here is a fresh look at the page for you!',
            steps: [],
            richSteps: [],
            imageUrl: '',
            imageName: '',
            assistantImages: [],
            hasScreenshotTool: true,
            askUserPrompt: null,
          };
        }
        const stringAskPrompt = trimmed.startsWith('❓')
          ? normalizeClientAskUserPrompt({}, trimmed)
          : null;
        return {
          text: trimmed,
          steps: [],
          richSteps: [],
          imageUrl: '',
          imageName: '',
          assistantImages: [],
          hasScreenshotTool: false,
          askUserPrompt: stringAskPrompt,
        };
      }

      if (Array.isArray(content)) {
        const textParts = [];
        const reasoningParts = [];
        const richSteps = [];
        let finishSummary = '';
        let imageUrl = '';
        let imageName = '';
        const assistantImages = [];
        const assistantFiles = [];
        const assistantUpiCards = [];
        let hasScreenshotTool = false;
        let hasFinishTool = false;
        let askUserPrompt = null;

        for (const item of content) {
          if (!item) continue;
          if (item.type === 'reasoning' && item.text) {
            const r = String(item.text).trim();
            if (r) reasoningParts.push(r);
          } else if (item.type === 'text' && item.text) {
            const t = stripInternalNudgeDirectiveForChat(String(item.text).trim());
            if (t && !t.startsWith('[Current Browser') && !t.startsWith('[Browser State]')) {
              textParts.push(t);
            }
          } else if (item.type === 'ask_user_prompt' && item.question) {
            askUserPrompt = normalizeClientAskUserPrompt(item, item.question);
          } else if ((item.type === 'user_image' || item.type === 'image') && (item.dataUrl || item.image)) {
            imageUrl = String(item.dataUrl || item.image);
            imageName = String(item.fileName || 'Shared Image');
          } else if (item.type === 'assistant_image' && item.dataUrl) {
            assistantImages.push({
              url: String(item.dataUrl),
              caption: String(item.caption || ''),
              name: String(item.fileName || 'Captured Screenshot'),
            });
            if (item.askUserPrompt && item.askUserPrompt.question) {
              askUserPrompt = normalizeClientAskUserPrompt(item.askUserPrompt, item.askUserPrompt.question);
            } else if (!askUserPrompt && String(item.caption || '').trim().startsWith('❓')) {
              askUserPrompt = normalizeClientAskUserPrompt({}, String(item.caption || '').trim());
            }
          } else if (item.type === 'assistant_upi_qr' && (item.imageDataUrl || item.payUrl || item.upiUri)) {
            assistantUpiCards.push({
              id: String(item.id || ''),
              type: 'upi_qr',
              imageDataUrl: String(item.imageDataUrl || ''),
              caption: String(item.caption || ''),
              upiUri: String(item.upiUri || ''),
              payUrl: String(item.payUrl || ''),
              gpayUrl: String(item.gpayUrl || ''),
              phonepeUrl: String(item.phonepeUrl || ''),
              paytmUrl: String(item.paytmUrl || ''),
              payeeName: String(item.payeeName || ''),
              payeeVpa: String(item.payeeVpa || ''),
              amount: String(item.amount || ''),
            });
          } else if ((item.type === 'assistant_file' || item.type === 'file') && (item.dataUrl || item.url)) {
            const rawName = String(item.fileName || item.name || 'document.dat');
            const ext = rawName.split('.').pop()?.toLowerCase() || '';
            let fType = String(item.fileType || '').toLowerCase();
            if (!fType) {
              if (ext === 'pdf') fType = 'pdf';
              else if (/^(?:mp3|wav|ogg|m4a|aac|flac)$/.test(ext)) fType = 'audio';
              else if (/^(?:mp4|webm|mov|mkv)$/.test(ext)) fType = 'video';
              else if (/^(?:zip|tar|gz|rar|7z)$/.test(ext)) fType = 'archive';
              else if (/^(?:csv|xls|xlsx|tsv)$/.test(ext)) fType = 'sheet';
              else if (/^(?:doc|docx|txt|md|rtf)$/.test(ext)) fType = 'doc';
              else fType = 'file';
            }
            assistantFiles.push({
              url: String(item.dataUrl || item.url),
              name: rawName,
              size: String(item.fileSize || item.size || ''),
              fileType: fType,
              mimeType: String(item.mimeType || ''),
              caption: String(item.caption || ''),
            });
          }
        }

        const combinedText = textParts.join('\\n').trim();
        const combinedReasoning = reasoningParts.join('\\n').trim();
        const nonFinishToolCalls = content.filter((it) => it && it.type === 'tool-call' && it.toolName !== 'finish');

        // 1. Add Thinking / Plan step if reasoning is present alongside tool calls
        if (combinedReasoning && nonFinishToolCalls.length > 0) {
          const firstSentence = combinedReasoning
            .split(/(?<=[.!?])\\s+|\\n+/)
            .map((s) => s.trim())
            .find((s) => s.length >= 8);
          if (firstSentence) {
            richSteps.push({
              badge: 'Thinking',
              title: firstSentence.length > 130 ? firstSentence.slice(0, 127) + '...' : firstSentence,
              detail: '',
              output: '',
              reasoning: combinedReasoning,
              toolName: 'reasoning',
            });
          }
        }

        // 2. Add Update note if the assistant narrated what it's about to do alongside tool calls
        if (combinedText && nonFinishToolCalls.length > 0) {
          const cleanNarration = combinedText
            .split('\\n')
            .map((l) => l.trim())
            .find((l) => l.length >= 4 && !l.startsWith('[') && !l.startsWith('{'));
          if (cleanNarration && cleanNarration.length <= 160) {
            richSteps.push({
              badge: 'Update',
              title: cleanNarration,
              detail: '',
              output: '',
              reasoning: '',
              toolName: 'agent_status',
            });
          }
        }

        // 3. Process every tool call in plain human language
        for (const item of content) {
          if (!item || item.type !== 'tool-call') continue;
          const input = item.input || item.args || {};
          const toolRes = item.toolCallId ? toolResultByCallId.get(item.toolCallId) : null;

          if (item.toolName === 'finish') {
            hasFinishTool = true;
            const rawSum = String(input.summary || 'Task completed.').trim();
            finishSummary =
              rawSum === 'Captured and sent the requested browser screenshot.'
                ? 'Here is a fresh look at the page for you!'
                : rawSum;
            if (combinedReasoning && richSteps.length > 0) {
              const firstSentence = combinedReasoning
                .split(/(?<=[.!?])\\s+|\\n+/)
                .map((s) => s.trim())
                .find((s) => s.length >= 8);
              if (firstSentence) {
                richSteps.push({
                  badge: 'Completed',
                  title: firstSentence.length > 130 ? firstSentence.slice(0, 127) + '...' : firstSentence,
                  detail: '',
                  output: '',
                  reasoning: combinedReasoning,
                  toolName: 'finish',
                });
              }
            }
            continue;
          }

          if (
            item.toolName === 'browser_screenshot' ||
            item.toolName === 'desktop_screenshot' ||
            item.toolName === 'send_sandbox_image'
          ) {
            hasScreenshotTool = true;
          }

          if (item.toolName === 'ask_user' && input.question) {
            const rawQ = String(input.question || '').trim();
            const resText = toolRes ? String(toolRes.cleanText || '') : '';
            const isAutoOrSkipped =
              resText.includes('Memory Auto-Lookup') || resText.includes('Auto-Lookup Result') || resText.includes('Skipped stale action');
            if (rawQ && !isAutoOrSkipped) {
              if (!finishSummary) {
                finishSummary = rawQ.startsWith('❓') ? rawQ : '❓ ' + rawQ;
              }
              askUserPrompt = normalizeClientAskUserPrompt(
                input,
                rawQ,
                combinedReasoning + '\\n' + combinedText
              );
            }
          }

          if (item.toolName === 'browser_batch_actions' && Array.isArray(input.steps) && input.steps.length > 0) {
            input.steps.forEach((sub, idx) => {
              const subInfo = humanizeBatchSubStep(sub, idx);
              const stepOut = toolRes && toolRes.stepLines ? toolRes.stepLines[idx + 1] || '' : '';
              richSteps.push({
                badge: subInfo.badge,
                title: subInfo.title,
                detail: subInfo.detail,
                output: stepOut,
                reasoning: '',
                toolName: subInfo.toolName,
              });
            });
          } else {
            const singleTitle = humanizeToolCall(item.toolName, input, '', nonFinishToolCalls.length);
            const badge = humanizePlainStepBadge('', item.toolName);
            const detail =
              String(input.url || input.selector || input.actionSlug || '').trim() ||
              (toolRes && toolRes.browserUrl ? toolRes.browserUrl : '');

            richSteps.push({
              badge,
              title: singleTitle,
              detail,
              output: toolRes ? toolRes.cleanText : '',
              rawOutput: toolRes ? toolRes.rawText || toolRes.cleanText : '',
              reasoning: '',
              toolName: item.toolName,
            });
          }
        }

        if (!finishSummary && assistantImages.length > 0) {
          const questionImg = assistantImages.find((img) => String(img.caption || '').trim().startsWith('❓'));
          if (questionImg) {
            finishSummary = String(questionImg.caption).trim();
            if (!askUserPrompt) {
              askUserPrompt = normalizeClientAskUserPrompt(
                {},
                finishSummary,
                combinedReasoning + '\\n' + combinedText
              );
            }
          }
        }

        if (!askUserPrompt && combinedText.startsWith('❓')) {
          askUserPrompt = normalizeClientAskUserPrompt(
            {},
            combinedText,
            combinedReasoning + '\\n' + combinedText
          );
        } else if (askUserPrompt && (combinedReasoning || richSteps.length > 0)) {
          const stepContext = richSteps
            .map((s) => [s.title, s.detail, s.output, s.reasoning].filter(Boolean).join(' '))
            .join('\\n');
          askUserPrompt = normalizeClientAskUserPrompt(
            askUserPrompt,
            askUserPrompt.question,
            combinedReasoning + '\\n' + combinedText + '\\n' + stepContext
          );
        }

        const steps = richSteps.map((s) => s.title);

        if (finishSummary) {
          return { text: finishSummary, steps, richSteps, imageUrl, imageName, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
        }
        if (richSteps.length > 0) {
          return { text: '', steps, richSteps, imageUrl, imageName, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
        }
        return { text: combinedText, steps: [], richSteps: [], imageUrl, imageName, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
      }

      return { text: '', steps: [], richSteps: [], imageUrl: '', imageName: '', assistantImages: [], assistantFiles: [], assistantUpiCards: [], hasScreenshotTool: false, hasFinishTool: false, askUserPrompt: null };
    }

    function formatMessageContent(content) {
      const parsed = parseMessageForChat(content);
      if (parsed.text) return parsed.text;
      if (parsed.steps.length > 0) return parsed.steps.join(' · ');
      if (typeof content === 'string') return content;
      return '';
    }

    function toggleStepGroup(groupId) {
      openStepsInspectorDrawer(groupId);
    }

    function toggleLiveActivityDrawer() {
      isLiveActivityExpanded = !isLiveActivityExpanded;
      if (lastChatDataSnapshot) {
        renderChatMessages(
          lastChatDataSnapshot.messages,
          lastChatDataSnapshot.richEvents,
          lastChatDataSnapshot.pendingUserMessage,
          lastChatDataSnapshot.liveStepLogs,
          lastChatDataSnapshot.isRunning,
          false
        );
      }
    }

    function getImageFingerprint(url) {
      const s = String(url || '').trim();
      if (!s) return '';
      if (s.length <= 256) return s;
      const mid = Math.floor(s.length / 2);
      return (
        s.length +
        ':' +
        s.slice(0, 96) +
        ':' +
        s.slice(mid, mid + 96) +
        ':' +
        s.slice(-96)
      );
    }

    function fastStringHash(str) {
      const s = String(str || '');
      let h = 2166136261;
      const step = s.length > 4096 ? Math.floor(s.length / 2048) : 1;
      for (let i = 0; i < s.length; i += step) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return s.length + ':' + (h >>> 0).toString(36);
    }

    let isUserNearChatBottom = true;
    let lastUserScrollInteractionAt = 0;
    let chatScrollListenersAttached = false;

    function ensureChatScrollListenersAttached(container) {
      if (!container || chatScrollListenersAttached) return;
      chatScrollListenersAttached = true;
      const updateNearBottom = () => {
        const dist = container.scrollHeight - container.scrollTop - container.clientHeight;
        isUserNearChatBottom = dist <= 110;
      };
      container.addEventListener(
        'scroll',
        () => {
          updateNearBottom();
        },
        { passive: true }
      );
      container.addEventListener(
        'wheel',
        () => {
          lastUserScrollInteractionAt = Date.now();
          updateNearBottom();
        },
        { passive: true }
      );
      container.addEventListener(
        'touchmove',
        () => {
          lastUserScrollInteractionAt = Date.now();
          updateNearBottom();
        },
        { passive: true }
      );
    }

    function patchChatContainerDom(container, blocks, targetChatId) {
      const combinedSig =
        targetChatId +
        '|' +
        blocks.map((b) => b.key + ':' + b.sig).join('||');
      if (
        combinedSig === lastPatchedChatHtml &&
        lastPatchedChatId === Number(targetChatId) &&
        container.children.length === blocks.length
      ) {
        return false;
      }

      const activeEl = document.activeElement;
      const activeAskInputCardId =
        activeEl && activeEl.classList && activeEl.classList.contains('ask-user-custom-input')
          ? activeEl.getAttribute('data-ask-card-id')
          : null;
      const activeSelStart = activeAskInputCardId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
      const activeSelEnd = activeAskInputCardId && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;

      const isSwitchingChat = lastPatchedChatId !== Number(targetChatId);
      lastPatchedChatHtml = combinedSig;
      lastPatchedChatId = Number(targetChatId);

      if (isSwitchingChat) {
        const frag = document.createDocumentFragment();
        for (const block of blocks) {
          const temp = document.createElement('div');
          temp.innerHTML = block.html.trim();
          const el = temp.firstElementChild;
          if (el) {
            el.setAttribute('data-block-key', block.key);
            el.setAttribute('data-block-sig', block.sig);
            frag.appendChild(el);
          }
        }
        container.replaceChildren(frag);
        return true;
      }

      const existingByKey = new Map();
      for (const child of Array.from(container.children)) {
        const k = child.getAttribute && child.getAttribute('data-block-key');
        if (k) existingByKey.set(k, child);
      }

      const desiredNodes = [];
      for (const block of blocks) {
        const existing = existingByKey.get(block.key);
        if (existing && existing.getAttribute('data-block-sig') === block.sig) {
          desiredNodes.push(existing);
          existingByKey.delete(block.key);
        } else {
          const temp = document.createElement('div');
          temp.innerHTML = block.html.trim();
          const newEl = temp.firstElementChild;
          if (newEl) {
            newEl.setAttribute('data-block-key', block.key);
            newEl.setAttribute('data-block-sig', block.sig);
            // Preserve already-decoded <img> elements with identical src so screenshots never blink or re-decode
            if (existing) {
              const oldImgs = existing.querySelectorAll('img');
              const newImgs = newEl.querySelectorAll('img');
              if (oldImgs.length > 0 && oldImgs.length === newImgs.length) {
                for (let m = 0; m < oldImgs.length; m++) {
                  if (oldImgs[m].getAttribute('src') === newImgs[m].getAttribute('src')) {
                    newImgs[m].replaceWith(oldImgs[m]);
                  }
                }
              }
              const oldInput = existing.querySelector('.ask-user-custom-input');
              const newInput = newEl.querySelector('.ask-user-custom-input');
              if (oldInput && newInput && oldInput.value) {
                newInput.value = oldInput.value;
              }
            }
            desiredNodes.push(newEl);
            existingByKey.delete(block.key);
          }
        }
      }

      for (const child of Array.from(container.children)) {
        if (!desiredNodes.includes(child)) {
          container.removeChild(child);
        }
      }

      for (let idx = 0; idx < desiredNodes.length; idx++) {
        const node = desiredNodes[idx];
        const currentAtIdx = container.children[idx];
        if (currentAtIdx !== node) {
          container.insertBefore(node, currentAtIdx || null);
        }
      }

      if (activeAskInputCardId) {
        const restoredInput = document.getElementById('ask-user-custom-input-' + activeAskInputCardId);
        if (restoredInput) {
          restoredInput.focus();
          if (activeSelStart !== null && activeSelEnd !== null) {
            try {
              restoredInput.setSelectionRange(activeSelStart, activeSelEnd);
            } catch {}
          }
        }
      }

      return true;
    }

    async function ensureHistoricalScreenshotLoaded() {
      if (hasAttemptedHistoricalScreenshotFetch) return;
      hasAttemptedHistoricalScreenshotFetch = true;
      const targetChatId = activeChatId;
      const myEpoch = chatSwitchEpoch;
      try {
        const res = await fetch(
          '/api/dashboard/chat/screenshot' + (targetChatId > 0 ? '?chatId=' + encodeURIComponent(targetChatId) : ''),
          { headers: { 'X-Windface-Client': 'web-dashboard' } }
        );
        if (!res.ok || myEpoch !== chatSwitchEpoch || targetChatId !== activeChatId) return;
        const data = await res.json();
        if (data && data.ok && data.imageDataUrl && myEpoch === chatSwitchEpoch && targetChatId === activeChatId) {
          fallbackScreenshotDataUrl = data.imageDataUrl;
          lastRenderedChatSignature = '';
          await pollChatState(targetChatId, false);
        }
      } catch {}
    }

    let optimisticUserPrompt = null;
    let latestQueuedTasks = [];
    let latestMessageReactions = {};

    let activeAskModalKey = '';
    let activeAskModalPrompt = null;
    let activeAskModalImageUrl = '';
    let activeAskModalSelectedOptions = [];
    let activeAskModalCustomText = '';
    let activeAskModalCustomSelected = false;
    let isAskModalMinimized = false;
    let lastRenderedAskModalSig = '';
    const dismissedAskModalKeys = new Set();
    const askPromptsRegistry = new Map();

    async function sendDirectUserResponseText(responseText) {
      const text = String(responseText || '').trim();
      if (!text) return;
      if (activeAskModalKey) {
        dismissedAskModalKeys.add(activeAskModalKey);
      }
      activeAskModalKey = '';
      activeAskModalPrompt = null;
      activeAskModalSelectedOptions = [];
      activeAskModalCustomText = '';
      activeAskModalCustomSelected = false;
      renderFloatingAskUserModal();
      updateSendOrStopButton(true);

      optimisticUserPrompt = {
        text,
        imageUrl: '',
        imageName: '',
        created_at: new Date().toISOString(),
      };
      if (lastChatDataSnapshot) {
        renderChatMessages(
          lastChatDataSnapshot.messages,
          lastChatDataSnapshot.richEvents,
          lastChatDataSnapshot.pendingUserMessage,
          lastChatDataSnapshot.liveStepLogs,
          true,
          true
        );
      }

      try {
        const payload = {
          text,
          chatId: activeChatId > 0 ? activeChatId : undefined,
          stealthMode: isStealthModeEnabled(),
          client: 'web-dashboard',
          viewport: 'desktop',
        };
        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Windface-Client': 'web-dashboard' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.chatId) {
          activeChatId = Number(data.chatId);
        }
        await pollChatState(activeChatId, false);
      } catch (err) {
        showToast('Failed to send response.');
      }
    }

    function syncActiveAskModalTarget(key, promptObj, imageUrl = '', forceOpen = false) {
      if (!promptObj || !promptObj.question) {
        if (!forceOpen) {
          activeAskModalKey = '';
          activeAskModalPrompt = null;
          activeAskModalImageUrl = '';
          renderFloatingAskUserModal();
        }
        return;
      }
      const targetKey = String(key || promptObj.id || promptObj.question);
      if (!forceOpen && dismissedAskModalKeys.has(targetKey)) {
        if (activeAskModalKey === targetKey) {
          activeAskModalKey = '';
          activeAskModalPrompt = null;
          renderFloatingAskUserModal();
        }
        return;
      }
      if (forceOpen) {
        dismissedAskModalKeys.delete(targetKey);
        isAskModalMinimized = false;
      }
      if (activeAskModalKey !== targetKey) {
        activeAskModalKey = targetKey;
        activeAskModalPrompt = promptObj;
        activeAskModalImageUrl = String(imageUrl || '');
        activeAskModalSelectedOptions = [];
        activeAskModalCustomText = '';
        activeAskModalCustomSelected = !Array.isArray(promptObj.options) || promptObj.options.length === 0;
        isAskModalMinimized = false;
      } else {
        activeAskModalPrompt = promptObj;
        if (imageUrl) activeAskModalImageUrl = String(imageUrl);
      }
      renderFloatingAskUserModal();
    }

    function reopenAskModalForKey(turnKey) {
      const entry = askPromptsRegistry.get(turnKey);
      if (!entry || !entry.prompt) return;
      syncActiveAskModalTarget(turnKey, entry.prompt, entry.imageUrl || '', true);
    }

    function toggleMinimizeAskModal() {
      isAskModalMinimized = !isAskModalMinimized;
      renderFloatingAskUserModal(true);
    }

    function dismissAskModal() {
      if (activeAskModalKey) {
        dismissedAskModalKeys.add(activeAskModalKey);
      }
      activeAskModalKey = '';
      activeAskModalPrompt = null;
      renderFloatingAskUserModal(true);
      const chatInput = document.getElementById('chat-input');
      if (chatInput) chatInput.focus();
    }

    function selectAskModalOption(optionIdx) {
      if (!activeAskModalPrompt) return;
      const options = Array.isArray(activeAskModalPrompt.options) ? activeAskModalPrompt.options : [];
      const optVal = String(options[optionIdx] || '').trim();
      if (!optVal) return;

      if (activeAskModalPrompt.allowMultiple) {
        const idx = activeAskModalSelectedOptions.indexOf(optVal);
        if (idx >= 0) {
          activeAskModalSelectedOptions.splice(idx, 1);
        } else {
          activeAskModalSelectedOptions.push(optVal);
        }
      } else {
        if (activeAskModalSelectedOptions.length === 1 && activeAskModalSelectedOptions[0] === optVal) {
          // Toggle off if clicked again so the user can also submit only a custom response if desired
          activeAskModalSelectedOptions = [];
        } else {
          activeAskModalSelectedOptions = [optVal];
          if (!String(activeAskModalCustomText || '').trim()) {
            activeAskModalCustomSelected = false;
          }
        }
      }
      renderFloatingAskUserModal(true);
    }

    function selectAndSubmitAskModalOption(optionIdx) {
      if (!activeAskModalPrompt) return;
      const options = Array.isArray(activeAskModalPrompt.options) ? activeAskModalPrompt.options : [];
      const optVal = String(options[optionIdx] || '').trim();
      if (!optVal) return;
      const cleanCustom = String(activeAskModalCustomText || '').trim();
      sendDirectUserResponseText(cleanCustom ? optVal + ' — ' + cleanCustom : optVal);
    }

    function activateAskModalCustomRow() {
      if (!activeAskModalPrompt) return;
      if (!activeAskModalCustomSelected) {
        activeAskModalCustomSelected = true;
        renderFloatingAskUserModal(true);
      }
      const inputEl = document.getElementById('ask-modal-custom-input');
      if (inputEl && document.activeElement !== inputEl) {
        inputEl.focus();
      }
    }

    function handleAskModalCustomFocus() {
      if (!activeAskModalPrompt) return;
      const needsUpdate = !activeAskModalCustomSelected;
      activeAskModalCustomSelected = true;
      if (needsUpdate) {
        renderFloatingAskUserModal(true);
      }
    }

    function handleAskModalCustomInput(inputEl) {
      if (!inputEl) return;
      activeAskModalCustomText = inputEl.value;
      activeAskModalCustomSelected = true;
      updateAskModalFooterStateOnly();
    }

    function clearAskModalCustomText(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      activeAskModalCustomText = '';
      const inputEl = document.getElementById('ask-modal-custom-input');
      if (inputEl) {
        inputEl.value = '';
        inputEl.focus();
      }
      updateAskModalFooterStateOnly();
    }

    function handleAskModalCustomKeydown(event) {
      if (event && event.key === 'Enter') {
        event.preventDefault();
        submitAskModalResponse();
      } else if (event && event.key === 'Escape') {
        event.preventDefault();
        toggleMinimizeAskModal();
      }
    }

    function getComposedAskModalAnswer() {
      if (!activeAskModalPrompt) return '';
      const cleanCustom = String(activeAskModalCustomText || '').trim();
      if (activeAskModalPrompt.allowMultiple) {
        const parts = [...activeAskModalSelectedOptions];
        if (cleanCustom && (activeAskModalCustomSelected || parts.length === 0)) {
          parts.push(cleanCustom);
        }
        return parts.join(', ').trim();
      }
      const chosenOption =
        activeAskModalSelectedOptions.length > 0
          ? String(activeAskModalSelectedOptions[0] || '').trim()
          : '';
      if (chosenOption && cleanCustom) {
        return chosenOption + ' — ' + cleanCustom;
      }
      if (chosenOption) {
        return chosenOption;
      }
      return cleanCustom;
    }

    function updateAskModalFooterStateOnly() {
      const submitBtn = document.getElementById('ask-modal-submit-btn');
      const composed = getComposedAskModalAnswer();
      if (submitBtn) {
        submitBtn.disabled = !composed;
      }
    }

    function submitAskModalResponse(event) {
      if (event) event.preventDefault();
      const composed = getComposedAskModalAnswer();
      if (!composed) {
        const inputEl = document.getElementById('ask-modal-custom-input');
        if (inputEl) inputEl.focus();
        return;
      }
      sendDirectUserResponseText(composed);
    }

    function renderFloatingAskUserModal(forceRender = false) {
      const dock = document.getElementById('ask-user-floating-dock');
      const messagesContainer = document.getElementById('chat-messages-container');
      if (!dock) return;

      if (!activeAskModalPrompt || !activeAskModalPrompt.question) {
        dock.classList.add('hidden');
        dock.innerHTML = '';
        lastRenderedAskModalSig = '';
        if (messagesContainer) {
          messagesContainer.style.paddingBottom = '';
        }
        return;
      }

      const questionText = String(activeAskModalPrompt.question || '').trim();
      const options = Array.isArray(activeAskModalPrompt.options) ? activeAskModalPrompt.options : [];
      const allowMultiple = Boolean(activeAskModalPrompt.allowMultiple);
      const contextTitle = String(activeAskModalPrompt.contextTitle || 'Quick Question').trim();
      const customPlaceholder = String(
        activeAskModalPrompt.customInputPlaceholder ||
          (options.length > 0 ? 'Or type your own answer...' : 'Type your answer...')
      ).trim();

      const modalSig = JSON.stringify({
        key: activeAskModalKey,
        q: questionText,
        opts: options,
        multi: allowMultiple,
        title: contextTitle,
        img: activeAskModalImageUrl,
        sel: activeAskModalSelectedOptions,
        customSel: activeAskModalCustomSelected,
        min: isAskModalMinimized,
      });

      if (!forceRender && modalSig === lastRenderedAskModalSig && !dock.classList.contains('hidden')) {
        updateAskModalFooterStateOnly();
        return;
      }

      const wasInputFocused =
        document.activeElement && document.activeElement.id === 'ask-modal-custom-input';
      const prevSelStart =
        wasInputFocused && typeof document.activeElement.selectionStart === 'number'
          ? document.activeElement.selectionStart
          : null;
      const prevSelEnd =
        wasInputFocused && typeof document.activeElement.selectionEnd === 'number'
          ? document.activeElement.selectionEnd
          : null;

      lastRenderedAskModalSig = modalSig;
      dock.classList.remove('hidden');

      if (isAskModalMinimized) {
        if (messagesContainer) {
          messagesContainer.style.paddingBottom = '9rem';
        }
        dock.innerHTML = \`
          <div class="w-full rounded-2xl bg-white border border-zinc-200/90 shadow-[0_10px_28px_-8px_rgba(24,24,27,0.10)] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-2 h-2 rounded-full bg-[#E60076] animate-pulse shrink-0"></span>
              <span class="text-xs font-medium text-zinc-800 truncate">\${escapeHtml(questionText)}</span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onclick="toggleMinimizeAskModal()"
                class="h-7 px-3 rounded-full bg-[#FCE7F3] hover:bg-[#F9C2DE] text-[#BE185D] border border-[#E60076]/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                Reply
              </button>
              <button
                type="button"
                onclick="dismissAskModal()"
                title="Close"
                class="w-7 h-7 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M6 18L18 6"/></svg>
              </button>
            </div>
          </div>
        \`;
        return;
      }

      if (messagesContainer) {
        messagesContainer.style.paddingBottom = options.length > 2 ? '23rem' : '17rem';
      }

      const composed = getComposedAskModalAnswer();

      dock.innerHTML = \`
        <div class="w-full rounded-[22px] bg-white border border-zinc-200/90 shadow-[0_14px_38px_-8px_rgba(24,24,27,0.12),0_2px_8px_rgba(24,24,27,0.04)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
          <!-- Question Header -->
          <div class="px-4 sm:px-5 pt-3.5 pb-3 border-b border-zinc-100 flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="text-[14px] sm:text-[14.5px] font-semibold text-zinc-950 leading-snug tracking-[-0.01em] break-words">
                \${escapeHtml(questionText)}
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0 pt-0.5">
              \${
                activeAskModalImageUrl
                  ? \`<button
                      type="button"
                      onclick="openImageLightbox('\${escapeHtml(activeAskModalImageUrl)}', '\${escapeHtml(contextTitle)}')"
                      class="h-7 px-2.5 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/90 text-zinc-700 text-[11.5px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <svg class="w-3.5 h-3.5 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                      <span>View page</span>
                    </button>\`
                  : ''
              }
              <button
                type="button"
                onclick="toggleMinimizeAskModal()"
                title="Minimize"
                class="w-7 h-7 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>
            </div>
          </div>

          <!-- Options + Custom Answer Input -->
          <div class="px-4 sm:px-5 py-3 space-y-2 max-h-[225px] overflow-y-auto">
            \${options
              .map((opt, oIdx) => {
                const optStr = String(opt || '').trim();
                const isSelected = activeAskModalSelectedOptions.includes(optStr);
                return \`
                  <button
                    type="button"
                    onclick="selectAskModalOption(\${oIdx})"
                    ondblclick="selectAndSubmitAskModalOption(\${oIdx})"
                    class="w-full group flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer \${
                      isSelected
                        ? 'bg-[#FDF2F8] border-[#E60076]/45 text-zinc-950 ring-1 ring-[#E60076]/15'
                        : 'bg-white hover:bg-zinc-50 border-zinc-200/90 hover:border-zinc-300 text-zinc-800'
                    }"
                  >
                    <span class="w-5 h-5 \${
                      allowMultiple ? 'rounded-md' : 'rounded-full'
                    } border flex items-center justify-center shrink-0 transition-all \${
                      isSelected
                        ? 'bg-[#E60076] border-[#E60076] text-white'
                        : 'bg-zinc-50 border-zinc-200 group-hover:border-zinc-300 text-zinc-400'
                    }">
                      \${
                        isSelected
                          ? \`<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>\`
                          : \`<span class="text-[11px] font-medium tabular-nums">\${oIdx + 1}</span>\`
                      }
                    </span>
                    <span class="text-[13px] sm:text-[13.5px] \${
                      isSelected ? 'font-semibold text-zinc-950' : 'font-medium text-zinc-800'
                    } break-words min-w-0">\${escapeHtml(optStr)}</span>
                  </button>
                \`;
              })
              .join('')}

            <!-- Write-in Custom Answer Row -->
            <div
              onclick="activateAskModalCustomRow()"
              class="w-full flex items-center gap-2.5 px-3.5 h-10 rounded-xl border transition-all cursor-text \${
                activeAskModalCustomSelected
                  ? 'bg-white border-[#E60076]/55 ring-2 ring-[#E60076]/12'
                  : 'bg-zinc-50/70 hover:bg-white border-zinc-200/90 hover:border-zinc-300 focus-within:bg-white focus-within:border-[#E60076]/55 focus-within:ring-2 focus-within:ring-[#E60076]/12'
              }"
            >
              <svg class="w-3.5 h-3.5 shrink-0 transition-colors \${activeAskModalCustomSelected ? 'text-[#E60076]' : 'text-zinc-400'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
              <input
                type="text"
                id="ask-modal-custom-input"
                value="\${escapeHtml(activeAskModalCustomText)}"
                onfocus="handleAskModalCustomFocus()"
                oninput="handleAskModalCustomInput(this)"
                onkeydown="handleAskModalCustomKeydown(event)"
                placeholder="\${escapeHtml(customPlaceholder)}"
                autocomplete="off"
                class="flex-1 min-w-0 bg-transparent text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              \${
                activeAskModalCustomText
                  ? \`<button
                      type="button"
                      onclick="clearAskModalCustomText(event)"
                      title="Clear"
                      class="w-5 h-5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M6 18L18 6"/></svg>
                    </button>\`
                  : ''
              }
            </div>
          </div>

          <!-- Action Buttons Row -->
          <div class="px-4 sm:px-5 py-2.5 bg-zinc-50/75 border-t border-zinc-100 flex items-center justify-between gap-3">
            <span class="hidden sm:inline text-[11px] text-zinc-400">\${options.length > 0 ? 'Double-click an option or type below' : 'Press Enter to send'}</span>
            <div class="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onclick="dismissAskModal()"
                class="h-8 px-3.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60 transition-colors cursor-pointer"
              >
                Skip
              </button>
              <button
                type="button"
                id="ask-modal-submit-btn"
                onclick="submitAskModalResponse(event)"
                \${!composed ? 'disabled' : ''}
                class="h-8 px-4 rounded-full bg-[#E60076] hover:bg-[#CC0069] active:bg-[#B8005E] disabled:bg-zinc-200/85 disabled:text-zinc-400 text-white text-xs font-semibold shadow-2xs disabled:shadow-none transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1.5"
              >
                <span>Continue</span>
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
              </button>
            </div>
          </div>
        </div>
      \`;

      if (wasInputFocused || (options.length === 0 && !wasInputFocused)) {
        const inputEl = document.getElementById('ask-modal-custom-input');
        if (inputEl) {
          inputEl.focus();
          if (prevSelStart !== null && prevSelEnd !== null) {
            try {
              inputEl.setSelectionRange(prevSelStart, prevSelEnd);
            } catch {}
          }
        }
      }
    }

    async function pollChatState(explicitChatId = null, isThreadSwitch = false) {
      if (isChatPollInFlight && !isThreadSwitch) {
        return;
      }
      const myEpoch = chatSwitchEpoch;
      const requestedChatId = Number(explicitChatId || activeChatId || 0);
      const controller = new AbortController();
      activePollAbortController = controller;
      isChatPollInFlight = true;

      try {
        const res = await fetch(
          '/api/dashboard/chat' + (requestedChatId > 0 ? '?chatId=' + encodeURIComponent(requestedChatId) : ''),
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();

        // Ignore stale poll responses if the user switched threads while this request was in flight
        if (myEpoch !== chatSwitchEpoch) {
          return;
        }
        if (requestedChatId > 0 && activeChatId > 0 && Number(data.chatId) !== Number(activeChatId)) {
          return;
        }

        if (activeChatId <= 0 && data.chatId) {
          activeChatId = Number(data.chatId);
        }

        if (data.mascot && data.mascot.updatedAt && !isSavingDashboardMascot) {
          hydrateDashboardMascotFromRecord(data.mascot, false);
        }

        if (Array.isArray(data.threads)) {
          chatThreads = data.threads;
          if (inlineRenamingChatId === null) {
            renderSidebarChatHistory();
          }
          scheduleBackgroundChatPrefetch();
        }

        isTaskRunning = Boolean(data.isRunning);
        richEvents = Array.isArray(data.richEvents) ? data.richEvents : [];
        const messages = Array.isArray(data.messages) ? data.messages : [];
        const pendingUserMessage = data.pendingUserMessage || null;
        const liveStepLogs = Array.isArray(data.liveStepLogs) ? data.liveStepLogs : [];
        latestQueuedTasks = Array.isArray(data.queuedTasks) ? data.queuedTasks : [];
        latestMessageReactions = data.messageReactions && typeof data.messageReactions === 'object' ? data.messageReactions : {};
        latestPendingAskUser = data.pendingAskUser
          ? normalizeClientAskUserPrompt(data.pendingAskUser, data.pendingQuestion || '')
          : data.pendingQuestion
          ? normalizeClientAskUserPrompt({}, data.pendingQuestion)
          : null;

        if (optimisticUserPrompt) {
          const optTxt = String(optimisticUserPrompt.text || '').trim();
          const optImgFp = getImageFingerprint(optimisticUserPrompt.imageUrl);
          const inMessages = messages.some((m) => {
            if (!m || m.role !== 'user') return false;
            const parsedM = parseMessageForChat(m.content);
            if (optTxt && String(parsedM.text || '').trim() === optTxt) return true;
            if (optImgFp && getImageFingerprint(parsedM.imageUrl) === optImgFp) return true;
            return false;
          });
          const inQueued = latestQueuedTasks.some((q) => String(q || '').trim() === optTxt);
          if (inMessages || inQueued || (!data.isRunning && !pendingUserMessage)) {
            optimisticUserPrompt = null;
          }
        }

        // Update send or stop button according to task execution state
        updateSendOrStopButton(Boolean(data.isRunning));

        // Update chat input placeholder dynamically when a task is running vs idle
        const chatInput = document.getElementById('chat-input');
        if (chatInput) {
          const nextPlaceholder = data.pendingQuestion
            ? 'Use the question modal above, or type a reply directly here...'
            : data.isRunning
            ? 'Ask Windface a question mid-task (instant reply), steer current work, or queue next task...'
            : 'Ask Windface a task...';
          if (chatInput.placeholder !== nextPlaceholder) {
            chatInput.placeholder = nextPlaceholder;
          }
        }

        // Update sidebar & header metadata only when text changed
        const sessionMeta = document.getElementById('sidebar-session-meta');
        if (sessionMeta) {
          const nextSessionMeta = data.sandboxId
            ? 'Sandbox: ' + data.sandboxId.slice(0, 12) + '...'
            : 'Chat ID: ' + data.chatId;
          if (sessionMeta.textContent !== nextSessionMeta) {
            sessionMeta.textContent = nextSessionMeta;
          }
        }
        const subMeta = document.getElementById('chat-subheader-meta');
        if (subMeta) {
          const nextSubMeta =
            'Chat ID ' +
            data.chatId +
            ' · ' +
            (data.sandboxId ? 'Active Sandbox (' + data.sandboxId + ')' : 'Sandbox Idle') +
            (latestQueuedTasks.length > 0 ? ' · ' + latestQueuedTasks.length + ' queued 👍' : '') +
            (data.pendingQuestion ? ' · Waiting for your reply' : '');
          if (subMeta.textContent !== nextSubMeta) {
            subMeta.textContent = nextSubMeta;
          }
        }

        const vncWrap = document.getElementById('sidebar-live-vnc-wrap');
        const vncLink = document.getElementById('sidebar-live-vnc-link');
        if (vncWrap && vncLink) {
          if (data.liveUrl) {
            vncWrap.classList.remove('hidden');
            if (vncLink.href !== data.liveUrl) vncLink.href = data.liveUrl;
          } else {
            vncWrap.classList.add('hidden');
          }
        }

        const wasRunning = Boolean(lastChatDataSnapshot && lastChatDataSnapshot.isRunning);
        const snapObj = {
          messages,
          richEvents,
          pendingUserMessage,
          liveStepLogs,
          isRunning: Boolean(data.isRunning),
        };
        lastChatDataSnapshot = snapObj;
        if (data.chatId) {
          saveChatSnapshotToSessionCache(Number(data.chatId), snapObj);
        }
        if (wasRunning && !data.isRunning) {
          loadWebsiteLogins(true, false);
          loadMemoryContext(false);
          if (isVoiceResponseEnabled() && messages.length > 0) {
            for (let idx = messages.length - 1; idx >= 0; idx--) {
              const msg = messages[idx];
              if (msg && msg.role === 'assistant') {
                const parsed = parseMessageForChat(msg.content);
                const txtToSpeak = parsed.text || '';
                if (txtToSpeak) {
                  setTimeout(() => speakText(txtToSpeak), 350);
                  break;
                }
              }
            }
          }
        }

        const lastMsg = messages[messages.length - 1];
        const sig = JSON.stringify({
          cid: Number(data.chatId || activeChatId),
          mLen: messages.length,
          lastMId: lastMsg?.id || '',
          lastMTs: lastMsg?.created_at || '',
          lastMRole: lastMsg?.role || '',
          rLen: richEvents.length,
          lastR: richEvents[richEvents.length - 1]?.id || '',
          running: Boolean(data.isRunning),
          status: data.latestStatus || '',
          pendingQ: data.pendingQuestion || '',
          pendingAskId: latestPendingAskUser?.id || '',
          pendingUTxt: pendingUserMessage?.text || '',
          optimisticUTxt: optimisticUserPrompt?.text || '',
          liveSteps: liveStepLogs,
          queued: latestQueuedTasks,
          reactions: latestMessageReactions,
          fallbackImg: Boolean(fallbackScreenshotDataUrl),
        });

        if (sig !== lastRenderedChatSignature || isThreadSwitch || !hasRenderedInitialChat) {
          const shouldForceBottom = isThreadSwitch || !hasRenderedInitialChat;
          lastRenderedChatSignature = sig;
          hasRenderedInitialChat = true;
          renderChatMessages(
            messages,
            richEvents,
            pendingUserMessage,
            liveStepLogs,
            Boolean(data.isRunning),
            shouldForceBottom
          );
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('Chat poll error:', err);
      } finally {
        if (activePollAbortController === controller) {
          activePollAbortController = null;
          isChatPollInFlight = false;
        }
      }
    }

    function finalizeUnifiedAssistantTurn(turn, conversationTurns, allowStepsOnly = true) {
      if (!turn) return;
      let cleanTurnText = String(turn.text || '').trim();
      // If the agent claimed it delivered a YouTube brief in a 1-sentence meta summary without including the fetched video items,
      // append the actual YouTube video headlines from that turn's composio_execute_action result
      if (
        cleanTurnText &&
        /delivered.*youtube|youtube.*brief/i.test(cleanTurnText) &&
        cleanTurnText.length < 240 &&
        Array.isArray(turn.steps)
      ) {
        for (const st of turn.steps) {
          const rawOut = String(st?.rawOutput || st?.output || '');
          if (rawOut && (rawOut.includes('youtube#searchResult') || rawOut.includes('"videoId"'))) {
            try {
              const jsonMatch = rawOut.match(/\\{[\\s\\S]*\\}/);
              if (jsonMatch) {
                const parsedYt = JSON.parse(jsonMatch[0]);
                const items =
                  parsedYt?.data?.response_data?.items ||
                  parsedYt?.data?.items ||
                  parsedYt?.items ||
                  [];
                if (Array.isArray(items) && items.length > 0) {
                  const bulletLines = items
                    .slice(0, 5)
                    .map((it, idx) => {
                      const title = String(it?.snippet?.title || '').trim();
                      const channel = String(it?.snippet?.channelTitle || '').trim();
                      const vid = String(it?.id?.videoId || '').trim();
                      if (!title) return '';
                      return (
                        (idx + 1) +
                        '. **' +
                        title +
                        '**' +
                        (channel ? ' — *' + channel + '*' : '') +
                        (vid ? ' (https://www.youtube.com/watch?v=' + vid + ')' : '')
                      );
                    })
                    .filter(Boolean);
                  if (bulletLines.length > 0) {
                    cleanTurnText += '\\n\\n**Morning YouTube Brief Headlines:**\\n' + bulletLines.join('\\n');
                    break;
                  }
                }
              }
            } catch {}
          }
        }
      }
      // Remove any "Update" narration step that merely repeats the final assistant turn text
      if (cleanTurnText && Array.isArray(turn.steps) && turn.steps.length > 0) {
        turn.steps = turn.steps.filter((st) => {
          const stTitle = String((typeof st === 'string' ? st : st?.title) || '').trim();
          const stBadge = String(st?.badge || '').toLowerCase();
          if ((stBadge === 'update' || st?.toolName === 'agent_status') && stTitle.toLowerCase() === cleanTurnText.toLowerCase()) {
            return false;
          }
          return true;
        });
      }

      if (turn.askUserPrompt && turn.askUserPrompt.question) {
        turn.type = 'assistant';
        turn.text = cleanTurnText || ('❓ ' + turn.askUserPrompt.question);
        conversationTurns.push(turn);
      } else if (cleanTurnText) {
        turn.type = 'assistant';
        turn.text = cleanTurnText;
        conversationTurns.push(turn);
      } else if (
        allowStepsOnly &&
        ((turn.steps && turn.steps.length > 0) ||
          (turn.images && turn.images.length > 0) ||
          (turn.files && turn.files.length > 0) ||
          (turn.upiCards && turn.upiCards.length > 0))
      ) {
        turn.type = 'steps_only';
        conversationTurns.push(turn);
      }
    }

    function renderChatMessages(
      messages,
      events,
      pendingUserMessage = null,
      liveStepLogs = [],
      isRunning = false,
      forceScrollToBottom = false
    ) {
      const container = document.getElementById('chat-messages-container');
      if (!container) return;
      ensureChatScrollListenersAttached(container);

      const rawList = Array.isArray(messages)
        ? messages.slice().sort((a, b) => {
            const idA = typeof a?.id === 'number' ? a.id : Number(a?.id);
            const idB = typeof b?.id === 'number' ? b.id : Number(b?.id);
            if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) {
              return idA - idB;
            }
            const tA = a?.created_at ? new Date(a.created_at).getTime() : 0;
            const tB = b?.created_at ? new Date(b.created_at).getTime() : 0;
            if (tA !== tB) return tA - tB;
            return 0;
          })
        : [];

      // Pre-pass: index all tool results from m.role === 'tool' by toolCallId
      const toolResultByCallId = new Map();
      for (const m of rawList) {
        if (!m || m.role !== 'tool' || !Array.isArray(m.content)) continue;
        for (const part of m.content) {
          if (part && part.type === 'tool-result' && part.toolCallId) {
            toolResultByCallId.set(part.toolCallId, parseToolResultPayload(part.output));
          }
        }
      }

      const activePending = pendingUserMessage || optimisticUserPrompt;
      if (activePending && (activePending.text || activePending.imageUrl || activePending.imageDataUrl)) {
        const pendingTxt = String(activePending.text || '').trim();
        const pendingImgUrl = String(activePending.imageUrl || activePending.imageDataUrl || '');
        const pendingImgFp = getImageFingerprint(pendingImgUrl);
        const alreadyInRaw = rawList.some((r) => {
          if (!r || r.role !== 'user') return false;
          const parsedR = parseMessageForChat(r.content, toolResultByCallId);
          if (pendingTxt && String(parsedR.text || '').trim() === pendingTxt) return true;
          if (pendingImgFp && getImageFingerprint(parsedR.imageUrl) === pendingImgFp) return true;
          return false;
        });
        if (!alreadyInRaw) {
          const pendingContent = [];
          if (activePending.text) {
            pendingContent.push({ type: 'text', text: activePending.text });
          }
          if (pendingImgUrl) {
            pendingContent.push({
              type: 'user_image',
              dataUrl: pendingImgUrl,
              fileName: activePending.imageName || 'Shared Image',
            });
          }
          rawList.push({
            role: 'user',
            content: pendingContent.length > 0 ? pendingContent : activePending.text,
            created_at: activePending.created_at || '',
          });
        }
      }

      const conversationTurns = [];
      const displayedImageFingerprints = new Set();
      let currentAssistantTurn = null;

      for (let i = 0; i < rawList.length; i++) {
        const m = rawList[i];
        if (!m) continue;

        if (m.role === 'tool' && Array.isArray(m.content)) {
          for (const part of m.content) {
            if (part && part.type === 'tool-result' && part.toolName === 'ask_user') {
              const rawVal =
                part.output && typeof part.output === 'object' && 'value' in part.output
                  ? String(part.output.value || '')
                  : typeof part.output === 'string'
                  ? part.output
                  : '';
              const cleanReply = rawVal.split('\\n[Browser Auto-Pivot')[0].trim();
              if (
                cleanReply &&
                !cleanReply.startsWith('[Memory Auto-Lookup') &&
                !cleanReply.startsWith('[Skipped stale action') &&
                !cleanReply.startsWith('User responded:')
              ) {
                // If ANY real m.role === 'user' message exists in the surrounding turn window, do NOT synthesize a duplicate user bubble
                let hasRealUserMessageNearby = false;
                for (let k = Math.max(0, i - 6); k <= Math.min(rawList.length - 1, i + 3); k++) {
                  const adj = rawList[k];
                  if (adj && adj.role === 'user') {
                    hasRealUserMessageNearby = true;
                    break;
                  }
                }
                if (!hasRealUserMessageNearby) {
                  finalizeUnifiedAssistantTurn(currentAssistantTurn, conversationTurns, true);
                  currentAssistantTurn = null;
                  conversationTurns.push({
                    type: 'user',
                    id: 'user-ask-reply-' + i,
                    text: cleanReply,
                    imageUrl: '',
                    imageName: '',
                    reaction: latestMessageReactions[cleanReply] || '',
                    created_at: m.created_at,
                  });
                }
              }
            }
          }
          continue;
        }

        if (m.role !== 'user' && m.role !== 'assistant') continue;

        if (m.role === 'user') {
          const parsedUser = parseMessageForChat(m.content, toolResultByCallId);
          if (!parsedUser.text && !parsedUser.imageUrl) continue;
          const cleanUserTxt = String(parsedUser.text || '').trim();
          const userImgFp = getImageFingerprint(parsedUser.imageUrl);

          // Flush any accumulated assistant turn before starting the new user turn
          finalizeUnifiedAssistantTurn(currentAssistantTurn, conversationTurns, true);
          currentAssistantTurn = null;

          const prevTurn = conversationTurns[conversationTurns.length - 1];
          if (
            prevTurn &&
            prevTurn.type === 'user' &&
            String(prevTurn.text || '').trim() === cleanUserTxt &&
            getImageFingerprint(prevTurn.imageUrl) === userImgFp
          ) {
            continue;
          }

          if (userImgFp) {
            displayedImageFingerprints.add(userImgFp);
          }

          conversationTurns.push({
            type: 'user',
            id: 'user-turn-' + (m.id || i),
            text: parsedUser.text,
            imageUrl: parsedUser.imageUrl || '',
            imageName: parsedUser.imageName || '',
            reaction: latestMessageReactions[cleanUserTxt] || '',
            started_at: m.created_at,
            created_at: m.created_at,
          });
        } else if (m.role === 'assistant') {
          const parsed = parseMessageForChat(m.content, toolResultByCallId);
          const incomingText = String(parsed.text || '').trim();
          const isStandaloneStringMsg =
            typeof m.content === 'string' && Boolean(incomingText) && !/^\[Action:\s*[a-z0-9_]+\]$/i.test(m.content.trim());

          if (currentAssistantTurn) {
            const existingTurnText = String(currentAssistantTurn.text || '').trim();
            const prevEndMs = currentAssistantTurn.created_at ? new Date(currentAssistantTurn.created_at).getTime() : 0;
            const currMsgMs = m.created_at ? new Date(m.created_at).getTime() : 0;
            const isProactiveBoundary =
              incomingText.startsWith('✨ **Proactive Check-In') ||
              existingTurnText.startsWith('✨ **Proactive Check-In');
            const isNewTurnAfterCompletion =
              Boolean(currentAssistantTurn.turnCompleted) &&
              Boolean(incomingText) &&
              incomingText.toLowerCase() !== existingTurnText.toLowerCase();
            const isLargeTimeGap =
              prevEndMs > 0 && currMsgMs > 0 && currMsgMs - prevEndMs > 5 * 60 * 1000;

            if (isProactiveBoundary || isNewTurnAfterCompletion || isLargeTimeGap) {
              finalizeUnifiedAssistantTurn(currentAssistantTurn, conversationTurns, true);
              currentAssistantTurn = null;
            }
          }

          if (!currentAssistantTurn) {
            currentAssistantTurn = {
              type: 'assistant',
              id: 'assistant-turn-' + (m.id || i),
              text: '',
              steps: [],
              images: [],
              files: [],
              upiCards: [],
              hasScreenshotTool: false,
              turnCompleted: false,
              askUserPrompt: null,
              started_at: m.created_at,
              created_at: m.created_at,
            };
          }
          if (!currentAssistantTurn.files) {
            currentAssistantTurn.files = [];
          }
          if (!currentAssistantTurn.upiCards) {
            currentAssistantTurn.upiCards = [];
          }
          if (!currentAssistantTurn.started_at && m.created_at) {
            currentAssistantTurn.started_at = m.created_at;
          }
          if (m.created_at) {
            currentAssistantTurn.created_at = m.created_at;
          }
          if (parsed.hasScreenshotTool) {
            currentAssistantTurn.hasScreenshotTool = true;
          }
          if (parsed.hasFinishTool || isStandaloneStringMsg) {
            currentAssistantTurn.turnCompleted = true;
          }
          if (parsed.askUserPrompt) {
            currentAssistantTurn.askUserPrompt = parsed.askUserPrompt;
          }

          if (Array.isArray(parsed.assistantImages) && parsed.assistantImages.length > 0) {
            for (const imgObj of parsed.assistantImages) {
              const fp = getImageFingerprint(imgObj.url);
              if (fp && !displayedImageFingerprints.has(fp)) {
                displayedImageFingerprints.add(fp);
                currentAssistantTurn.images.push(imgObj);
              }
            }
          }

          if (Array.isArray(parsed.assistantFiles) && parsed.assistantFiles.length > 0) {
            for (const fObj of parsed.assistantFiles) {
              if (!currentAssistantTurn.files.some((existing) => existing.url === fObj.url && existing.name === fObj.name)) {
                currentAssistantTurn.files.push(fObj);
              }
            }
          }

          if (Array.isArray(parsed.assistantUpiCards) && parsed.assistantUpiCards.length > 0) {
            for (const uObj of parsed.assistantUpiCards) {
              const uKey = (uObj.upiUri || '') + ':' + (uObj.amount || '') + ':' + getImageFingerprint(uObj.imageDataUrl);
              if (
                !currentAssistantTurn.upiCards.some(
                  (existing) =>
                    ((existing.upiUri || '') + ':' + (existing.amount || '') + ':' + getImageFingerprint(existing.imageDataUrl)) === uKey
                )
              ) {
                currentAssistantTurn.upiCards.push(uObj);
              }
            }
          }

          if (parsed.richSteps && parsed.richSteps.length > 0) {
            for (const st of parsed.richSteps) {
              const prev = currentAssistantTurn.steps[currentAssistantTurn.steps.length - 1];
              if (!prev || prev.title !== st.title || prev.badge !== st.badge) {
                currentAssistantTurn.steps.push(st);
              }
            }
          }

          if (incomingText) {
            const existingText = String(currentAssistantTurn.text || '').trim();
            if (!existingText) {
              currentAssistantTurn.text = incomingText;
            } else if (existingText.toLowerCase() !== incomingText.toLowerCase()) {
              // If the earlier text was a short mid-task status/narration and a final answer/summary arrived,
              // demote the earlier status note into the steps list so only one clean assistant message is shown
              const isGenericAutoCaption = incomingText === 'Here is a fresh look at the page for you!';
              if (isGenericAutoCaption && existingText.length > 10) {
                // Keep the specific narration/summary already set on the turn
              } else {
                const alreadyInSteps = currentAssistantTurn.steps.some(
                  (s) => String((typeof s === 'string' ? s : s?.title) || '').trim().toLowerCase() === existingText.toLowerCase()
                );
                if (!alreadyInSteps && existingText.length <= 200 && !existingText.startsWith('❓')) {
                  currentAssistantTurn.steps.push({
                    badge: 'Update',
                    title: existingText,
                    detail: '',
                    output: '',
                    reasoning: '',
                    toolName: 'agent_status',
                  });
                }
                currentAssistantTurn.text = incomingText;
              }
            }
          }
        }
      }

      // If task is idle (or currentAssistantTurn already has a completed text message or askUserPrompt), finalize the trailing assistant turn
      let livePendingSteps = [];
      let livePendingImages = [];
      if (currentAssistantTurn) {
        if (
          String(currentAssistantTurn.text || '').trim() ||
          currentAssistantTurn.askUserPrompt ||
          (currentAssistantTurn.upiCards && currentAssistantTurn.upiCards.length > 0) ||
          (!isRunning && !optimisticUserPrompt)
        ) {
          finalizeUnifiedAssistantTurn(currentAssistantTurn, conversationTurns, true);
          currentAssistantTurn = null;
        } else {
          livePendingSteps = currentAssistantTurn.steps.slice();
          livePendingImages = currentAssistantTurn.images.slice();
          currentAssistantTurn = null;
        }
      }

      // If the backend has an active pendingAskUser waiting right now and no trailing assistant turn has it yet, surface it immediately
      if (latestPendingAskUser && latestPendingAskUser.question && !optimisticUserPrompt) {
        const lastTurn = conversationTurns[conversationTurns.length - 1];
        if (lastTurn && (lastTurn.type === 'assistant' || lastTurn.type === 'steps_only')) {
          if (!lastTurn.askUserPrompt) {
            lastTurn.askUserPrompt = latestPendingAskUser;
            lastTurn.type = 'assistant';
          }
        } else {
          const nowIso = new Date().toISOString();
          conversationTurns.push({
            type: 'assistant',
            id: 'live-pending-ask-turn',
            text: '❓ ' + latestPendingAskUser.question,
            steps: livePendingSteps.splice(0, livePendingSteps.length),
            images: livePendingImages.splice(0, livePendingImages.length),
            files: [],
            upiCards: [],
            hasScreenshotTool: false,
            askUserPrompt: latestPendingAskUser,
            started_at: nowIso,
            created_at: nowIso,
          });
        }
      }

      // Append any queued tasks waiting in messageQueues with their 👍 reaction badge
      if (Array.isArray(latestQueuedTasks) && latestQueuedTasks.length > 0) {
        for (let qIdx = 0; qIdx < latestQueuedTasks.length; qIdx++) {
          const cleanQ = String(latestQueuedTasks[qIdx] || '').trim();
          if (!cleanQ) continue;
          conversationTurns.push({
            type: 'user',
            id: 'queued-user-turn-' + qIdx,
            text: cleanQ,
            imageUrl: '',
            imageName: '',
            reaction: latestMessageReactions[cleanQ] || '👍',
            isQueued: true,
            started_at: null,
            created_at: null,
          });
        }
      }

      // Helper to match richEvents (upi_qr, photo, file) to the exact chronological assistant turn in conversationTurns
      let firstRawMsgMs = 0;
      for (let rIdx = 0; rIdx < rawList.length; rIdx++) {
        const tMs = rawList[rIdx]?.created_at ? new Date(rawList[rIdx].created_at).getTime() : 0;
        if (Number.isFinite(tMs) && tMs > 0) {
          firstRawMsgMs = tMs;
          break;
        }
      }

      function findMatchingAssistantTurnForEvent(evCreatedAt) {
        const evMs = evCreatedAt ? new Date(evCreatedAt).getTime() : 0;
        if (evMs > 0 && firstRawMsgMs > 0 && evMs < firstRawMsgMs - 60000) {
          return { turn: null, isExpiredHistory: true };
        }
        const assistantTurns = conversationTurns.filter(
          (t) => t && (t.type === 'assistant' || t.type === 'steps_only')
        );
        if (assistantTurns.length === 0) {
          return { turn: null, isExpiredHistory: false };
        }
        if (evMs > 0 && Number.isFinite(evMs)) {
          // Pass 1: Direct overlap with an assistant turn's [startMs - 15s, endMs + 60s] window
          let bestOverlapTurn = null;
          let bestOverlapDist = Infinity;
          for (const t of assistantTurns) {
            const sMs = t.started_at ? new Date(t.started_at).getTime() : t.created_at ? new Date(t.created_at).getTime() : 0;
            const eMs = t.created_at ? new Date(t.created_at).getTime() : sMs;
            if (sMs > 0 && evMs >= sMs - 15000 && evMs <= eMs + 60000) {
              const dist = evMs < sMs ? sMs - evMs : evMs > eMs ? evMs - eMs : 0;
              if (dist < bestOverlapDist) {
                bestOverlapDist = dist;
                bestOverlapTurn = t;
              }
            }
          }
          if (bestOverlapTurn) {
            return { turn: bestOverlapTurn, isExpiredHistory: false };
          }

          // Pass 2: If there is any turn in conversationTurns that occurred after evMs + 5s, ev is a historical event
          // and must be anchored to its nearest historical assistant turn rather than sinking below newer turns
          let hasSubsequentTurnAfterEvent = false;
          for (const t of conversationTurns) {
            const tMs = t?.created_at ? new Date(t.created_at).getTime() : t?.started_at ? new Date(t.started_at).getTime() : 0;
            if (tMs > evMs + 5000) {
              hasSubsequentTurnAfterEvent = true;
              break;
            }
          }
          if (hasSubsequentTurnAfterEvent) {
            let closestTurn = null;
            let closestDist = Infinity;
            for (const t of assistantTurns) {
              const sMs = t.started_at ? new Date(t.started_at).getTime() : t.created_at ? new Date(t.created_at).getTime() : 0;
              const eMs = t.created_at ? new Date(t.created_at).getTime() : sMs;
              if (sMs <= 0) continue;
              const dist = evMs < sMs ? sMs - evMs : evMs > eMs ? evMs - eMs : 0;
              if (dist < closestDist) {
                closestDist = dist;
                closestTurn = t;
              }
            }
            if (closestTurn) {
              return { turn: closestTurn, isExpiredHistory: false };
            }
          }
        }
        return { turn: null, isExpiredHistory: false };
      }

      // Associate UPI QR richEvents with their corresponding chronological assistant turn
      const consumedUpiEventIds = new Set();
      const displayedUpiCardKeys = new Set();
      for (const t of conversationTurns) {
        if (Array.isArray(t?.upiCards)) {
          for (const u of t.upiCards) {
            const uKey = (u.upiUri || '') + ':' + (u.amount || '') + ':' + getImageFingerprint(u.imageDataUrl);
            displayedUpiCardKeys.add(uKey);
          }
        }
      }
      if (Array.isArray(events)) {
        for (const ev of events) {
          if (!ev || ev.type !== 'upi_qr') continue;
          const uKey = (ev.upiUri || '') + ':' + (ev.amount || '') + ':' + getImageFingerprint(ev.imageDataUrl);
          if (displayedUpiCardKeys.has(uKey)) {
            consumedUpiEventIds.add(ev.id);
            continue;
          }
          const matched = findMatchingAssistantTurnForEvent(ev.createdAt);
          if (matched.isExpiredHistory) {
            consumedUpiEventIds.add(ev.id);
            continue;
          }
          if (matched.turn) {
            if (!Array.isArray(matched.turn.upiCards)) matched.turn.upiCards = [];
            matched.turn.upiCards.push(ev);
            displayedUpiCardKeys.add(uKey);
            consumedUpiEventIds.add(ev.id);
          }
        }
      }

      // Associate file richEvents with their corresponding chronological assistant turn
      const consumedFileEventIds = new Set();
      const displayedFileKeys = new Set();
      for (const t of conversationTurns) {
        if (Array.isArray(t?.files)) {
          for (const f of t.files) {
            displayedFileKeys.add((f.name || '') + ':' + (f.size || ''));
          }
        }
      }
      if (Array.isArray(events)) {
        for (const ev of events) {
          if (!ev || ev.type !== 'file' || !ev.fileDataUrl) continue;
          const fKey = (ev.fileName || '') + ':' + (ev.fileSize || '');
          if (displayedFileKeys.has(fKey)) {
            consumedFileEventIds.add(ev.id);
            continue;
          }
          const matched = findMatchingAssistantTurnForEvent(ev.createdAt);
          if (matched.isExpiredHistory) {
            consumedFileEventIds.add(ev.id);
            continue;
          }
          if (matched.turn) {
            if (!Array.isArray(matched.turn.files)) matched.turn.files = [];
            matched.turn.files.push({
              url: ev.fileDataUrl,
              name: ev.fileName || 'file.dat',
              size: ev.fileSize || '',
              fileType: ev.fileType || 'file',
              mimeType: ev.mimeType || '',
              caption: ev.caption || '',
            });
            displayedFileKeys.add(fKey);
            consumedFileEventIds.add(ev.id);
          }
        }
      }

      // Associate photo richEvents or fallback screenshot ONLY if their image fingerprint is not already displayed in any turn
      const photoEvents = Array.isArray(events)
        ? events.filter((ev) => ev && ev.type === 'photo' && ev.imageDataUrl)
        : [];
      const consumedPhotoEventIds = new Set();

      // Mark any photo richEvent whose image is already displayed via assistant_image as consumed immediately!
      for (const pe of photoEvents) {
        const peFp = getImageFingerprint(pe.imageDataUrl);
        if (peFp && displayedImageFingerprints.has(peFp)) {
          consumedPhotoEventIds.add(pe.id);
          continue;
        }
        const matched = findMatchingAssistantTurnForEvent(pe.createdAt);
        if (matched.isExpiredHistory) {
          consumedPhotoEventIds.add(pe.id);
          continue;
        }
        if (matched.turn) {
          if (!Array.isArray(matched.turn.images)) matched.turn.images = [];
          consumedPhotoEventIds.add(pe.id);
          if (peFp) displayedImageFingerprints.add(peFp);
          matched.turn.images.push({
            url: pe.imageDataUrl,
            caption:
              pe.caption &&
              !/browser\\s+screenshot|desktop\\s+screenshot|rendered\\s+image/i.test(pe.caption)
                ? pe.caption
                : '',
            name: 'Browser Screenshot',
          });
        }
      }

      const screenshotTurns = conversationTurns.filter(
        (t) =>
          (t.type === 'assistant' || t.type === 'steps_only') &&
          Boolean(t.hasScreenshotTool)
      );

      for (let sIdx = screenshotTurns.length - 1; sIdx >= 0; sIdx--) {
        const sTurn = screenshotTurns[sIdx];
        if (!Array.isArray(sTurn.images)) sTurn.images = [];
        if (sTurn.images.length === 0) {
          const availablePhoto = [...photoEvents]
            .reverse()
            .find((pe) => !consumedPhotoEventIds.has(pe.id) && !displayedImageFingerprints.has(getImageFingerprint(pe.imageDataUrl)));
          if (availablePhoto) {
            const fp = getImageFingerprint(availablePhoto.imageDataUrl);
            consumedPhotoEventIds.add(availablePhoto.id);
            if (fp) displayedImageFingerprints.add(fp);
            sTurn.images.push({
              url: availablePhoto.imageDataUrl,
              caption:
                availablePhoto.caption &&
                !/browser\\s+screenshot|desktop\\s+screenshot|rendered\\s+image/i.test(availablePhoto.caption)
                  ? availablePhoto.caption
                  : '',
              name: 'Browser Screenshot',
            });
          } else if (fallbackScreenshotDataUrl && sIdx === screenshotTurns.length - 1) {
            const fbFp = getImageFingerprint(fallbackScreenshotDataUrl);
            if (fbFp && !displayedImageFingerprints.has(fbFp)) {
              displayedImageFingerprints.add(fbFp);
              sTurn.images.push({
                url: fallbackScreenshotDataUrl,
                caption: '',
                name: 'Browser Screenshot',
              });
            }
          } else if (sIdx === screenshotTurns.length - 1 && !hasAttemptedHistoricalScreenshotFetch) {
            ensureHistoricalScreenshotLoaded();
          }
        }
      }

      if (
        conversationTurns.length === 0 &&
        liveStepLogs.length === 0 &&
        !isRunning &&
        !optimisticUserPrompt
      ) {
        askPromptsRegistry.clear();
        syncActiveAskModalTarget('', null, '', false);
        setChatEmptyStateLayout(true);
        patchChatContainerDom(container, [], activeChatId);
        return;
      }

      setChatEmptyStateLayout(false);
      stepGroupsRegistry.clear();

      function renderCollapsibleStepsPill(groupId, stepsList, turnMeta = {}) {
        if (!stepsList || stepsList.length === 0) return '';
        stepGroupsRegistry.set(groupId, { steps: stepsList, meta: turnMeta });

        const isExpandedInline = expandedStepGroups.has(groupId);
        const isInspectorActive = activeInspectorGroupId === groupId;
        const stepTitles = stepsList.map((s) => (typeof s === 'string' ? s : s.title || 'Action'));
        const actionOnlyCount = stepsList.length;
        const previewTrail =
          stepTitles.length <= 2
            ? stepTitles.join(' · ')
            : stepTitles[0] + ' · ' + stepTitles[stepTitles.length - 1];

        return \`
          <div class="w-full max-w-full my-1 select-none">
            <button
              type="button"
              onclick="openStepsInspectorDrawer('\${groupId}')"
              class="group inline-flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border \${
                isInspectorActive
                  ? 'border-[#E60076]/55 ring-2 ring-[#E60076]/12'
                  : 'border-zinc-200/90 hover:border-zinc-300'
              } shadow-2xs text-xs font-medium text-zinc-700 hover:text-zinc-950 transition-all cursor-pointer text-left max-w-full"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span class="font-semibold text-zinc-900 shrink-0 tabular-nums">\${actionOnlyCount} \${actionOnlyCount === 1 ? 'action' : 'actions'} taken</span>
                <span class="text-zinc-300 shrink-0">·</span>
                <span class="truncate max-w-[220px] sm:max-w-[460px] text-zinc-500 group-hover:text-zinc-700">\${escapeHtml(previewTrail)}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0 pl-1">
                <span class="text-[11px] font-semibold text-[#E60076] group-hover:underline">View</span>
                <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="15" y1="3" x2="15" y2="21"></line>
                </svg>
              </div>
            </button>

            \${
              isExpandedInline
                ? \`
              <div class="relative pl-5 py-2.5 my-1.5 max-w-2xl">
                <div class="absolute left-[7px] top-3 bottom-3 w-0.5 bg-zinc-300"></div>
                <div class="space-y-2.5">
                  \${stepsList
                    .map((st, sIdx) => {
                      const title = typeof st === 'string' ? st : st.title;
                      return \`
                        <div class="relative flex items-start gap-2.5 min-w-0">
                          <span class="w-2.5 h-2.5 rounded-full \${sIdx === stepsList.length - 1 ? 'bg-zinc-700' : 'bg-zinc-400'} ring-4 ring-white shrink-0 mt-1 -ml-[19px] z-10"></span>
                          <span class="text-xs text-zinc-700 leading-relaxed break-words min-w-0">\${escapeHtml(title)}</span>
                        </div>
                      \`;
                    })
                    .join('')}
                </div>
              </div>
            \`
                : ''
            }
          </div>
        \`;
      }

      function renderTurnImagesGrid(imagesList) {
        if (!Array.isArray(imagesList) || imagesList.length === 0) return '';
        return \`
          <div class="w-full max-w-2xl pt-1.5 space-y-2">
            \${imagesList
              .map(
                (imgObj) => \`
                <div
                  onclick="openImageLightbox('\${escapeHtml(imgObj.url)}', '\${escapeHtml(imgObj.caption || imgObj.name || 'Browser Screenshot')}')"
                  class="group relative rounded-2xl overflow-hidden border border-zinc-200/90 bg-white shadow-2xs cursor-pointer transition-all hover:border-zinc-300 hover:shadow-md inline-block max-w-full"
                >
                  <img
                    src="\${escapeHtml(imgObj.url)}"
                    alt="\${escapeHtml(imgObj.caption || imgObj.name || 'Browser Screenshot')}"
                    class="rounded-t-2xl max-h-72 sm:max-h-80 w-auto object-contain bg-zinc-50 block"
                  />
                  <div class="px-3 py-1.5 bg-white border-t border-zinc-100 flex items-center justify-between gap-3 text-[11px] text-zinc-600">
                    <span class="truncate font-medium">\${escapeHtml(imgObj.caption || imgObj.name || 'Browser Screenshot')}</span>
                    <span class="font-semibold text-[#E60076] group-hover:underline shrink-0 inline-flex items-center gap-1">
                      <span>Click for Fullscreen</span>
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
                    </span>
                  </div>
                </div>
              \`
              )
              .join('')}
          </div>
        \`;
      }

      function renderSingleFileCard(fObj) {
        if (!fObj || !fObj.url) return '';
        const rawName = String(fObj.name || 'document.dat');
        const ext = rawName.split('.').pop()?.toUpperCase() || 'FILE';
        const fileType = String(fObj.fileType || '').toLowerCase();
        const safeUrl = escapeHtml(fObj.url);
        const safeName = escapeHtml(rawName);
        const safeSize = escapeHtml(fObj.size || '');

        if (fileType === 'pdf' || ext === 'PDF') {
          return \`
            <div class="w-full max-w-md rounded-2xl border border-red-200/90 bg-white p-3.5 shadow-2xs space-y-2.5 transition-all hover:border-red-300 hover:shadow-sm">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-9 h-9 rounded-xl bg-red-50 text-red-600 border border-red-200/80 flex items-center justify-center shrink-0 font-bold text-[11px]">
                    PDF
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-semibold text-zinc-900 truncate" title="\${safeName}">\${safeName}</div>
                    <div class="text-[11px] text-zinc-500">\${safeSize ? safeSize + ' · ' : ''}PDF Document</div>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <a
                    href="\${safeUrl}"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open PDF in new tab"
                    class="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                  >
                    View ↗
                  </a>
                  <a
                    href="\${safeUrl}"
                    download="\${safeName}"
                    title="Download PDF"
                    class="px-2.5 py-1 text-xs font-semibold text-white bg-zinc-900 hover:bg-black rounded-lg transition-colors cursor-pointer shadow-2xs"
                  >
                    Download
                  </a>
                </div>
              </div>
            </div>
          \`;
        }

        if (fileType === 'audio') {
          return \`
            <div class="w-full max-w-md rounded-2xl border border-violet-200/90 bg-white p-3.5 shadow-2xs space-y-2 transition-all hover:border-violet-300">
              <div class="flex items-center justify-between gap-2.5">
                <div class="flex items-center gap-2 min-w-0">
                  <div class="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/80 flex items-center justify-center shrink-0">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-semibold text-zinc-900 truncate">\${safeName}</div>
                    <div class="text-[11px] text-zinc-500">\${safeSize ? safeSize + ' · ' : ''}Audio File</div>
                  </div>
                </div>
                <a
                  href="\${safeUrl}"
                  download="\${safeName}"
                  class="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors shrink-0"
                >
                  Download
                </a>
              </div>
              <audio controls preload="metadata" class="w-full h-8 mt-1 rounded-lg" src="\${safeUrl}"></audio>
            </div>
          \`;
        }

        if (fileType === 'video') {
          return \`
            <div class="w-full max-w-md rounded-2xl border border-blue-200/90 bg-white p-3 shadow-2xs space-y-2 transition-all hover:border-blue-300">
              <div class="flex items-center justify-between gap-2.5">
                <div class="flex items-center gap-2 min-w-0">
                  <div class="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shrink-0">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-semibold text-zinc-900 truncate">\${safeName}</div>
                    <div class="text-[11px] text-zinc-500">\${safeSize ? safeSize + ' · ' : ''}Video Clip</div>
                  </div>
                </div>
                <a
                  href="\${safeUrl}"
                  download="\${safeName}"
                  class="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors shrink-0"
                >
                  Download
                </a>
              </div>
              <video controls playsinline preload="metadata" class="w-full max-h-64 rounded-xl bg-black object-contain mt-1" src="\${safeUrl}"></video>
            </div>
          \`;
        }

        return \`
          <div class="w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white p-3.5 shadow-2xs flex items-center justify-between gap-3 transition-all hover:border-zinc-300 hover:shadow-xs">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200/80 flex items-center justify-center shrink-0 font-bold text-[10px] uppercase">
                \${escapeHtml(ext.slice(0, 4))}
              </div>
              <div class="min-w-0">
                <div class="text-xs sm:text-sm font-semibold text-zinc-900 truncate" title="\${safeName}">\${safeName}</div>
                <div class="text-[11px] text-zinc-500">\${safeSize ? safeSize + ' · ' : ''}\${escapeHtml(ext)} File</div>
              </div>
            </div>
            <a
              href="\${safeUrl}"
              download="\${safeName}"
              title="Download file"
              class="px-3 py-1 text-xs font-semibold text-zinc-800 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              Download
            </a>
          </div>
        \`;
      }

      function renderTurnFilesGrid(filesList) {
        if (!Array.isArray(filesList) || filesList.length === 0) return '';
        return \`
          <div class="w-full max-w-2xl pt-1.5 space-y-2">
            \${filesList.map((fObj) => renderSingleFileCard(fObj)).join('')}
          </div>
        \`;
      }

      function renderSingleUpiQrCard(ev) {
        if (!ev) return '';
        return \`
          <div class="max-w-full sm:max-w-md w-full p-4 rounded-2xl glass-panel space-y-3 text-zinc-900">
            <div class="flex items-center justify-between border-b border-zinc-200/80 pb-2">
              <span class="text-xs font-bold text-zinc-900">UPI Payment QR</span>
              <span class="text-xs font-bold text-[#E60076] tabular-nums">\${ev.amount ? '₹' + escapeHtml(ev.amount) : 'UPI'}</span>
            </div>
            \${
              ev.imageDataUrl
                ? \`<img
                    src="\${ev.imageDataUrl}"
                    alt="UPI QR Code"
                    onclick="openImageLightbox('\${escapeHtml(ev.imageDataUrl)}', 'UPI Payment QR Code')"
                    class="w-48 h-48 sm:w-52 sm:h-52 mx-auto rounded-xl border border-zinc-200/80 p-2 bg-white shadow-2xs cursor-pointer hover:scale-[1.02] transition-transform"
                  />\`
                : ''
            }
            <div class="text-xs space-y-1 bg-white/80 p-3 rounded-xl border border-zinc-200/80 break-words">
              \${ev.payeeName ? \`<div><span class="font-semibold text-zinc-600">Payee:</span> \${escapeHtml(ev.payeeName)}</div>\` : ''}
              \${ev.payeeVpa ? \`<div class="tabular-nums"><span class="font-semibold text-zinc-600">UPI ID:</span> \${escapeHtml(ev.payeeVpa)}</div>\` : ''}
              \${ev.amount ? \`<div class="tabular-nums"><span class="font-semibold text-zinc-600">Amount:</span> ₹\${escapeHtml(ev.amount)}</div>\` : ''}
            </div>
            <div class="grid grid-cols-2 gap-2 pt-1">
              \${ev.payUrl ? \`<a href="\${escapeHtml(ev.payUrl)}" target="_blank" class="col-span-2 text-center py-2.5 px-4 rounded-xl glass-btn-primary font-semibold text-xs text-white flex items-center justify-center gap-2 shadow-xs hover:shadow-sm transition-all cursor-pointer"><svg class="w-4 h-4 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 3L6 13h6l-1.5 8L18 11h-6l1.5-8z"/></svg><span>Tap to Pay with Any UPI App</span></a>\` : ''}
              \${ev.gpayUrl ? \`<a href="\${escapeHtml(ev.gpayUrl)}" target="_blank" class="text-center py-2 px-3 rounded-xl bg-white hover:bg-zinc-50 active:bg-zinc-100 border border-zinc-200/90 text-zinc-800 font-semibold text-xs flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs transition-all cursor-pointer"><svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"/></svg><span>Google Pay</span></a>\` : ''}
              \${ev.phonepeUrl ? \`<a href="\${escapeHtml(ev.phonepeUrl)}" target="_blank" class="text-center py-2 px-3 rounded-xl bg-white hover:bg-zinc-50 active:bg-zinc-100 border border-zinc-200/90 text-zinc-800 font-semibold text-xs flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs transition-all cursor-pointer"><svg class="w-4 h-4 shrink-0 rounded-full shadow-2xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ffffff"/><path fill="#5F259F" d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243C1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433m-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"/></svg><span>PhonePe</span></a>\` : ''}
            </div>
          </div>
        \`;
      }

      function renderTurnUpiCards(upiCardsList) {
        if (!Array.isArray(upiCardsList) || upiCardsList.length === 0) return '';
        return \`
          <div class="w-full max-w-2xl pt-1.5 space-y-2.5">
            \${upiCardsList.map((ev) => renderSingleUpiQrCard(ev)).join('')}
          </div>
        \`;
      }

      askPromptsRegistry.clear();
      let latestUnansweredAskCandidate = null;

      function renderAskUserStatusPill(cardId, askPrompt, isAnswered, userAnswer, isSkippedForNewTask = false) {
        const cleanUserAnswer = stripInternalNudgeDirectiveForChat(String(userAnswer || '').trim());
        const isCurrentlyOpen = activeAskModalKey === cardId && !isAskModalMinimized;

        if (isSkippedForNewTask) {
          return \`
            <div class="pt-1 flex items-center gap-2 flex-wrap">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200/80 text-xs font-medium">
                <span class="truncate max-w-xs sm:max-w-md">Skipped · Started new task</span>
              </span>
              <button
                type="button"
                onclick='reopenAskModalForKey(\${JSON.stringify(cardId)})'
                class="text-xs font-medium text-[#D61F7C] hover:text-[#B8005E] transition-colors cursor-pointer"
              >
                Reply
              </button>
            </div>
          \`;
        }

        if (isAnswered) {
          return \`
            <div class="pt-1 flex items-center gap-2 flex-wrap">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF2F8] text-[#BE185D] border border-[#FBCFE8] text-xs font-medium">
                <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span class="truncate max-w-xs sm:max-w-md">\${escapeHtml(cleanUserAnswer || 'Answered')}</span>
              </span>
              <button
                type="button"
                onclick='reopenAskModalForKey(\${JSON.stringify(cardId)})'
                class="text-xs font-medium text-[#D61F7C] hover:text-[#B8005E] transition-colors cursor-pointer"
              >
                Change
              </button>
            </div>
          \`;
        }

        return \`
          <div class="pt-1 flex items-center gap-2">
            <button
              type="button"
              onclick='reopenAskModalForKey(\${JSON.stringify(cardId)})'
              class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full \${
                isCurrentlyOpen
                  ? 'bg-[#FCE7F3] text-[#BE185D] border border-[#F9A8D4]'
                  : 'bg-[#E60076] hover:bg-[#CC0069] active:bg-[#B8005E] text-white border border-[#E60076] shadow-[0_2px_8px_rgba(230,0,118,0.22)]'
              } text-xs font-semibold transition-all cursor-pointer"
            >
              <span class="w-1.5 h-1.5 rounded-full \${isCurrentlyOpen ? 'bg-[#E60076]' : 'bg-[#FBCFE8]'} animate-pulse"></span>
              <span>\${isCurrentlyOpen ? 'Choose an option below ↓' : 'Tap to reply'}</span>
            </button>
          </div>
        \`;
      }

      const blocks = [];
      for (let tIdx = 0; tIdx < conversationTurns.length; tIdx++) {
        const turn = conversationTurns[tIdx];
        const blockKey = turn.id || ('turn-' + tIdx);
        let blockHtml = '';
        if (turn.type === 'user') {
          blockHtml = \`
            <div class="max-w-4xl w-full mx-auto flex flex-col items-end min-w-0 my-1.5">
              <div class="max-w-[78%] sm:max-w-md px-4 py-2.5 rounded-2xl rounded-tr-xs bg-[#F9C2DE] text-zinc-900 space-y-2 relative">
                \${
                  turn.reaction
                    ? \`<div class="absolute -top-2.5 -left-1.5 z-10"><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-zinc-900 border border-zinc-200 text-xs shadow-xs font-semibold select-none" title="Queued for execution">\${escapeHtml(turn.reaction)}</span></div>\`
                    : ''
                }
                \${
                  turn.imageUrl
                    ? \`<div
                        onclick="openImageLightbox('\${escapeHtml(turn.imageUrl)}', '\${escapeHtml(turn.imageName || 'Shared Image')}')"
                        class="group rounded-xl overflow-hidden border border-zinc-200/90 bg-zinc-50 max-w-xs sm:max-w-sm cursor-pointer transition-all hover:border-zinc-300"
                      >
                        <img src="\${escapeHtml(turn.imageUrl)}" alt="\${escapeHtml(turn.imageName || 'Shared Image')}" class="w-full max-h-56 object-contain" />
                        <div class="px-2.5 py-1 text-[11px] text-zinc-600 flex items-center justify-between gap-2 bg-white border-t border-zinc-100">
                          <span class="truncate">\${escapeHtml(turn.imageName || 'Shared Image')}</span>
                          <span class="text-[#E60076] font-semibold shrink-0">Fullscreen ↗</span>
                        </div>
                      </div>\`
                    : ''
                }
                \${turn.text ? \`<div class="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed text-zinc-900">\${escapeHtml(turn.text)}</div>\` : ''}
              </div>
              \${
                turn.created_at
                  ? \`<div class="text-[11px] text-zinc-400 font-normal mt-1 mr-1 tabular-nums" title="\${escapeHtml(formatMessageDateExact(turn.created_at))}">\${formatMessageDate(turn.created_at)}</div>\`
                  : ''
              }
            </div>
          \`;
        } else if (turn.type === 'steps_only') {
          blockHtml = \`
            <div class="max-w-4xl w-full mx-auto flex flex-col items-start min-w-0 my-1.5">
              \${renderCollapsibleStepsPill(blockKey, turn.steps, { created_at: turn.created_at, images: turn.images })}
              \${renderTurnImagesGrid(turn.images)}
              \${renderTurnFilesGrid(turn.files)}
              \${renderTurnUpiCards(turn.upiCards)}
            </div>
          \`;
        } else if (turn.type === 'assistant') {
          let nextUserAnswer = '';
          let hasSubsequentUserTurn = false;
          let isSkippedForNewTask = false;
          if (turn.askUserPrompt) {
            let prevUserContext = '';
            for (let pIdx = tIdx - 1; pIdx >= 0; pIdx--) {
              if (conversationTurns[pIdx] && conversationTurns[pIdx].type === 'user') {
                prevUserContext = String(conversationTurns[pIdx].text || '');
                break;
              }
            }
            const turnStepsContext = Array.isArray(turn.steps)
              ? turn.steps
                  .map((s) =>
                    typeof s === 'string'
                      ? s
                      : [s?.title, s?.detail, s?.output, s?.reasoning].filter(Boolean).join(' ')
                  )
                  .join('\\n')
              : '';
            turn.askUserPrompt =
              normalizeClientAskUserPrompt(
                turn.askUserPrompt,
                turn.askUserPrompt.question,
                prevUserContext + '\\n' + String(turn.text || '') + '\\n' + turnStepsContext
              ) || turn.askUserPrompt;

            const firstImgUrl =
              Array.isArray(turn.images) && turn.images.length > 0 ? String(turn.images[0].url || '') : '';
            askPromptsRegistry.set(blockKey, {
              prompt: turn.askUserPrompt,
              imageUrl: firstImgUrl,
            });
            for (let nextIdx = tIdx + 1; nextIdx < conversationTurns.length; nextIdx++) {
              if (conversationTurns[nextIdx] && conversationTurns[nextIdx].type === 'user') {
                const candidateAnswer = stripInternalNudgeDirectiveForChat(
                  String(conversationTurns[nextIdx].text || '').trim()
                );
                if (/^\\/(?:nudge|stop|reset|start)\\b/i.test(candidateAnswer)) {
                  isSkippedForNewTask = true;
                } else {
                  hasSubsequentUserTurn = true;
                  nextUserAnswer = candidateAnswer;
                }
                break;
              }
            }
            if (!hasSubsequentUserTurn && !isSkippedForNewTask) {
              latestUnansweredAskCandidate = {
                key: blockKey,
                prompt: turn.askUserPrompt,
                imageUrl: firstImgUrl,
              };
            }
          }

          const cleanDisplayText = turn.askUserPrompt
            ? String(turn.text || '').replace(/^❓\\s*/, '').trim() || turn.askUserPrompt.question
            : turn.text;

          blockHtml = \`
            <div class="max-w-4xl w-full mx-auto flex flex-col items-start min-w-0 my-2 space-y-1.5">
              \${renderCollapsibleStepsPill(blockKey, turn.steps, { created_at: turn.created_at, images: turn.images })}
              <div class="text-xs sm:text-sm text-zinc-900 leading-relaxed space-y-2 break-words w-full">
                \${renderMarkdownText(cleanDisplayText)}
              </div>
              \${renderTurnImagesGrid(turn.images)}
              \${renderTurnFilesGrid(turn.files)}
              \${renderTurnUpiCards(turn.upiCards)}
              \${
                turn.askUserPrompt
                  ? renderAskUserStatusPill(
                      blockKey,
                      turn.askUserPrompt,
                      hasSubsequentUserTurn,
                      nextUserAnswer,
                      isSkippedForNewTask
                    )
                  : ''
              }
              <div class="flex items-center gap-2 mt-0.5 ml-1">
                \${
                  turn.created_at
                    ? \`<div class="text-[11px] text-zinc-400 font-normal tabular-nums" title="\${escapeHtml(formatMessageDateExact(turn.created_at))}">\${formatMessageDate(turn.created_at)}</div>\`
                    : ''
                }
                \${
                  cleanDisplayText
                    ? \`<button
                        type="button"
                        onclick="toggleSpeakAssistantText(\\\`\${escapeJsStr(cleanDisplayText)}\\\`, event)"
                        title="Read aloud with voice"
                        class="text-[11px] text-zinc-400 hover:text-zinc-700 flex items-center gap-1 transition-colors cursor-pointer select-none px-1.5 py-0.5 rounded hover:bg-zinc-100"
                      >
                        <svg class="w-3 h-3 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                        </svg>
                        <span>Listen</span>
                      </button>\`
                    : ''
                }
              </div>
            </div>
          \`;
        }
        if (blockHtml) {
          blocks.push({
            key: blockKey,
            html: blockHtml,
            sig: fastStringHash(blockHtml),
          });
        }
      }

      if (!optimisticUserPrompt && latestPendingAskUser && latestPendingAskUser.question) {
        const targetKey = latestUnansweredAskCandidate
          ? latestUnansweredAskCandidate.key
          : latestPendingAskUser.id || 'live-pending-ask-turn';
        const targetImg = latestUnansweredAskCandidate ? latestUnansweredAskCandidate.imageUrl : '';
        syncActiveAskModalTarget(targetKey, latestPendingAskUser, targetImg, false);
      } else if (!optimisticUserPrompt && latestUnansweredAskCandidate) {
        syncActiveAskModalTarget(
          latestUnansweredAskCandidate.key,
          latestUnansweredAskCandidate.prompt,
          latestUnansweredAskCandidate.imageUrl,
          false
        );
      } else if (!askPromptsRegistry.has(activeAskModalKey)) {
        syncActiveAskModalTarget('', null, '', false);
      }

      // Live expandable activity stream when a task is actively running
      if (isRunning || optimisticUserPrompt) {
        const combinedLiveSteps = [];
        for (const st of livePendingSteps) {
          const title = typeof st === 'string' ? st : st.title;
          if (!combinedLiveSteps.some((c) => c.title === title)) {
            combinedLiveSteps.push(
              typeof st === 'string' ? { badge: 'Live', title: st, detail: '', output: '', reasoning: '' } : st
            );
          }
        }
        if (Array.isArray(liveStepLogs)) {
          for (const item of liveStepLogs) {
            const txt = typeof item === 'string' ? item : item?.text || '';
            if (txt && !combinedLiveSteps.some((c) => c.title === txt)) {
              combinedLiveSteps.push({
                badge: 'Live',
                title: txt,
                detail: '',
                output: '',
                reasoning: '',
              });
            }
          }
        }
        if (combinedLiveSteps.length === 0) {
          combinedLiveSteps.push({
            badge: 'Live',
            title: 'Looking over your request...',
            detail: '',
            output: '',
            reasoning: '',
          });
        }

        const liveGroupId = 'live-activity-stream';
        stepGroupsRegistry.set(liveGroupId, {
          steps: combinedLiveSteps,
          meta: { isLive: true, images: livePendingImages },
        });
        const currentActiveStep = combinedLiveSteps[combinedLiveSteps.length - 1].title;

        const liveHtml = \`
          <div class="max-w-4xl w-full mx-auto flex flex-col items-start min-w-0 my-2 select-none space-y-1.5">
            <button
              type="button"
              onclick="openStepsInspectorDrawer('\${liveGroupId}')"
              class="group inline-flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 shadow-2xs text-xs sm:text-sm font-medium text-zinc-800 hover:text-zinc-950 transition-all cursor-pointer text-left max-w-full"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full bg-[#E60076] animate-pulse shrink-0"></span>
                <span class="truncate max-w-[260px] sm:max-w-md font-semibold text-zinc-900">\${escapeHtml(currentActiveStep)}</span>
                <span class="text-zinc-400 text-xs tabular-nums shrink-0">(\${combinedLiveSteps.length})</span>
              </div>
              <span class="text-[11px] font-semibold text-[#E60076] shrink-0">View →</span>
            </button>
            \${renderTurnImagesGrid(livePendingImages)}
          </div>
        \`;
        blocks.push({
          key: 'live-activity-block',
          html: liveHtml,
          sig: fastStringHash(liveHtml),
        });
      }

      // Refresh open inspector drawer if it is currently open
      if (activeInspectorGroupId && stepGroupsRegistry.has(activeInspectorGroupId)) {
        renderInspectorDrawerContent(activeInspectorGroupId);
      }

      // Render any trailing unconsumed live rich events (emitted during an active in-flight turn after the last finalized turn)
      for (let eIdx = 0; eIdx < events.length; eIdx++) {
        const ev = events[eIdx];
        if (!ev) continue;
        const evKey = 'rich-event-' + (ev.id || eIdx);
        if (ev.type === 'upi_qr' && !consumedUpiEventIds.has(ev.id)) {
          const qrHtml = \`
            <div class="max-w-4xl w-full mx-auto flex justify-start min-w-0 my-2">
              \${renderSingleUpiQrCard(ev)}
            </div>
          \`;
          blocks.push({ key: evKey, html: qrHtml, sig: fastStringHash(qrHtml) });
        } else if (ev.type === 'photo' && ev.imageDataUrl && !consumedPhotoEventIds.has(ev.id)) {
          const evFp = getImageFingerprint(ev.imageDataUrl);
          if (evFp && displayedImageFingerprints.has(evFp)) {
            continue;
          }
          if (evFp) displayedImageFingerprints.add(evFp);
          const cleanCap =
            ev.caption && !/browser\\s+screenshot|desktop\\s+screenshot|rendered\\s+image/i.test(ev.caption)
              ? ev.caption
              : '';
          const photoHtml = \`
            <div class="max-w-4xl w-full mx-auto flex justify-start min-w-0 my-2">
              <div
                onclick="openImageLightbox('\${escapeHtml(ev.imageDataUrl)}', '\${escapeHtml(cleanCap || 'Browser Screenshot')}')"
                class="group max-w-full sm:max-w-2xl rounded-2xl overflow-hidden border border-zinc-200/90 bg-white shadow-2xs cursor-pointer transition-all hover:border-zinc-300 hover:shadow-md"
              >
                <img src="\${ev.imageDataUrl}" alt="Screenshot" class="max-h-72 sm:max-h-80 w-auto object-contain bg-zinc-50 block" />
                <div class="px-3 py-1.5 bg-white border-t border-zinc-100 flex items-center justify-between gap-3 text-[11px] text-zinc-600">
                  <span class="truncate font-medium">\${escapeHtml(cleanCap || 'Browser Screenshot')}</span>
                  <span class="font-semibold text-[#E60076] group-hover:underline shrink-0">Click for Fullscreen ↗</span>
                </div>
              </div>
            </div>
          \`;
          blocks.push({ key: evKey, html: photoHtml, sig: fastStringHash(photoHtml) });
        } else if (ev.type === 'file' && ev.fileDataUrl && !consumedFileEventIds.has(ev.id)) {
          const fileHtml = \`
            <div class="max-w-4xl w-full mx-auto flex justify-start min-w-0 my-2">
              \${renderSingleFileCard({
                url: ev.fileDataUrl,
                name: ev.fileName || 'file.dat',
                size: ev.fileSize || '',
                fileType: ev.fileType || 'file',
                mimeType: ev.mimeType || '',
                caption: ev.caption || '',
              })}
            </div>
          \`;
          blocks.push({ key: evKey, html: fileHtml, sig: fastStringHash(fileHtml) });
        }
      }

      const wasNearBottomBeforePatch = isUserNearChatBottom;
      const didDomChange = patchChatContainerDom(container, blocks, activeChatId);
      const isUserActivelyScrolling = Date.now() - lastUserScrollInteractionAt < 1200;

      if (forceScrollToBottom || (didDomChange && wasNearBottomBeforePatch && !isUserActivelyScrolling)) {
        container.scrollTop = container.scrollHeight;
        isUserNearChatBottom = true;
      }
    }

    let pendingChatImageAttachment = null;

    function compressImageFileToDataUrl(file, maxDim = 1600, quality = 0.84) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const rawDataUrl = String(reader.result || '');
          const img = new Image();
          img.onload = () => {
            try {
              let width = img.naturalWidth || img.width;
              let height = img.naturalHeight || img.height;
              if (width > maxDim || height > maxDim) {
                if (width >= height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                resolve({ dataUrl: rawDataUrl, mimeType: file.type || 'image/jpeg', name: file.name || 'image.jpg' });
                return;
              }
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              const compressedUrl = canvas.toDataURL('image/jpeg', quality);
              resolve({
                dataUrl: compressedUrl,
                mimeType: 'image/jpeg',
                name: file.name || 'shared-image.jpg',
              });
            } catch (err) {
              resolve({ dataUrl: rawDataUrl, mimeType: file.type || 'image/jpeg', name: file.name || 'image.jpg' });
            }
          };
          img.onerror = () => reject(new Error('Could not decode image file'));
          img.src = rawDataUrl;
        };
        reader.onerror = () => reject(new Error('Could not read image file'));
        reader.readAsDataURL(file);
      });
    }

    async function attachChatImageFile(file) {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        showToast('Please select a valid image file (PNG, JPG, WEBP).');
        return;
      }
      try {
        const processed = await compressImageFileToDataUrl(file);
        pendingChatImageAttachment = processed;
        const bar = document.getElementById('chat-image-preview-bar');
        const thumb = document.getElementById('chat-image-preview-thumb');
        const nameEl = document.getElementById('chat-image-preview-name');
        if (thumb) thumb.src = processed.dataUrl;
        if (nameEl) nameEl.textContent = processed.name;
        if (bar) bar.classList.remove('hidden');
        const chatInput = document.getElementById('chat-input');
        if (chatInput) chatInput.focus();
      } catch (err) {
        showToast('Failed to load image attachment.');
      }
    }

    function handleChatImageSelected(event) {
      const file = event?.target?.files?.[0];
      if (file) {
        attachChatImageFile(file);
      }
    }

    function toggleChatAttachMenu(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const menu = document.getElementById('chat-attach-dropdown');
      const flyout = document.getElementById('chat-nudges-flyout');
      const icon = document.getElementById('chat-attach-icon');
      if (!menu) return;
      const isHidden = menu.classList.contains('hidden');
      if (isHidden) {
        menu.classList.remove('hidden');
        if (flyout) flyout.classList.add('hidden');
        if (icon) icon.classList.add('rotate-45');
        try {
          renderChatNudgesFlyoutList();
        } catch (err) {
          console.warn('Failed to render nudges flyout list:', err);
        }
      } else {
        menu.classList.add('hidden');
        if (flyout) flyout.classList.add('hidden');
        if (icon) icon.classList.remove('rotate-45');
      }
    }

    function closeChatAttachMenu() {
      const menu = document.getElementById('chat-attach-dropdown');
      const flyout = document.getElementById('chat-nudges-flyout');
      const icon = document.getElementById('chat-attach-icon');
      if (flyout) flyout.classList.add('hidden');
      if (menu && !menu.classList.contains('hidden')) {
        menu.classList.add('hidden');
        if (icon) icon.classList.remove('rotate-45');
      }
    }

    function isStealthModeEnabled() {
      try {
        return localStorage.getItem('windface_stealth_mode') === 'true';
      } catch {
        return false;
      }
    }

    function updateStealthModeUI() {
      const active = isStealthModeEnabled();
      const dot = document.getElementById('chat-attach-stealth-dot');
      const pill = document.getElementById('chat-stealth-mode-pill');
      const badge = document.getElementById('stealth-mode-menu-badge');
      const track = document.getElementById('stealth-mode-toggle-track');
      const thumb = document.getElementById('stealth-mode-toggle-thumb');
      const iconWrap = document.getElementById('stealth-mode-menu-icon-wrap');

      if (dot) {
        if (active) dot.classList.remove('hidden');
        else dot.classList.add('hidden');
      }
      if (pill) {
        if (active) {
          pill.classList.remove('hidden');
          pill.classList.add('inline-flex');
        } else {
          pill.classList.add('hidden');
          pill.classList.remove('inline-flex');
        }
      }
      if (badge) {
        badge.textContent = active ? 'ON' : 'OFF';
        badge.className = active
          ? 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-pink-100 text-[#E60076] uppercase tracking-wider'
          : 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-500 uppercase tracking-wider';
      }
      if (track) {
        track.className = active
          ? 'w-8 h-[18px] rounded-full bg-[#E60076] flex items-center p-0.5 transition-colors shrink-0'
          : 'w-8 h-[18px] rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0';
      }
      if (thumb) {
        thumb.className = active
          ? 'w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-3.5'
          : 'w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0';
      }
      if (iconWrap) {
        iconWrap.className = active
          ? 'w-7 h-7 rounded-lg bg-pink-50 text-[#E60076] border border-pink-200/80 flex items-center justify-center shrink-0 transition-colors'
          : 'w-7 h-7 rounded-lg bg-zinc-100 text-zinc-500 border border-zinc-200/60 flex items-center justify-center shrink-0 transition-colors';
      }
      if (typeof syncProfileModalPreferencesUI === 'function') syncProfileModalPreferencesUI();
    }

    function toggleStealthMode(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const current = isStealthModeEnabled();
      const next = !current;
      try {
        localStorage.setItem('windface_stealth_mode', String(next));
      } catch {}
      updateStealthModeUI();
      if (next) {
        showToast('🛡️ Stealth Mode enabled: Ultra-cautious. Risky actions & deletions prohibited.');
      } else {
        showToast('Stealth Mode revoked: Standard mode restored.');
      }
    }

    function revokeStealthMode(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      try {
        localStorage.setItem('windface_stealth_mode', 'false');
      } catch {}
      updateStealthModeUI();
      showToast('Stealth Mode revoked. You can retry your task in standard mode.');
    }

    let isVoiceRecording = false;
    let voiceSpeechRecognition = null;
    let isVoiceSpeakingNow = false;

    function isVoiceResponseEnabled() {
      try {
        return localStorage.getItem('windface_voice_mode') === 'true';
      } catch {
        return false;
      }
    }

    function setVoiceResponseEnabled(enabled) {
      try {
        localStorage.setItem('windface_voice_mode', enabled ? 'true' : 'false');
      } catch {}
      updateVoiceUI();
      if (typeof syncProfileModalPreferencesUI === 'function') syncProfileModalPreferencesUI();
    }

    function toggleVoiceModeAudioResponse(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const current = isVoiceResponseEnabled();
      setVoiceResponseEnabled(!current);
      if (!current) {
        showToast('🔊 Voice reply enabled: Windface will read its answers aloud.');
      } else {
        stopSpeaking();
        showToast('Voice reply disabled.');
      }
    }

    function turnOffVoiceMode(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      setVoiceResponseEnabled(false);
      stopSpeaking();
      showToast('Voice reply turned off.');
    }

    function updateVoiceUI() {
      const active = isVoiceResponseEnabled();
      const pill = document.getElementById('chat-voice-mode-pill');
      const voiceBtn = document.getElementById('chat-voice-btn');
      const voiceIcon = document.getElementById('chat-voice-icon');

      if (pill) {
        if (active) {
          pill.classList.remove('hidden');
          pill.classList.add('inline-flex');
        } else {
          pill.classList.add('hidden');
          pill.classList.remove('inline-flex');
        }
      }

      if (voiceBtn) {
        if (isVoiceRecording) {
          voiceBtn.className = 'w-9 h-9 rounded-full bg-red-500 hover:bg-red-600 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-md shrink-0 select-none animate-pulse';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-white pointer-events-none';
        } else if (active) {
          voiceBtn.className = 'w-9 h-9 rounded-full bg-[#FCE7F3] hover:bg-[#F9C2DE] active:scale-95 text-[#E60076] flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0 select-none border border-[#F9A8D4]/70';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-[#E60076] pointer-events-none';
        } else {
          voiceBtn.className = 'w-9 h-9 rounded-full bg-transparent hover:bg-zinc-100 active:bg-zinc-200 text-zinc-700 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer shrink-0 select-none';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-zinc-700 transition-colors pointer-events-none';
        }
      }
    }

    function toggleVoiceRecording(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (isVoiceRecording) {
        stopVoiceRecording(false);
      } else {
        startVoiceRecording();
      }
    }

    function startVoiceRecording() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        showToast('Speech recognition is not supported in this browser. Please type your message.');
        return;
      }

      try {
        if (voiceSpeechRecognition) {
          try { voiceSpeechRecognition.abort(); } catch {}
          voiceSpeechRecognition = null;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        const input = document.getElementById('chat-input');
        const recordingBar = document.getElementById('chat-voice-recording-bar');
        const transcriptEl = document.getElementById('chat-voice-transcript-text');

        let originalInputText = input ? input.value : '';

        recognition.onstart = () => {
          isVoiceRecording = true;
          updateVoiceUI();
          if (recordingBar) recordingBar.classList.remove('hidden');
          if (transcriptEl) transcriptEl.textContent = 'Listening to your voice...';
        };

        recognition.onresult = (e) => {
          let interimTranscript = '';
          let finalTranscript = '';
          for (let i = e.resultIndex; i < e.results.length; ++i) {
            if (e.results[i].isFinal) {
              finalTranscript += e.results[i][0].transcript;
            } else {
              interimTranscript += e.results[i][0].transcript;
            }
          }
          const spoken = (finalTranscript + ' ' + interimTranscript).trim();
          if (transcriptEl && spoken) {
            transcriptEl.textContent = spoken;
          }
          if (input && spoken) {
            input.value = originalInputText ? (originalInputText + ' ' + spoken) : spoken;
            handleChatInputAutoResize(input);
          }
        };

        recognition.onerror = (err) => {
          console.warn('Speech recognition error:', err);
          if (err && (err.error === 'not-allowed' || err.error === 'service-not-allowed')) {
            showToast('Microphone permission denied. Please allow microphone access.');
          } else {
            showToast('Microphone error: ' + (err?.error || 'could not capture voice'));
          }
          cancelVoiceRecording();
        };

        recognition.onend = () => {
          if (isVoiceRecording) {
            stopVoiceRecording(false);
          }
        };

        voiceSpeechRecognition = recognition;
        recognition.start();
      } catch (err) {
        console.warn('Failed to start speech recognition:', err);
        showToast('Could not start microphone.');
        cancelVoiceRecording();
      }
    }

    function stopVoiceRecording(shouldAutoSubmit = false) {
      if (voiceSpeechRecognition) {
        try { voiceSpeechRecognition.stop(); } catch {}
        voiceSpeechRecognition = null;
      }
      isVoiceRecording = false;
      const recordingBar = document.getElementById('chat-voice-recording-bar');
      if (recordingBar) recordingBar.classList.add('hidden');
      setVoiceResponseEnabled(true);
      updateVoiceUI();

      const input = document.getElementById('chat-input');
      if (input) {
        input.focus();
        if (shouldAutoSubmit && input.value.trim()) {
          const form = document.getElementById('chat-form');
          if (form) form.requestSubmit();
        }
      }
    }

    function cancelVoiceRecording() {
      if (voiceSpeechRecognition) {
        try { voiceSpeechRecognition.abort(); } catch {}
        voiceSpeechRecognition = null;
      }
      isVoiceRecording = false;
      const recordingBar = document.getElementById('chat-voice-recording-bar');
      if (recordingBar) recordingBar.classList.add('hidden');
      updateVoiceUI();
    }

    function cleanTextForSpeech(raw) {
      return String(raw || '')
        .replace(/\\x60{3}[\\s\\S]*?\\x60{3}/g, 'Code block omitted.')
        .replace(/\\x60([^\\x60]+)\\x60/g, '$1')
        .replace(/\\[([^\\]]+)\\]\\([^)]+\\)/g, '$1')
        .replace(/https?:\\/\\/\\S+/g, '')
        .replace(/[#*_~>|]/g, '')
        .replace(/\\s+/g, ' ')
        .trim();
    }

    function stopSpeaking() {
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
      isVoiceSpeakingNow = false;
    }

    function speakText(text) {
      if (!('speechSynthesis' in window)) return;
      stopSpeaking();
      const clean = cleanTextForSpeech(text);
      if (!clean) return;
      const toSpeak = clean.length > 400 ? clean.slice(0, 397) + '...' : clean;
      const utterance = new SpeechSynthesisUtterance(toSpeak);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';

      try {
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(
          (v) => (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Karen')) && v.lang.startsWith('en')
        ) || voices.find((v) => v.lang.startsWith('en'));
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }
      } catch {}

      utterance.onstart = () => {
        isVoiceSpeakingNow = true;
      };
      utterance.onend = () => {
        isVoiceSpeakingNow = false;
      };
      utterance.onerror = () => {
        isVoiceSpeakingNow = false;
      };

      window.speechSynthesis.speak(utterance);
    }

    function toggleSpeakAssistantText(text, event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (isVoiceSpeakingNow) {
        stopSpeaking();
        showToast('Playback stopped.');
      } else {
        speakText(text);
        showToast('🔊 Speaking message...');
      }
    }

    function toNudgeSlug(title) {
      const raw = String(title || 'nudge')
        .toLowerCase()
        .replace(/^[/]+/, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const parts = raw.split('-').filter(Boolean).slice(0, 3);
      return parts.join('-') || 'nudge';
    }

    function findMatchingNudgeBySlashToken(token) {
      const clean = String(token || '').replace(/^[/]+/, '').toLowerCase();
      if (!clean || clean === 'nudge' || clean === 'stop' || clean === 'reset') return null;
      return (
        agentNudgesList.find((n) => toNudgeSlug(n.title) === clean || String(n.id).toLowerCase() === clean) ||
        null
      );
    }

    function renderChatNudgesFlyoutList() {
      const container = document.getElementById('chat-nudges-flyout-list');
      if (!container) return;
      if (!Array.isArray(agentNudgesList) || agentNudgesList.length === 0) {
        container.innerHTML = \`
          <div class="px-3 py-2 text-xs text-zinc-400 select-none">
            No saved nudges yet
          </div>
        \`;
        return;
      }
      container.innerHTML = agentNudgesList
        .map((item) => {
          const slug = toNudgeSlug(item.title);
          const timeLabel = Array.isArray(item.timesOfDay) && item.timesOfDay[0] ? item.timesOfDay[0] : '09:00';
          return \`
            <button
              type="button"
              onclick="selectExistingNudgeFromFlyout('\${escapeJsStr(item.id)}')"
              class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer group"
              title="\${escapeHtml(item.instruction || item.title)}"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 text-zinc-500 group-hover:text-zinc-800 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="9" y1="13" x2="15" y2="13"/>
                  <line x1="9" y1="17" x2="13" y2="17"/>
                </svg>
                <span class="truncate">\${escapeHtml(slug)}</span>
              </div>
              <span class="text-[10px] font-mono text-zinc-400 group-hover:text-zinc-600 shrink-0">\${escapeHtml(timeLabel)}</span>
            </button>
          \`;
        })
        .join('');
    }

    function toggleNudgesFlyoutMenu(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const flyout = document.getElementById('chat-nudges-flyout');
      if (!flyout) return;
      try {
        renderChatNudgesFlyoutList();
      } catch (err) {
        console.warn('Failed to render nudges flyout list:', err);
      }
      flyout.classList.toggle('hidden');
    }

    function openNudgesFlyoutOnHover() {
      if (isMobileDevice()) return;
      const flyout = document.getElementById('chat-nudges-flyout');
      if (!flyout) return;
      try {
        renderChatNudgesFlyoutList();
      } catch (err) {
        console.warn('Failed to render nudges flyout list:', err);
      }
      flyout.classList.remove('hidden');
    }

    let selectedFlyoutNudgeId = null;

    function insertSlashNudgeCommand(commandText) {
      closeChatAttachMenu();
      const input = document.getElementById('chat-input');
      if (!input) return;
      const cmd = String(commandText || '/nudge').trim();
      selectedFlyoutNudgeId = null;
      const current = input.value.trim();
      if (!current || /^[/][a-z0-9_-]+$/i.test(current)) {
        input.value = cmd + ' ';
      } else if (!current.toLowerCase().startsWith(cmd.toLowerCase())) {
        const stripped = current.replace(/^[/][a-z0-9_-]+\\s*/i, '');
        input.value = cmd + ' ' + stripped;
      }
      syncChatInputSlashNudgeState(input);
      handleChatInputAutoResize(input);
      input.focus();
      try {
        const len = input.value.length;
        input.setSelectionRange(len, len);
      } catch {}
    }

    function selectExistingNudgeFromFlyout(nudgeId) {
      closeChatAttachMenu();
      const item = agentNudgesList.find((n) => n.id === nudgeId);
      if (!item) {
        insertSlashNudgeCommand('/nudge');
        return;
      }
      selectedFlyoutNudgeId = item.id;
      const slug = '/' + toNudgeSlug(item.title);
      const input = document.getElementById('chat-input');
      if (!input) return;
      input.value = slug + ' ';
      syncChatInputSlashNudgeState(input);
      handleChatInputAutoResize(input);
      input.focus();
      try {
        const len = input.value.length;
        input.setSelectionRange(len, len);
      } catch {}
    }

    function clearSlashNudgeCommand() {
      selectedFlyoutNudgeId = null;
      const input = document.getElementById('chat-input');
      if (input) {
        input.value = input.value.replace(/^\\s*[/][a-z0-9_-]+\\s*/i, '');
        syncChatInputSlashNudgeState(input);
        handleChatInputAutoResize(input);
        input.focus();
      }
    }

    function startNewNudgeInChat() {
      switchTab('chat');
      setTimeout(() => {
        insertSlashNudgeCommand('/nudge');
      }, 40);
    }

    function syncChatInputSlashNudgeState(el) {
      const input = el || document.getElementById('chat-input');
      const pill = document.getElementById('chat-slash-nudge-pill');
      const pillLabel = document.getElementById('chat-slash-nudge-pill-label');
      const pillSub = document.getElementById('chat-slash-nudge-pill-sub');
      if (!input) return;

      const raw = input.value || '';
      const match = raw.match(/^\\s*([/][a-z0-9_-]+)(?:\\s+(.*))?$/i);
      const token = match ? match[1] : '';
      const restText = match && match[2] ? match[2].trim() : '';
      const matchedNudge = token ? findMatchingNudgeBySlashToken(token) : null;
      const isSlashNudge = /^[/]nudge$/i.test(token) || Boolean(matchedNudge);

      // Highlight the slash token in blue inside the input when only the command is present (matches screenshot)
      if (isSlashNudge && !restText) {
        input.classList.remove('text-zinc-900');
        input.classList.add('text-blue-600', 'font-medium');
      } else {
        input.classList.remove('text-blue-600', 'font-medium');
        input.classList.add('text-zinc-900');
      }

      if (pill) {
        if (isSlashNudge) {
          pill.classList.remove('hidden');
          pill.classList.add('inline-flex');
          if (pillLabel) pillLabel.textContent = token.toLowerCase();
          if (pillSub) {
            pillSub.textContent = matchedNudge
              ? (Array.isArray(matchedNudge.timesOfDay) ? matchedNudge.timesOfDay.join(', ') : 'Saved nudge')
              : 'New daily task';
          }
        } else {
          pill.classList.add('hidden');
          pill.classList.remove('inline-flex');
        }
      }
    }

    function triggerAttachAction(type) {
      closeChatAttachMenu();
      if (type === 'nudge') {
        insertSlashNudgeCommand('/nudge');
        return;
      }
      if (type === 'camera') {
        const el = document.getElementById('chat-camera-input');
        if (el) el.click();
      } else if (type === 'file') {
        const el = document.getElementById('chat-file-input');
        if (el) el.click();
      } else {
        const el = document.getElementById('chat-image-input');
        if (el) el.click();
      }
    }

    function handleChatFileSelected(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      if (file.type && file.type.startsWith('image/')) {
        attachChatImageFile(file);
        return;
      }
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        showToast('Attached PDF: ' + file.name);
        const input = document.getElementById('chat-input');
        if (input && !input.value.trim()) {
          input.value = 'Review attached document: ' + file.name;
          handleChatInputAutoResize(input);
        }
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result;
          if (typeof content === 'string' && content.length < 20000) {
            const input = document.getElementById('chat-input');
            if (input) {
              input.value = (input.value ? input.value + '\\n\\n' : '') + '[Attached file: ' + file.name + ']\\n' + content.slice(0, 4000);
              handleChatInputAutoResize(input);
            }
            showToast('Loaded content from ' + file.name);
          } else {
            showToast('Attached file: ' + file.name);
          }
        };
        reader.readAsText(file);
      }
    }

    document.addEventListener('click', (e) => {
      const menu = document.getElementById('chat-attach-dropdown');
      const btn = document.getElementById('chat-attach-btn');
      if (menu && !menu.classList.contains('hidden')) {
        if (!menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
          closeChatAttachMenu();
        }
      }
    });

    function clearChatImageAttachment() {
      pendingChatImageAttachment = null;
      const fileInput = document.getElementById('chat-image-input');
      if (fileInput) fileInput.value = '';
      const cameraInput = document.getElementById('chat-camera-input');
      if (cameraInput) cameraInput.value = '';
      const docInput = document.getElementById('chat-file-input');
      if (docInput) docInput.value = '';
      const bar = document.getElementById('chat-image-preview-bar');
      if (bar) bar.classList.add('hidden');
      const thumb = document.getElementById('chat-image-preview-thumb');
      if (thumb) thumb.src = '';
    }

    document.addEventListener('paste', (e) => {
      const chatView = document.getElementById('view-chat');
      if (!chatView || chatView.classList.contains('hidden')) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            attachChatImageFile(file);
            showToast('Image attached from clipboard.');
            break;
          }
        }
      }
    });

    function isMobileDevice() {
      return (
        'ontouchstart' in window ||
        (navigator && navigator.maxTouchPoints > 0) ||
        window.innerWidth < 768 ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
      );
    }

    function handleChatInputAutoResize(el) {
      if (!el) return;
      syncChatInputSlashNudgeState(el);
      el.style.height = 'auto';
      const newHeight = Math.min(el.scrollHeight, 144);
      el.style.height = Math.max(newHeight, 26) + 'px';
    }

    function handleChatInputKeydown(event) {
      if (!event) return;
      if (event.key === 'Enter') {
        if (isMobileDevice()) {
          // On mobile devices, Return creates a new line in textarea without auto-submitting
          return;
        }
        if (!event.shiftKey) {
          event.preventDefault();
          const form = document.getElementById('chat-form') || (event.target && event.target.closest('form'));
          if (form) {
            form.requestSubmit();
          } else {
            handleChatSubmit(event);
          }
        }
      }
    }

    function updateSendOrStopButton(isRunning) {
      const btn = document.getElementById('chat-send-btn');
      if (!btn) return;
      if (isRunning) {
        btn.setAttribute('type', 'button');
        btn.setAttribute('title', 'Stop task');
        btn.setAttribute('aria-label', 'Stop task');
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          sendStopCommand();
        };
        btn.className = 'w-9 h-9 rounded-full bg-[#E60076] hover:bg-[#CC0069] active:bg-[#B8005E] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0';
        btn.innerHTML = \`
          <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        \`;
      } else {
        btn.setAttribute('type', 'submit');
        btn.setAttribute('title', 'Send message');
        btn.setAttribute('aria-label', 'Send message');
        btn.onclick = null;
        btn.className = 'w-9 h-9 rounded-full bg-[#E60076] hover:bg-[#CC0069] active:bg-[#B8005E] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0';
        btn.innerHTML = \`
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
        \`;
      }
    }

    async function handleChatSubmit(e) {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      if (!input) return;
      const rawInputText = input.value.trim();
      const attachedImage = pendingChatImageAttachment;
      if (!rawInputText && !attachedImage) return;

      // Check if user only typed "/nudge" with no task yet
      if (/^[/]nudge$/i.test(rawInputText)) {
        showToast('Type what you want Windface to do daily after /nudge');
        input.value = '/nudge ';
        syncChatInputSlashNudgeState(input);
        input.focus();
        return;
      }

      // Check if user selected/typed an existing nudge slug like "/morning"
      const slashMatch = rawInputText.match(/^([/][a-z0-9_-]+)(?:\\s+(.*))?$/i);
      const slashToken = slashMatch ? slashMatch[1] : '';
      const slashRemainder = slashMatch && slashMatch[2] ? slashMatch[2].trim() : '';
      const matchedSavedNudge = slashToken ? findMatchingNudgeBySlashToken(slashToken) : null;

      if (matchedSavedNudge && !slashRemainder && !attachedImage) {
        input.value = '';
        syncChatInputSlashNudgeState(input);
        if (input.style) input.style.height = 'auto';
        await runNudgeItemNow(matchedSavedNudge.id);
        return;
      }

      let text = rawInputText;
      let isNudgeSubmission = /^[/]nudge\\s+/i.test(rawInputText);
      if (matchedSavedNudge && slashRemainder) {
        text = '/nudge ' + matchedSavedNudge.title + ': ' + slashRemainder;
        isNudgeSubmission = true;
      }

      if (isVoiceRecording) {
        stopVoiceRecording(false);
      }

      input.value = '';
      syncChatInputSlashNudgeState(input);
      if (input.style) input.style.height = 'auto';
      clearChatImageAttachment();
      updateSendOrStopButton(true);

      const displayPromptText =
        text ||
        'Please inspect this image I shared. Read all visible details, and if it contains my personal profile or residential/delivery address, save those details to my Agent Memory.';

      const isBotSystemCommand = /^[/](?:stop|reset)\\b/i.test(text);
      if (!isBotSystemCommand) {
        optimisticUserPrompt = {
          text: displayPromptText,
          imageUrl: attachedImage ? attachedImage.dataUrl : '',
          imageName: attachedImage ? attachedImage.name : '',
          created_at: new Date().toISOString(),
        };
        if (lastChatDataSnapshot) {
          renderChatMessages(
            lastChatDataSnapshot.messages,
            lastChatDataSnapshot.richEvents,
            lastChatDataSnapshot.pendingUserMessage,
            lastChatDataSnapshot.liveStepLogs,
            true,
            true
          );
        }
      }

      try {
        const payload = {
          text,
          chatId: activeChatId > 0 ? activeChatId : undefined,
          nudgeMode: isNudgeSubmission,
          stealthMode: isStealthModeEnabled(),
          client: 'web-dashboard',
          viewport: 'desktop',
        };
        if (attachedImage) {
          payload.imageDataUrl = attachedImage.dataUrl;
          payload.imageMimeType = attachedImage.mimeType;
          payload.imageName = attachedImage.name;
        }
        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Windface-Client': 'web-dashboard' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.chatId) {
          activeChatId = Number(data.chatId);
        }
        if (isNudgeSubmission) {
          showToast('Saved to Nudges & running daily repetitive task!');
          loadNudgesData(false);
        } else if (data.message && isBotSystemCommand) {
          showToast(data.message);
        }
        await pollChatState(activeChatId, false);
        if (attachedImage) {
          setTimeout(() => loadMemoryContext(false), 3500);
        }
      } catch (err) {
        showToast('Failed to send message.');
      }
    }

    async function sendStopCommand() {
      try {
        await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: '/stop', chatId: activeChatId > 0 ? activeChatId : undefined }),
        });
        showToast('Stopping current task and pausing E2B session...');
        await pollChatState();
      } catch {}
    }

    async function sendResetCommand() {
      try {
        await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: '/reset', chatId: activeChatId > 0 ? activeChatId : undefined }),
        });
        showToast('Session, sandbox, and chat context reset.');
        await pollChatState();
      } catch {}
    }

    // 2. CONTROL CENTER: WEBSITE LOGINS & REVOKE ACCESS
    let isSyncingLogins = false;
    let loginStateGeneration = 0;
    const revokingDomainStates = {};
    const recentlyRevokedDomains = {};
    let currentControlFilter = 'all';
    const expandedControlDomains = new Set();
    let hasAutoExpandedFirstControlDomain = false;
    let revokeAllConfirmTimer = null;
    let isRevokeAllArmed = false;
    let isRevokingAll = false;

    const DEFAULT_CONTROL_GLOBAL_PERMS = {
      autoSignIn: true,
      saveNewLogins: true,
      askBeforePaying: true,
    };

    function getControlGlobalPerms() {
      try {
        const raw = localStorage.getItem('wf_control_global_perms');
        if (raw) {
          return Object.assign({}, DEFAULT_CONTROL_GLOBAL_PERMS, JSON.parse(raw));
        }
      } catch {}
      return Object.assign({}, DEFAULT_CONTROL_GLOBAL_PERMS);
    }

    function saveControlGlobalPerms(perms) {
      try {
        localStorage.setItem('wf_control_global_perms', JSON.stringify(perms));
      } catch {}
    }

    function getControlSitePermsMap() {
      try {
        const raw = localStorage.getItem('wf_control_site_perms');
        if (raw) return JSON.parse(raw) || {};
      } catch {}
      return {};
    }

    function getControlSitePerms(domain, item) {
      const map = getControlSitePermsMap();
      const stored = map[domain] || {};
      const defaultAuto = item ? item.autoRelogin !== false : true;
      return {
        autoSignIn: typeof stored.autoSignIn === 'boolean' ? stored.autoSignIn : defaultAuto,
      };
    }

    function setControlSitePerm(domain, key, value) {
      const map = getControlSitePermsMap();
      const current = map[domain] || {};
      current[key] = value;
      map[domain] = current;
      try {
        localStorage.setItem('wf_control_site_perms', JSON.stringify(map));
      } catch {}
    }

    // 2B. CONNECTIONS APP STORE: INDIAN & GLOBAL DAILY-LIFE CONSUMER APPS
    let connectionsViewMode = 'discover';
    let currentConsumerAppCategory = 'all';
    let connectingConsumerAppId = '';

    const CONSUMER_APP_CATEGORIES = [
      'Food & Quick Commerce',
      'Travel & Transit',
      'Govt & Identity',
      'Payments & Finance',
      'Shopping & Lifestyle',
      'Entertainment & OTT',
      'Health & Wellness',
      'Mobility & Telecom',
      'Global Daily',
    ];

    const CONSUMER_APPS_CATALOG = [
      // Food & Quick Commerce
      {
        id: 'swiggy',
        name: 'Swiggy',
        domain: 'swiggy.com',
        aliasDomains: ['www.swiggy.com'],
        loginUrl: 'https://www.swiggy.com/',
        category: 'Food & Quick Commerce',
        featured: true,
        authType: 'Phone OTP',
        brandBg: '#FFF4ED',
        brandText: '#EA580C',
        description: 'Order meals, track Instamart deliveries, and reorder past food baskets.',
        tasks: 'food delivery instamart groceries dinner lunch restaurant order',
      },
      {
        id: 'zomato',
        name: 'Zomato',
        domain: 'zomato.com',
        aliasDomains: ['www.zomato.com'],
        loginUrl: 'https://www.zomato.com/',
        category: 'Food & Quick Commerce',
        featured: true,
        authType: 'Phone OTP',
        brandBg: '#FEF2F2',
        brandText: '#DC2626',
        description: 'Order food, book dining tables, and track live restaurant deliveries.',
        tasks: 'food delivery dining restaurant table gold lunch dinner',
      },
      {
        id: 'blinkit',
        name: 'Blinkit',
        domain: 'blinkit.com',
        aliasDomains: ['www.blinkit.com'],
        loginUrl: 'https://blinkit.com/',
        category: 'Food & Quick Commerce',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEFCE8',
        brandText: '#A16207',
        description: '10-minute groceries, fresh produce, and daily household essentials.',
        tasks: 'groceries quick commerce milk vegetables snacks delivery',
      },
      {
        id: 'zepto',
        name: 'Zepto',
        domain: 'zeptonow.com',
        aliasDomains: ['www.zeptonow.com', 'zepto.com'],
        loginUrl: 'https://www.zeptonow.com/',
        category: 'Food & Quick Commerce',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FAF5FF',
        brandText: '#7E22CE',
        description: 'Quick-commerce groceries, Zepto Cafe snacks, and everyday staples.',
        tasks: 'groceries quick commerce cafe snacks fruits vegetables',
      },
      {
        id: 'bigbasket',
        name: 'BigBasket',
        domain: 'bigbasket.com',
        aliasDomains: ['www.bigbasket.com'],
        loginUrl: 'https://www.bigbasket.com/',
        category: 'Food & Quick Commerce',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F0FDF4',
        brandText: '#15803D',
        description: 'Full-basket monthly groceries, BBNow rapid delivery, and staples.',
        tasks: 'groceries supermarket bbnow monthly ration vegetables',
      },
      {
        id: 'dominos-india',
        name: "Domino's India",
        domain: 'pizzaonline.dominos.co.in',
        iconDomain: 'dominos.co.in',
        aliasDomains: ['dominos.co.in', 'www.dominos.co.in'],
        loginUrl: 'https://pizzaonline.dominos.co.in/',
        category: 'Food & Quick Commerce',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Order pizzas, apply coupons, and track live kitchen status.',
        tasks: 'pizza food delivery fast food order',
      },
      {
        id: 'eatsure',
        name: 'EatSure',
        domain: 'eatsure.com',
        aliasDomains: ['www.eatsure.com'],
        loginUrl: 'https://www.eatsure.com/',
        category: 'Food & Quick Commerce',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EEF2FF',
        brandText: '#4338CA',
        description: 'Multi-brand food court ordering from Faasos, Behrouz, and Oven Story.',
        tasks: 'food court biryani wraps pizza meal order',
      },

      // Travel & Transit
      {
        id: 'irctc',
        name: 'IRCTC',
        domain: 'irctc.co.in',
        aliasDomains: ['www.irctc.co.in'],
        loginUrl: 'https://www.irctc.co.in/nget/train-search',
        category: 'Travel & Transit',
        featured: true,
        authType: 'Password · Captcha',
        brandBg: '#EFF6FF',
        brandText: '#1E40AF',
        description: 'Book Indian Railways tickets, check Tatkal availability, and PNR status.',
        tasks: 'train railway ticket pnr tatkal booking indian railways travel',
      },
      {
        id: 'makemytrip',
        name: 'MakeMyTrip',
        domain: 'makemytrip.com',
        aliasDomains: ['www.makemytrip.com'],
        loginUrl: 'https://www.makemytrip.com/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEF2F2',
        brandText: '#B91C1C',
        description: 'Compare flights, book hotels, homestays, and airport transfers.',
        tasks: 'flights hotels holiday booking mmt travel trips',
      },
      {
        id: 'goibibo',
        name: 'Goibibo',
        domain: 'goibibo.com',
        aliasDomains: ['www.goibibo.com'],
        loginUrl: 'https://www.goibibo.com/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FFF7ED',
        brandText: '#C2410C',
        description: 'Flights, hotel stays, bus tickets, and goCash travel bookings.',
        tasks: 'flights hotels buses train tickets travel',
      },
      {
        id: 'confirmtkt',
        name: 'ConfirmTkt',
        domain: 'confirmtkt.com',
        aliasDomains: ['www.confirmtkt.com'],
        loginUrl: 'https://www.confirmtkt.com/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F0FDF4',
        brandText: '#15803D',
        description: 'Train seat availability, alternate routes, and PNR confirmation odds.',
        tasks: 'train pnr railway waitlist seat availability',
      },
      {
        id: 'redbus',
        name: 'redBus',
        domain: 'redbus.in',
        aliasDomains: ['www.redbus.in'],
        loginUrl: 'https://www.redbus.in/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEF2F2',
        brandText: '#DC2626',
        description: 'Intercity sleeper and AC bus bookings with live seat maps.',
        tasks: 'bus tickets intercity sleeper volvo travel',
      },
      {
        id: 'indigo',
        name: 'IndiGo',
        domain: 'goindigo.in',
        aliasDomains: ['www.goindigo.in'],
        loginUrl: 'https://www.goindigo.in/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EEF2FF',
        brandText: '#1E3A8A',
        description: 'Flight web check-in, boarding passes, seat selection, and PNR lookup.',
        tasks: 'flight airline web checkin boarding pass pnr indigo',
      },
      {
        id: 'ixigo',
        name: 'ixigo',
        domain: 'ixigo.com',
        aliasDomains: ['www.ixigo.com'],
        loginUrl: 'https://www.ixigo.com/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FFF7ED',
        brandText: '#EA580C',
        description: 'Live train running status, flight deals, and instant refund bookings.',
        tasks: 'train running status flight deals pnr travel',
      },
      {
        id: 'airindia',
        name: 'Air India',
        domain: 'airindia.com',
        aliasDomains: ['www.airindia.com'],
        loginUrl: 'https://www.airindia.com/',
        category: 'Travel & Transit',
        featured: false,
        authType: 'Email / OTP',
        brandBg: '#FEF2F2',
        brandText: '#991B1B',
        description: 'Manage domestic and international flights, check-in, and Maharaja Club.',
        tasks: 'flight airline domestic international checkin boarding',
      },

      // Govt & Identity
      {
        id: 'digilocker',
        name: 'DigiLocker',
        domain: 'digilocker.gov.in',
        aliasDomains: ['www.digilocker.gov.in', 'accounts.digilocker.gov.in'],
        loginUrl: 'https://www.digilocker.gov.in/',
        category: 'Govt & Identity',
        featured: true,
        authType: 'Aadhaar · PIN',
        brandBg: '#EEF2FF',
        brandText: '#4338CA',
        description: 'Access verified Aadhaar, PAN, driving license, and marksheets securely.',
        tasks: 'government id aadhaar pan driving license rc marksheet documents',
      },
      {
        id: 'incometax',
        name: 'Income Tax Portal',
        domain: 'eportal.incometax.gov.in',
        aliasDomains: ['incometax.gov.in', 'www.incometax.gov.in'],
        loginUrl: 'https://eportal.incometax.gov.in/iec/foservices/#/login',
        category: 'Govt & Identity',
        featured: false,
        authType: 'PAN · Password',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Check ITR status, download AIS / Form 26AS, and track tax refunds.',
        tasks: 'tax itr pan form 26as ais refund filing government',
      },
      {
        id: 'parivahan',
        name: 'Parivahan Sewa',
        domain: 'parivahan.gov.in',
        aliasDomains: ['echallan.parivahan.gov.in', 'sarathi.parivahan.gov.in'],
        loginUrl: 'https://parivahan.gov.in/parivahan/',
        category: 'Govt & Identity',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F0FDF4',
        brandText: '#166534',
        description: 'Check e-Challans, vehicle RC details, and driving license status.',
        tasks: 'driving license rc vehicle echallan traffic rto government',
      },
      {
        id: 'epfo',
        name: 'EPFO Member Portal',
        domain: 'unifiedportal-mem.epfindia.gov.in',
        iconDomain: 'epfindia.gov.in',
        aliasDomains: ['epfindia.gov.in', 'passbook.epfindia.gov.in'],
        loginUrl: 'https://unifiedportal-mem.epfindia.gov.in/memberinterface/',
        category: 'Govt & Identity',
        featured: false,
        authType: 'UAN · Password',
        brandBg: '#EFF6FF',
        brandText: '#1E3A8A',
        description: 'View PF passbook balance, UAN details, and claim status.',
        tasks: 'pf epf uan passbook provident fund claim salary government',
      },
      {
        id: 'umang',
        name: 'UMANG',
        domain: 'web.umang.gov.in',
        aliasDomains: ['umang.gov.in'],
        loginUrl: 'https://web.umang.gov.in/landing/',
        category: 'Govt & Identity',
        featured: false,
        authType: 'Phone OTP · MPIN',
        brandBg: '#FFF7ED',
        brandText: '#C2410C',
        description: 'Central and state government services, EPFO, gas booking, and certificates.',
        tasks: 'government citizen services epfo passport certificates ration',
      },
      {
        id: 'myaadhaar',
        name: 'myAadhaar (UIDAI)',
        domain: 'myaadhaar.uidai.gov.in',
        iconDomain: 'uidai.gov.in',
        aliasDomains: ['uidai.gov.in'],
        loginUrl: 'https://myaadhaar.uidai.gov.in/',
        category: 'Govt & Identity',
        featured: false,
        authType: 'Aadhaar · OTP',
        brandBg: '#FEF2F2',
        brandText: '#B91C1C',
        description: 'Download e-Aadhaar, check update history, and track PVC card orders.',
        tasks: 'aadhaar uidai identity address update pvc card government',
      },

      // Payments & Finance
      {
        id: 'paytm',
        name: 'Paytm',
        domain: 'paytm.com',
        aliasDomains: ['www.paytm.com'],
        loginUrl: 'https://paytm.com/',
        category: 'Payments & Finance',
        featured: true,
        authType: 'Phone OTP',
        brandBg: '#F0F9FF',
        brandText: '#0369A1',
        description: 'Pay electricity and broadband bills, FASTag recharges, and book tickets.',
        tasks: 'upi bills electricity fastag recharge wallet payments finance',
      },
      {
        id: 'phonepe',
        name: 'PhonePe',
        domain: 'phonepe.com',
        aliasDomains: ['www.phonepe.com'],
        loginUrl: 'https://www.phonepe.com/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FAF5FF',
        brandText: '#6B21A8',
        description: 'Manage UPI payments, utility billers, and insurance renewals.',
        tasks: 'upi payments bills recharge insurance finance',
      },
      {
        id: 'cred',
        name: 'CRED',
        domain: 'cred.club',
        aliasDomains: ['www.cred.club'],
        loginUrl: 'https://cred.club/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F4F4F5',
        brandText: '#18181B',
        description: 'Track credit card due dates, statements, and reward offers.',
        tasks: 'credit card bills rewards rent cibil score finance',
      },
      {
        id: 'zerodha',
        name: 'Zerodha Kite',
        domain: 'kite.zerodha.com',
        aliasDomains: ['zerodha.com', 'console.zerodha.com'],
        loginUrl: 'https://kite.zerodha.com/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'ID · TOTP',
        brandBg: '#FFF7ED',
        brandText: '#EA580C',
        description: 'Inspect stock holdings, Console tax P&L reports, and portfolio updates.',
        tasks: 'stocks investing demat portfolio kite zerodha trading finance',
      },
      {
        id: 'groww',
        name: 'Groww',
        domain: 'groww.in',
        aliasDomains: ['www.groww.in'],
        loginUrl: 'https://groww.in/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'Email · PIN',
        brandBg: '#ECFDF5',
        brandText: '#047857',
        description: 'Monitor mutual fund SIPs, equity holdings, and IPO allotments.',
        tasks: 'mutual funds sip stocks ipo investing finance',
      },
      {
        id: 'policybazaar',
        name: 'Policybazaar',
        domain: 'policybazaar.com',
        aliasDomains: ['www.policybazaar.com'],
        loginUrl: 'https://www.policybazaar.com/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Compare and renew term life, health, car, and two-wheeler insurance.',
        tasks: 'insurance health car bike term life policy renewal',
      },
      {
        id: 'hdfc',
        name: 'HDFC NetBanking',
        domain: 'netbanking.hdfcbank.com',
        aliasDomains: ['hdfcbank.com', 'www.hdfcbank.com'],
        loginUrl: 'https://netbanking.hdfcbank.com/netbanking/',
        category: 'Payments & Finance',
        featured: false,
        authType: 'Customer ID · OTP',
        brandBg: '#EFF6FF',
        brandText: '#1E3A8A',
        description: 'Check bank statements, credit card bills, and account balances.',
        tasks: 'bank netbanking statement credit card balance hdfc finance',
      },

      // Shopping & Lifestyle
      {
        id: 'amazon-in',
        name: 'Amazon India',
        domain: 'amazon.in',
        aliasDomains: ['www.amazon.in'],
        loginUrl: 'https://www.amazon.in/',
        category: 'Shopping & Lifestyle',
        featured: true,
        authType: 'Password · OTP',
        brandBg: '#FFFBEB',
        brandText: '#B45309',
        description: 'Track Prime orders, compare prices, reorder essentials, and manage returns.',
        tasks: 'shopping ecommerce prime orders delivery electronics household',
      },
      {
        id: 'flipkart',
        name: 'Flipkart',
        domain: 'flipkart.com',
        aliasDomains: ['www.flipkart.com'],
        loginUrl: 'https://www.flipkart.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Shop electronics, appliances, groceries, and track order deliveries.',
        tasks: 'shopping ecommerce phones electronics appliances delivery',
      },
      {
        id: 'myntra',
        name: 'Myntra',
        domain: 'myntra.com',
        aliasDomains: ['www.myntra.com'],
        loginUrl: 'https://www.myntra.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FDF2F8',
        brandText: '#BE185D',
        description: 'Browse fashion, footwear, wishlist alerts, and handle size exchanges.',
        tasks: 'fashion clothing shoes apparel wardrobe shopping',
      },
      {
        id: 'nykaa',
        name: 'Nykaa',
        domain: 'nykaa.com',
        aliasDomains: ['www.nykaa.com'],
        loginUrl: 'https://www.nykaa.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FDF2F8',
        brandText: '#DB2777',
        description: 'Order skincare, beauty essentials, and track personal care restocks.',
        tasks: 'beauty skincare cosmetics personal care shopping',
      },
      {
        id: 'meesho',
        name: 'Meesho',
        domain: 'meesho.com',
        aliasDomains: ['www.meesho.com'],
        loginUrl: 'https://www.meesho.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FAF5FF',
        brandText: '#9333EA',
        description: 'Value fashion, home decor, kitchenware, and budget everyday finds.',
        tasks: 'shopping budget fashion home kitchen decor',
      },
      {
        id: 'ajio',
        name: 'AJIO',
        domain: 'ajio.com',
        aliasDomains: ['www.ajio.com'],
        loginUrl: 'https://www.ajio.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F4F4F5',
        brandText: '#27272A',
        description: 'Curated apparel, sneakers, and Reliance Trends wardrobe deliveries.',
        tasks: 'fashion sneakers apparel clothing shopping',
      },
      {
        id: 'urbancompany',
        name: 'Urban Company',
        domain: 'urbancompany.com',
        aliasDomains: ['www.urbancompany.com'],
        loginUrl: 'https://www.urbancompany.com/',
        category: 'Shopping & Lifestyle',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F4F4F5',
        brandText: '#18181B',
        description: 'Book home cleaning, AC servicing, electrician, and salon at home.',
        tasks: 'home services cleaning ac repair plumber electrician salon',
      },

      // Entertainment & OTT
      {
        id: 'jiohotstar',
        name: 'JioHotstar',
        domain: 'hotstar.com',
        aliasDomains: ['www.hotstar.com', 'jiohotstar.com', 'www.jiohotstar.com'],
        loginUrl: 'https://www.hotstar.com/in',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EEF2FF',
        brandText: '#1D4ED8',
        description: 'Live cricket, IPL matches, Indian originals, and watchlist management.',
        tasks: 'ott streaming cricket ipl movies tv shows hotstar',
      },
      {
        id: 'bookmyshow',
        name: 'BookMyShow',
        domain: 'in.bookmyshow.com',
        aliasDomains: ['bookmyshow.com', 'www.bookmyshow.com'],
        loginUrl: 'https://in.bookmyshow.com/',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEF2F2',
        brandText: '#DC2626',
        description: 'Book cinema tickets, concerts, stand-up comedy, and live match passes.',
        tasks: 'movies cinema tickets concerts events comedy shows',
      },
      {
        id: 'netflix',
        name: 'Netflix',
        domain: 'netflix.com',
        aliasDomains: ['www.netflix.com'],
        loginUrl: 'https://www.netflix.com/in/login',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Email · Password',
        brandBg: '#FEF2F2',
        brandText: '#B91C1C',
        description: 'Manage watchlists, check new releases, and review billing settings.',
        tasks: 'ott movies series streaming entertainment',
      },
      {
        id: 'spotify',
        name: 'Spotify',
        domain: 'open.spotify.com',
        aliasDomains: ['spotify.com', 'accounts.spotify.com'],
        loginUrl: 'https://open.spotify.com/',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Email / OAuth',
        brandBg: '#F0FDF4',
        brandText: '#15803D',
        description: 'Curate playlists, check podcasts, and organize your music library.',
        tasks: 'music songs playlists podcasts audio streaming',
      },
      {
        id: 'sonyliv',
        name: 'SonyLIV',
        domain: 'sonyliv.com',
        aliasDomains: ['www.sonyliv.com'],
        loginUrl: 'https://www.sonyliv.com/',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F4F4F5',
        brandText: '#18181B',
        description: 'Live sports, Shark Tank India, originals, and Sony TV shows.',
        tasks: 'ott streaming sports shows originals entertainment',
      },
      {
        id: 'zee5',
        name: 'ZEE5',
        domain: 'zee5.com',
        aliasDomains: ['www.zee5.com'],
        loginUrl: 'https://www.zee5.com/',
        category: 'Entertainment & OTT',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FAF5FF',
        brandText: '#7E22CE',
        description: 'Regional cinema, Hindi originals, news, and live TV channels.',
        tasks: 'ott movies regional tv shows streaming',
      },

      // Health & Wellness
      {
        id: 'apollo247',
        name: 'Apollo 24|7',
        domain: 'apollo247.com',
        aliasDomains: ['www.apollo247.com'],
        loginUrl: 'https://www.apollo247.com/',
        category: 'Health & Wellness',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#ECFEFF',
        brandText: '#0E7490',
        description: 'Order pharmacy medicines, book diagnostic tests, and access lab reports.',
        tasks: 'medicine pharmacy doctor lab test health reports apollo',
      },
      {
        id: 'tata1mg',
        name: 'Tata 1mg',
        domain: '1mg.com',
        aliasDomains: ['www.1mg.com'],
        loginUrl: 'https://www.1mg.com/',
        category: 'Health & Wellness',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FFF1F2',
        brandText: '#E11D48',
        description: 'Prescription refills, home blood tests, and medicine price checks.',
        tasks: 'medicines pharmacy prescription lab blood test health tata',
      },
      {
        id: 'pharmeasy',
        name: 'PharmEasy',
        domain: 'pharmeasy.in',
        aliasDomains: ['www.pharmeasy.in'],
        loginUrl: 'https://pharmeasy.in/',
        category: 'Health & Wellness',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F0FDFA',
        brandText: '#0F766E',
        description: 'Medicine delivery, healthcare products, and full-body checkups.',
        tasks: 'medicine pharmacy checkup lab diagnostics health',
      },
      {
        id: 'practo',
        name: 'Practo',
        domain: 'practo.com',
        aliasDomains: ['www.practo.com'],
        loginUrl: 'https://www.practo.com/',
        category: 'Health & Wellness',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Book specialist doctor appointments, video consults, and records.',
        tasks: 'doctor clinic appointment consultation prescription health',
      },

      // Mobility & Telecom
      {
        id: 'uber',
        name: 'Uber',
        domain: 'm.uber.com',
        aliasDomains: ['uber.com', 'www.uber.com', 'riders.uber.com'],
        loginUrl: 'https://m.uber.com/',
        category: 'Mobility & Telecom',
        featured: false,
        authType: 'Phone / Email OTP',
        brandBg: '#F4F4F5',
        brandText: '#18181B',
        description: 'Book cabs, autos, airport rides, and download trip receipts.',
        tasks: 'cab taxi auto ride airport commute receipts uber',
      },
      {
        id: 'ola',
        name: 'Ola Cabs',
        domain: 'book.olacabs.com',
        aliasDomains: ['olacabs.com', 'www.olacabs.com'],
        loginUrl: 'https://book.olacabs.com/',
        category: 'Mobility & Telecom',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#F7FEE7',
        brandText: '#4D7C0F',
        description: 'Book city cabs, autos, outstation rentals, and download invoices.',
        tasks: 'cab taxi auto outstation ride commute ola',
      },
      {
        id: 'rapido',
        name: 'Rapido',
        domain: 'rapido.bike',
        aliasDomains: ['www.rapido.bike'],
        loginUrl: 'https://www.rapido.bike/',
        category: 'Mobility & Telecom',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEFCE8',
        brandText: '#A16207',
        description: 'Quick bike taxis, autos, and local parcel pickups across Indian cities.',
        tasks: 'bike taxi auto commute parcel ride rapido',
      },
      {
        id: 'airtel',
        name: 'Airtel Thanks',
        domain: 'airtel.in',
        aliasDomains: ['www.airtel.in'],
        loginUrl: 'https://www.airtel.in/manage-account/login',
        category: 'Mobility & Telecom',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#FEF2F2',
        brandText: '#DC2626',
        description: 'Mobile prepaid/postpaid bills, Xstream Fiber broadband, and DTH.',
        tasks: 'mobile recharge broadband wifi postpaid bill dth telecom airtel',
      },
      {
        id: 'myjio',
        name: 'MyJio',
        domain: 'jio.com',
        aliasDomains: ['www.jio.com'],
        loginUrl: 'https://www.jio.com/selfcare/login/',
        category: 'Mobility & Telecom',
        featured: false,
        authType: 'Phone OTP',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Jio mobile recharges, JioFiber bills, data usage, and plan upgrades.',
        tasks: 'mobile recharge jiofiber wifi broadband bill telecom jio',
      },

      // Global Daily
      {
        id: 'whatsapp-web',
        name: 'WhatsApp Web',
        domain: 'web.whatsapp.com',
        iconDomain: 'whatsapp.com',
        aliasDomains: ['whatsapp.com'],
        loginUrl: 'https://web.whatsapp.com/',
        category: 'Global Daily',
        featured: false,
        authType: 'QR / Phone Link',
        brandBg: '#F0FDF4',
        brandText: '#15803D',
        description: 'Link your WhatsApp session to read updates, groups, and reply live.',
        tasks: 'chat messaging whatsapp groups calls daily communication',
      },
      {
        id: 'youtube',
        name: 'YouTube',
        domain: 'youtube.com',
        aliasDomains: ['www.youtube.com', 'm.youtube.com'],
        loginUrl: 'https://www.youtube.com/',
        category: 'Global Daily',
        featured: false,
        authType: 'Google Sign-in',
        brandBg: '#FEF2F2',
        brandText: '#DC2626',
        description: 'Check subscriptions, Watch Later queue, and summarize long videos.',
        tasks: 'videos streaming music podcasts tutorials youtube',
      },
      {
        id: 'linkedin',
        name: 'LinkedIn',
        domain: 'linkedin.com',
        aliasDomains: ['www.linkedin.com'],
        loginUrl: 'https://www.linkedin.com/login',
        category: 'Global Daily',
        featured: false,
        authType: 'Email · Password',
        brandBg: '#EFF6FF',
        brandText: '#1D4ED8',
        description: 'Track job applications, recruiter messages, and career updates.',
        tasks: 'jobs career networking messages resume linkedin',
      },
      {
        id: 'x-twitter',
        name: 'X (Twitter)',
        domain: 'x.com',
        aliasDomains: ['twitter.com', 'www.x.com'],
        loginUrl: 'https://x.com/i/flow/login',
        category: 'Global Daily',
        featured: false,
        authType: 'Email · Password',
        brandBg: '#F4F4F5',
        brandText: '#18181B',
        description: 'Follow breaking news, bookmarks, and India trending updates.',
        tasks: 'social news bookmarks updates twitter x',
      },
    ];

    const CONSUMER_APP_ICON_MAP = {
      'swiggy': { url: 'https://cdn.simpleicons.org/swiggy/FC8019', fit: 'contain' },
      'zomato': { url: 'https://cdn.simpleicons.org/zomato/E23744', fit: 'contain' },
      'blinkit': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/49/b7/58/49b7587e-2457-2a8e-f18c-6a5bcb9add04/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/100x100bb.jpg', fit: 'cover' },
      'zepto': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/cb/c9/54/cbc95491-10f3-6171-be37-78d4a33aca86/Default-0-0-1x_U007emarketing-0-7-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'bigbasket': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/47/3b/d0/473bd031-42cf-4e3c-3a60-65a8005dbf56/AppIcon-0-0-1x_U007emarketing-0-9-0-sRGB-85-220.png/512x512bb.jpg', fit: 'cover' },
      'dominos-india': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://dominos.co.in&size=128', fit: 'contain' },
      'eatsure': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/cd/20/31/cd2031e8-1976-942c-34ce-f4e81a4b1755/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'irctc': { url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-JNsFWw015ArbCiMTLSMwo7COY9qqvZ.png', fit: 'contain' },
      'makemytrip': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://makemytrip.com&size=128', fit: 'contain' },
      'goibibo': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://goibibo.com&size=128', fit: 'contain' },
      'confirmtkt': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://confirmtkt.com&size=128', fit: 'contain' },
      'redbus': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/83/4c/1c/834c1c7a-3a91-034c-a8d4-5af280822dd6/AppIconiOS26-0-0-1x_U007ephone-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'indigo': { url: 'https://cdn.simpleicons.org/indigo/001B94', fit: 'contain' },
      'ixigo': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://ixigo.com&size=128', fit: 'contain' },
      'airindia': { url: 'https://cdn.simpleicons.org/airindia/DA0E29', fit: 'contain' },
      'digilocker': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/46/46/85/464685c2-ba05-446f-1383-296e55f6a814/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'incometax': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/0d/d8/0f/0dd80f42-0be9-12ef-bc62-ae1fdf322442/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'parivahan': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/94/f7/64/94f764dd-9562-dfaa-6d52-cba1287a6e3a/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/100x100bb.jpg', fit: 'cover' },
      'epfo': { url: 'https://upload.wikimedia.org/wikipedia/en/5/54/EPFO_official_logo.gif', fit: 'contain' },
      'umang': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/92/11/d1/9211d161-a827-a8a5-ebda-67e08ea70609/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/100x100bb.jpg', fit: 'cover' },
      'myaadhaar': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/be/95/49/be9549c0-1716-aae1-c232-2d6459bfe7ba/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'paytm': { url: 'https://cdn.simpleicons.org/paytm/00BAF2', fit: 'contain' },
      'phonepe': { url: 'https://cdn.simpleicons.org/phonepe/5F259F', fit: 'contain' },
      'cred': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a7/b3/f1/a7b3f1ed-bc9e-8c0c-d714-fc6a43c72ca2/AppIcon-0-0-1x_U007emarketing-0-11-0-sRGB-85-220.png/100x100bb.jpg', fit: 'cover' },
      'zerodha': { url: 'https://cdn.simpleicons.org/zerodha/387ED1', fit: 'contain' },
      'groww': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d6/9e/50/d69e5032-7295-0087-922a-467f8ec44e8f/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'policybazaar': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/af/15/46/af1546ff-c161-8d75-e478-2450598fab78/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'hdfc': { url: 'https://cdn.simpleicons.org/hdfcbank/004C8F', fit: 'contain' },
      'amazon-in': { url: 'https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/amazon/default.svg', fit: 'contain' },
      'flipkart': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ba/85/65/ba856547-a003-1403-defb-3b3dbf329769/AppIcon-fk-0-0-1x_U007epad-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'myntra': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/d1/71/0d/d1710d5e-a5d9-90d3-b5bd-ec8d67e08896/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'nykaa': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/28/af/87/28af874f-3334-2062-6c09-51ef69679523/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'meesho': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/83/f0/79/83f07984-cf70-7a0c-0298-88a50e396f46/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'ajio': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/12/18/b8/1218b8b4-87fe-b5be-6bb4-b0a7dbd048be/AppIcon-0-0-1x_U007emarketing-0-10-0-sRGB-85-220.png/100x100bb.jpg', fit: 'cover' },
      'urbancompany': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f2/5c/ef/f25cef07-f44f-922a-6f2e-62a4447228a5/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'jiohotstar': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/3a/b0/d2/3ab0d218-cc4c-87c3-3a25-30b29d39e538/AppIcon-IN-0-0-1x_U007epad-0-1-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'bookmyshow': { url: 'https://cdn.simpleicons.org/bookmyshow/C4242B', fit: 'contain' },
      'netflix': { url: 'https://cdn.simpleicons.org/netflix/E50914', fit: 'contain' },
      'spotify': { url: 'https://cdn.simpleicons.org/spotify/1DB954', fit: 'contain' },
      'sonyliv': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://sonyliv.com&size=128', fit: 'contain' },
      'zee5': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/3a/b3/16/3ab316c1-efc4-0c6d-2f30-8034c27d4278/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'apollo247': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://apollo247.com&size=128', fit: 'contain' },
      'tata1mg': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ee/eb/ad/eeebad0b-c8e8-320b-2ec1-cfb3c27fc164/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'pharmeasy': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/8f/3c/ca/8f3ccabd-3cb0-17d0-e72f-fa8991d59f77/AppIcon-0-0-1x_U007emarketing-0-5-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'practo': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/22/ff/39/22ff390a-6611-b608-4b0d-087517ab1139/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'uber': { url: 'https://cdn.simpleicons.org/uber/000000', fit: 'contain' },
      'ola': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/48/c5/b1/48c5b11b-7203-85cc-2721-07a2872c9b8f/AppIcon-0-0-1x_U007emarketing-0-5-0-sRGB-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'rapido': { url: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://rapido.bike&size=128', fit: 'contain' },
      'airtel': { url: 'https://cdn.simpleicons.org/airtel/E40000', fit: 'contain' },
      'myjio': { url: 'https://cdn.simpleicons.org/jio/0A2885', fit: 'contain' },
      'whatsapp-web': { url: 'https://cdn.simpleicons.org/whatsapp/25D366', fit: 'contain' },
      'youtube': { url: 'https://cdn.simpleicons.org/youtube/FF0000', fit: 'contain' },
      'linkedin': { url: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f1/bb/91/f1bb91ff-6346-da9f-d7a3-b8eb4d0fd110/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', fit: 'cover' },
      'x-twitter': { url: 'https://cdn.simpleicons.org/x/000000', fit: 'contain' },
    };

    CONSUMER_APPS_CATALOG.forEach((app) => {
      const iconMeta = CONSUMER_APP_ICON_MAP[app.id];
      const fallbackDom = app.iconDomain || app.domain;
      app.fallbackIconUrl = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(fallbackDom) + '&sz=128';
      if (iconMeta && iconMeta.url) {
        app.iconUrl = iconMeta.url;
        app.iconFit = iconMeta.fit || 'contain';
      } else {
        app.iconUrl = 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://' + encodeURIComponent(fallbackDom) + '&size=128';
        app.iconFit = 'contain';
      }
    });

    function findConsumerAppByHost(rawHost) {
      const host = normalizeHostForMatch(rawHost);
      if (!host) return null;
      for (const app of CONSUMER_APPS_CATALOG) {
        const targets = [app.domain]
          .concat(Array.isArray(app.aliasDomains) ? app.aliasDomains : [])
          .map(normalizeHostForMatch)
          .filter(Boolean);
        for (const t of targets) {
          if (host === t || host.endsWith('.' + t) || t.endsWith('.' + host)) {
            return app;
          }
        }
      }
      return null;
    }

    function normalizeHostForMatch(raw) {
      return String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\\/\\//, '')
        .replace(/^www\\./, '')
        .split('/')[0];
    }

    function findLoginRecordForApp(app) {
      if (!app || !Array.isArray(websiteLogins) || websiteLogins.length === 0) return null;
      const targets = [app.domain]
        .concat(Array.isArray(app.aliasDomains) ? app.aliasDomains : [])
        .map(normalizeHostForMatch)
        .filter(Boolean);
      for (const login of websiteLogins) {
        if (!login || !login.domain || revokingDomainStates[login.domain]) continue;
        const loginHost = normalizeHostForMatch(login.domain);
        for (const t of targets) {
          if (loginHost === t || loginHost.endsWith('.' + t) || t.endsWith('.' + loginHost)) {
            return login;
          }
        }
      }
      return null;
    }

    function setConnectionsViewMode(mode) {
      connectionsViewMode = mode === 'active' ? 'active' : 'discover';
      const modes = ['discover', 'active'];
      for (const m of modes) {
        const btn = document.getElementById('connections-view-' + m);
        if (!btn) continue;
        btn.className =
          m === connectionsViewMode
            ? 'px-3.5 h-8 rounded-full bg-white text-zinc-950 text-xs font-semibold shadow-2xs whitespace-nowrap transition-all cursor-pointer'
            : 'px-3.5 h-8 rounded-full bg-transparent text-zinc-500 hover:text-zinc-900 text-xs font-medium whitespace-nowrap transition-all cursor-pointer';
      }
      const discoverSec = document.getElementById('connections-discover-section');
      const activeSec = document.getElementById('connections-active-section');
      if (discoverSec) {
        discoverSec.classList.toggle('hidden', connectionsViewMode === 'active');
      }
      if (activeSec) {
        activeSec.classList.toggle('hidden', connectionsViewMode !== 'active');
      }
    }

    function setConsumerAppCategory(cat) {
      currentConsumerAppCategory = cat || 'all';
      renderConsumerAppsDirectory();
    }

    function clearConsumerAppSearch() {
      const input = document.getElementById('connections-app-search');
      if (input) {
        input.value = '';
        input.focus();
      }
      renderConsumerAppsDirectory();
    }

    function manageConnectedConsumerApp(domain) {
      if (!domain) return;
      setConnectionsViewMode('active');
      const searchEl = document.getElementById('control-search-input');
      if (searchEl && searchEl.value) {
        searchEl.value = '';
      }
      if (currentControlFilter !== 'all') {
        setControlFilter('all');
      }
      expandedControlDomains.add(domain);
      renderWebsiteLogins();
      const target = document.getElementById('connections-active-section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    async function connectConsumerAppInChat(appId, isReconnect = false) {
      const app = CONSUMER_APPS_CATALOG.find((a) => a.id === appId);
      if (!app) return;
      if (connectingConsumerAppId) return;
      connectingConsumerAppId = appId;
      renderConsumerAppsDirectory();

      const promptText = isReconnect
        ? 'Reconnect ' + app.name + ' (' + app.loginUrl + ') and refresh the session.'
        : 'Sign in to ' + app.name + ' (' + app.loginUrl + ') and save the session.';

      try {
        await startNewChatSession();
        updateSendOrStopButton(true);
        optimisticUserPrompt = {
          text: promptText,
          imageUrl: '',
          imageName: '',
          created_at: new Date().toISOString(),
        };
        renderChatMessages(
          lastChatDataSnapshot ? lastChatDataSnapshot.messages : [],
          lastChatDataSnapshot ? lastChatDataSnapshot.richEvents : [],
          null,
          [],
          true,
          true
        );

        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Windface-Client': 'web-dashboard' },
          body: JSON.stringify({
            text: promptText,
            chatId: activeChatId > 0 ? activeChatId : undefined,
            stealthMode: isStealthModeEnabled(),
            client: 'web-dashboard',
            viewport: 'desktop',
          }),
        });
        const data = await res.json();
        if (data && data.chatId) {
          activeChatId = Number(data.chatId);
        }
        showToast('Starting live ' + app.name + ' sign-in in Chat...');
        await pollChatState(activeChatId, false);
      } catch (err) {
        showToast('Could not start ' + app.name + ' sign-in in Chat.');
      } finally {
        connectingConsumerAppId = '';
        renderConsumerAppsDirectory();
      }
    }

    async function launchLiveLoginForDomain(domain, siteName, loginUrl) {
      if (!domain) return;
      const matchedApp = CONSUMER_APPS_CATALOG.find(
        (a) =>
          normalizeHostForMatch(a.domain) === normalizeHostForMatch(domain) ||
          (a.aliasDomains || []).some((al) => normalizeHostForMatch(al) === normalizeHostForMatch(domain))
      );
      if (matchedApp) {
        await connectConsumerAppInChat(matchedApp.id, true);
        return;
      }
      const targetUrl = loginUrl || 'https://' + domain;
      const displayName = siteName || domain;
      const promptText =
        'Sign in to ' + displayName + ' (' + targetUrl + ') and save the session.';
      try {
        await startNewChatSession();
        updateSendOrStopButton(true);
        optimisticUserPrompt = {
          text: promptText,
          imageUrl: '',
          imageName: '',
          created_at: new Date().toISOString(),
        };
        renderChatMessages([], [], null, [], true, true);
        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Windface-Client': 'web-dashboard' },
          body: JSON.stringify({
            text: promptText,
            chatId: activeChatId > 0 ? activeChatId : undefined,
            stealthMode: isStealthModeEnabled(),
            client: 'web-dashboard',
            viewport: 'desktop',
          }),
        });
        const data = await res.json();
        if (data && data.chatId) activeChatId = Number(data.chatId);
        showToast('Starting live sign-in for ' + displayName + ' in Chat...');
        await pollChatState(activeChatId, false);
      } catch {
        showToast('Could not start live sign-in in Chat.');
      }
    }

    function renderConsumerCategoryTabs(connectedAppsCount) {
      const tabsEl = document.getElementById('connections-category-tabs');
      if (!tabsEl) return;

      const tabs = [
        { id: 'all', label: 'All Apps', count: CONSUMER_APPS_CATALOG.length },
        { id: 'connected', label: 'Connected', count: connectedAppsCount },
      ].concat(
        CONSUMER_APP_CATEGORIES.map((cat) => ({
          id: cat,
          label: cat,
          count: CONSUMER_APPS_CATALOG.filter((a) => a.category === cat).length,
        }))
      );

      tabsEl.innerHTML = tabs
        .map((t) => {
          const isActive = currentConsumerAppCategory === t.id;
          const jsId = t.id.replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'");
          return \`
            <button
              type="button"
              onclick="setConsumerAppCategory('\${jsId}')"
              class="px-3.5 h-8 rounded-full text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer \${
                isActive
                  ? 'bg-zinc-950 text-white font-semibold shadow-2xs'
                  : 'bg-[#F4F4F5] text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-950 font-medium'
              }"
            >
              \${escapeHtml(t.label)} <span class="\${isActive ? 'text-zinc-300' : 'text-zinc-400'} ml-0.5 [font-variant-numeric:tabular-nums]">\${t.count}</span>
            </button>
          \`;
        })
        .join('');
    }

    function renderConsumerAppsDirectory() {
      const catalogGrid = document.getElementById('connections-catalog-grid');
      const summaryEl = document.getElementById('connections-directory-summary');
      const searchInput = document.getElementById('connections-app-search');
      const clearBtn = document.getElementById('connections-app-search-clear');
      if (!catalogGrid) return;

      const query = (searchInput?.value || '').trim().toLowerCase();
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !query);
      }

      const enriched = CONSUMER_APPS_CATALOG.map((app) => {
        const loginRecord = findLoginRecordForApp(app);
        const isSignedIn = Boolean(loginRecord && loginRecord.loginStatus === 'logged_in');
        const isSavedOnly = Boolean(
          loginRecord &&
            !isSignedIn &&
            loginRecord.loginStatus !== 'revoked' &&
            (loginRecord.hasPassword || loginRecord.username || loginRecord.email || loginRecord.phone)
        );
        return { app, loginRecord, isSignedIn, isSavedOnly };
      });

      const connectedAppsCount = enriched.filter((e) => e.isSignedIn).length;
      if (summaryEl) {
        summaryEl.textContent =
          CONSUMER_APPS_CATALOG.length +
          ' apps · ' +
          CONSUMER_APP_CATEGORIES.length +
          ' categories' +
          (connectedAppsCount > 0 ? ' · ' + connectedAppsCount + ' signed in' : '');
      }

      renderConsumerCategoryTabs(connectedAppsCount);

      const filtered = enriched
        .filter(({ app, isSignedIn }) => {
          if (currentConsumerAppCategory === 'connected' && !isSignedIn) return false;
          if (
            currentConsumerAppCategory !== 'all' &&
            currentConsumerAppCategory !== 'connected' &&
            app.category !== currentConsumerAppCategory
          ) {
            return false;
          }
          if (query) {
            const hay = (
              app.name +
              ' ' +
              app.domain +
              ' ' +
              (app.aliasDomains || []).join(' ') +
              ' ' +
              app.category +
              ' ' +
              app.authType +
              ' ' +
              app.description +
              ' ' +
              (app.tasks || '')
            ).toLowerCase();
            return hay.includes(query);
          }
          return true;
        })
        .sort((a, b) => {
          if (a.isSignedIn && !b.isSignedIn) return -1;
          if (!a.isSignedIn && b.isSignedIn) return 1;
          return 0;
        });

      if (filtered.length === 0) {
        const isConnEmpty = currentConsumerAppCategory === 'connected' && !query;
        catalogGrid.innerHTML = \`
          <div class="col-span-full rounded-[20px] border border-zinc-200/80 bg-[#FAFAFA] py-12 px-6 text-center space-y-2.5">
            <div class="text-sm font-semibold text-zinc-900">\${isConnEmpty ? 'No catalog apps signed in yet' : 'No matching apps found'}</div>
            <p class="text-xs text-zinc-500 max-w-md mx-auto">
              \${
                isConnEmpty
                  ? 'Click Connect on any Indian or global consumer app to sign in with Windface in real time.'
                  : 'Try another keyword, or use Add login above to connect any custom website.'
              }
            </p>
            <div class="pt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onclick="clearConsumerAppSearch(); setConsumerAppCategory('all');"
                class="px-3.5 h-8 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/90 text-xs font-semibold text-zinc-800 cursor-pointer transition-colors"
              >
                Show all apps
              </button>
              \${
                !isConnEmpty
                  ? \`<button
                      type="button"
                      onclick="openWebsiteLoginModal()"
                      class="px-3.5 h-8 rounded-full bg-zinc-950 hover:bg-zinc-800 text-xs font-semibold text-white cursor-pointer transition-colors"
                    >
                      + Add custom site
                    </button>\`
                  : ''
              }
            </div>
          </div>
        \`;
        return;
      }

      catalogGrid.innerHTML = filtered
        .map(({ app, loginRecord, isSignedIn, isSavedOnly }) => {
          const jsId = app.id.replace(/'/g, "\\\\'");
          const jsDomain = (loginRecord?.domain || app.domain).replace(/'/g, "\\\\'");
          const primaryIconUrl =
            app.iconUrl ||
            ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(app.iconDomain || app.domain) + '&sz=128');
          const fallbackIconUrl =
            app.fallbackIconUrl ||
            ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(app.iconDomain || app.domain) + '&sz=128');
          const isFullBleedIcon = app.iconFit === 'cover';
          const initials = app.name.slice(0, 2).toUpperCase();
          const isLaunching = connectingConsumerAppId === app.id;

          return \`
            <div class="bg-white rounded-[18px] border \${
              isSignedIn ? 'border-emerald-200/90' : 'border-zinc-200/80 hover:border-zinc-300'
            } p-4 flex flex-col justify-between gap-3 transition-all duration-150">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    class="w-11 h-11 rounded-[12px] border border-zinc-200/80 flex items-center justify-center shrink-0 overflow-hidden \${isFullBleedIcon ? 'p-0 bg-white' : 'p-2'}"
                    \${isFullBleedIcon ? '' : \`style="background-color: \${app.brandBg};"\`}
                  >
                    <img
                      src="\${escapeHtml(primaryIconUrl)}"
                      alt="\${escapeHtml(app.name)}"
                      referrerpolicy="no-referrer"
                      loading="lazy"
                      class="\${isFullBleedIcon ? 'w-full h-full object-cover' : 'w-6 h-6 object-contain rounded-xs'}"
                      onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.className='w-6 h-6 object-contain rounded-xs';this.src='\${escapeHtml(fallbackIconUrl)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
                    />
                    <span class="hidden text-xs font-bold" style="color: \${app.brandText};">\${escapeHtml(initials)}</span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <h3 class="text-[14px] font-semibold text-zinc-950 leading-snug truncate">\${escapeHtml(app.name)}</h3>
                      \${
                        isSignedIn
                          ? \`<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Signed in"></span>\`
                          : ''
                      }
                    </div>
                    <div class="text-[11.5px] text-zinc-500 truncate mt-0.5">
                      \${escapeHtml(app.category)} · \${escapeHtml(app.authType)}
                    </div>
                  </div>
                </div>

                <div class="shrink-0">
                  \${
                    isSignedIn
                      ? \`<button
                          type="button"
                          onclick="manageConnectedConsumerApp('\${jsDomain}')"
                          class="px-3 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 text-xs font-semibold text-emerald-700 whitespace-nowrap transition-colors cursor-pointer"
                        >
                          Connected
                        </button>\`
                      : \`<button
                          type="button"
                          onclick="connectConsumerAppInChat('\${jsId}', false)"
                          \${isLaunching ? 'disabled' : ''}
                          class="px-3.5 h-8 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.98] text-xs font-semibold text-white whitespace-nowrap transition-all cursor-pointer disabled:opacity-60"
                        >
                          \${isLaunching ? 'Opening...' : isSavedOnly ? 'Sign in' : 'Connect'}
                        </button>\`
                  }
                </div>
              </div>
              <p class="text-xs text-zinc-500 leading-relaxed line-clamp-2">\${escapeHtml(app.description)}</p>
            </div>
          \`;
        })
        .join('');
    }

    function renderControlToggleSwitch(isOn, onclickExpr, ariaLabel) {
      return \`
        <button
          type="button"
          role="switch"
          aria-checked="\${isOn ? 'true' : 'false'}"
          aria-label="\${escapeHtml(ariaLabel)}"
          onclick="\${onclickExpr}"
          class="w-9 h-5 rounded-full p-0.5 flex items-center \${isOn ? 'bg-zinc-950 justify-end' : 'bg-zinc-200 justify-start'} transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        >
          <span class="w-4 h-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.18)] block transition-transform"></span>
        </button>
      \`;
    }

    function renderControlGlobalPermissions() {
      const container = document.getElementById('control-global-permissions');
      if (!container) return;
      const perms = getControlGlobalPerms();
      const rows = [
        { key: 'autoSignIn', title: 'Auto sign-in', desc: 'When a session expires' },
        { key: 'saveNewLogins', title: 'Save new logins', desc: 'After you sign in once' },
        { key: 'askBeforePaying', title: 'Ask before paying', desc: 'Every UPI or card payment' },
      ];
      container.innerHTML = rows
        .map(
          (row) => \`
            <div class="py-3.5 first:pt-2 last:pb-1 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-[13px] font-medium text-zinc-900 leading-snug">\${row.title}</div>
                <div class="text-[11.5px] text-zinc-400 mt-0.5 leading-snug">\${row.desc}</div>
              </div>
              \${renderControlToggleSwitch(
                Boolean(perms[row.key]),
                "toggleControlGlobalPerm('" + row.key + "')",
                row.title
              )}
            </div>
          \`
        )
        .join('');
    }

    function toggleControlGlobalPerm(key) {
      const perms = getControlGlobalPerms();
      perms[key] = !perms[key];
      saveControlGlobalPerms(perms);
      renderControlGlobalPermissions();
      const labels = {
        autoSignIn: 'Auto sign-in',
        saveNewLogins: 'Save new logins',
        askBeforePaying: 'Ask before paying',
      };
      showToast((labels[key] || 'Permission') + (perms[key] ? ' enabled' : ' turned off'));
    }

    function setControlFilter(filter) {
      currentControlFilter = filter;
      const tabs = ['all', 'signed_in', 'signed_out'];
      for (const t of tabs) {
        const btn = document.getElementById('control-filter-' + t);
        if (!btn) continue;
        btn.className =
          t === filter
            ? 'px-3.5 h-9 rounded-full bg-white border border-zinc-200/90 text-zinc-950 text-xs font-semibold shadow-2xs whitespace-nowrap transition-all cursor-pointer'
            : 'px-3 h-9 rounded-full bg-transparent border border-transparent text-zinc-500 hover:text-zinc-900 text-xs font-medium whitespace-nowrap transition-all cursor-pointer';
      }
      renderWebsiteLogins();
    }

    function toggleWebsiteAccordion(domain) {
      if (!domain) return;
      if (expandedControlDomains.has(domain)) {
        expandedControlDomains.delete(domain);
      } else {
        expandedControlDomains.add(domain);
      }
      renderWebsiteLogins();
    }

    async function toggleSitePermission(domain, permKey, ev) {
      if (ev) ev.stopPropagation();
      if (!domain) return;
      const item = websiteLogins.find((l) => l.domain === domain);
      const perms = getControlSitePerms(domain, item);
      const nextVal = !perms[permKey];
      setControlSitePerm(domain, permKey, nextVal);
      if (permKey === 'autoSignIn' && item) {
        item.autoRelogin = nextVal;
        if (item.username || item.email || item.phone) {
          fetch('/api/dashboard/logins/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              domain: item.domain,
              siteName: item.siteName,
              category: item.category,
              authMethod: item.authMethod === 'otp_only' ? 'otp_only' : 'password',
              username: item.username || item.userId || '',
              email: item.email || '',
              phone: item.phone || '',
              password: item.authMethod === 'otp_only' ? '' : item.password || '',
              loginUrl: item.loginUrl || undefined,
              notes: item.notes || undefined,
              autoRelogin: nextVal,
            }),
          }).catch(() => {});
        }
      }
      renderWebsiteLogins();
    }

    async function loadWebsiteLogins(forceInspect, showFeedback = false) {
      renderControlGlobalPermissions();
      if (Object.keys(revokingDomainStates).length > 0 && !showFeedback) {
        return;
      }
      const myGeneration = loginStateGeneration;
      const iconEl = document.getElementById('icon-refresh-logins');
      const syncStatusEl = document.getElementById('control-sync-status');

      if (showFeedback) {
        if (iconEl) iconEl.classList.add('animate-spin');
        if (syncStatusEl) syncStatusEl.textContent = 'Syncing...';
      }

      try {
        // Fast initial paint from host checkpoint if we don't have items rendered yet
        if (forceInspect && websiteLogins.length === 0) {
          try {
            const fastRes = await fetch('/api/dashboard/logins');
            if (fastRes.ok && myGeneration === loginStateGeneration) {
              const fastData = await fastRes.json();
              if (Array.isArray(fastData.logins) && fastData.logins.length > 0 && myGeneration === loginStateGeneration) {
                websiteLogins = fastData.logins;
                renderWebsiteLogins();
              }
            }
          } catch {}
        }

        if (forceInspect && isSyncingLogins && !showFeedback) return;
        if (forceInspect) isSyncingLogins = true;

        const res = await fetch('/api/dashboard/logins' + (forceInspect ? '?refresh=1' : ''));
        if (!res.ok) return;
        const data = await res.json();
        // Discard stale poll response if a user logout/dismiss action occurred while this fetch was in-flight
        if (myGeneration !== loginStateGeneration || Object.keys(revokingDomainStates).length > 0) {
          return;
        }
        websiteLogins = Array.isArray(data.logins) ? data.logins : [];
        renderWebsiteLogins();

        if (syncStatusEl) {
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
          syncStatusEl.textContent = 'Synced ' + timeStr;
        }
        if (showFeedback) {
          const activeCount = websiteLogins.filter((l) => l.loginStatus === 'logged_in').length;
          showToast('Synced browser sessions (' + activeCount + ' signed in).');
        }
      } catch (err) {
        console.warn('Error loading logins:', err);
      } finally {
        if (forceInspect) isSyncingLogins = false;
        if (showFeedback) {
          if (iconEl) iconEl.classList.remove('animate-spin');
        }
      }
    }

    const unmaskedLoginPasswords = new Set();

    function toggleRevealLoginPassword(domain, ev) {
      if (ev) ev.stopPropagation();
      if (!domain) return;
      if (unmaskedLoginPasswords.has(domain)) {
        unmaskedLoginPasswords.delete(domain);
      } else {
        unmaskedLoginPasswords.add(domain);
      }
      renderWebsiteLogins();
    }

    async function copyLoginCredentialValue(value, label) {
      if (!value) return;
      try {
        await navigator.clipboard.writeText(String(value));
        showToast('Copied ' + (label || 'credential') + ' to clipboard');
      } catch {
        showToast('Could not copy to clipboard');
      }
    }

    function handleLoginAuthMethodChange() {
      const sel = document.getElementById('wl-auth-method');
      const passContainer = document.getElementById('wl-password-container');
      const otpNotice = document.getElementById('wl-otp-notice');
      const passInput = document.getElementById('wl-password');
      if (!sel) return;
      if (sel.value === 'otp_only') {
        if (passContainer) passContainer.classList.add('hidden');
        if (otpNotice) otpNotice.classList.remove('hidden');
        if (passInput) passInput.value = '';
      } else {
        if (passContainer) passContainer.classList.remove('hidden');
        if (otpNotice) otpNotice.classList.add('hidden');
      }
    }

    function toggleModalPasswordVisibility() {
      const passInput = document.getElementById('wl-password');
      const btn = document.getElementById('wl-password-toggle-btn');
      if (!passInput || !btn) return;
      if (passInput.type === 'password') {
        passInput.type = 'text';
        btn.textContent = 'Hide';
      } else {
        passInput.type = 'password';
        btn.textContent = 'Show';
      }
    }

    let isEditingWebsiteLogin = false;

    function openWebsiteLoginModal(domain) {
      const modal = document.getElementById('website-login-modal');
      const titleEl = document.getElementById('website-login-modal-title');
      const subtitleEl = document.getElementById('website-login-modal-subtitle');
      const saveBtnTextEl = document.getElementById('wl-save-btn-text');
      const domainInput = document.getElementById('wl-domain');
      const siteNameInput = document.getElementById('wl-site-name');
      const authMethodInput = document.getElementById('wl-auth-method');
      const categoryInput = document.getElementById('wl-category');
      const usernameInput = document.getElementById('wl-username');
      const emailInput = document.getElementById('wl-email');
      const phoneInput = document.getElementById('wl-phone');
      const passwordInput = document.getElementById('wl-password');
      const loginUrlInput = document.getElementById('wl-login-url');
      const notesInput = document.getElementById('wl-notes');
      const autoReloginInput = document.getElementById('wl-auto-relogin');
      const toggleBtn = document.getElementById('wl-password-toggle-btn');

      if (!modal) return;
      const existing = domain ? websiteLogins.find((l) => l.domain === domain) : null;
      isEditingWebsiteLogin = Boolean(existing);

      if (passwordInput) passwordInput.type = 'password';
      if (toggleBtn) toggleBtn.textContent = 'Show';

      if (existing) {
        if (titleEl) titleEl.textContent = 'Edit website login';
        if (subtitleEl) subtitleEl.textContent = 'Update saved details for ' + (existing.siteName || existing.domain) + '.';
        if (saveBtnTextEl) saveBtnTextEl.textContent = 'Save changes';
        if (domainInput) domainInput.value = existing.domain || '';
        if (siteNameInput) siteNameInput.value = existing.siteName || '';
        if (authMethodInput) {
          authMethodInput.value = existing.authMethod === 'otp_only' ? 'otp_only' : 'password';
        }
        if (categoryInput) categoryInput.value = existing.category || '';
        if (usernameInput) usernameInput.value = existing.username || existing.userId || '';
        if (emailInput) emailInput.value = existing.email || '';
        if (phoneInput) phoneInput.value = existing.phone || '';
        if (passwordInput) passwordInput.value = existing.password || '';
        if (loginUrlInput) loginUrlInput.value = existing.loginUrl || '';
        if (notesInput) notesInput.value = existing.notes || '';
        if (autoReloginInput) autoReloginInput.checked = existing.autoRelogin !== false;
      } else {
        if (titleEl) titleEl.textContent = 'Add website login';
        if (subtitleEl) subtitleEl.textContent = 'Saved securely for automatic sign-in when sessions expire.';
        if (saveBtnTextEl) saveBtnTextEl.textContent = 'Save login';
        if (domainInput) domainInput.value = '';
        if (siteNameInput) siteNameInput.value = '';
        if (authMethodInput) authMethodInput.value = 'password';
        if (categoryInput) categoryInput.value = '';
        if (usernameInput) usernameInput.value = '';
        if (emailInput) emailInput.value = '';
        if (phoneInput) phoneInput.value = '';
        if (passwordInput) passwordInput.value = '';
        if (loginUrlInput) loginUrlInput.value = '';
        if (notesInput) notesInput.value = '';
        if (autoReloginInput) autoReloginInput.checked = true;
      }

      handleLoginAuthMethodChange();
      modal.classList.remove('hidden');
    }

    function closeWebsiteLoginModal() {
      const modal = document.getElementById('website-login-modal');
      if (modal) modal.classList.add('hidden');
    }

    async function handleSaveWebsiteLogin(e) {
      e.preventDefault();
      const domain = (document.getElementById('wl-domain')?.value || '').trim();
      const siteName = (document.getElementById('wl-site-name')?.value || '').trim();
      const authMethod = document.getElementById('wl-auth-method')?.value === 'otp_only' ? 'otp_only' : 'password';
      const category = (document.getElementById('wl-category')?.value || '').trim();
      const username = (document.getElementById('wl-username')?.value || '').trim();
      const email = (document.getElementById('wl-email')?.value || '').trim();
      const phone = (document.getElementById('wl-phone')?.value || '').trim();
      const password = document.getElementById('wl-password')?.value || '';
      const loginUrl = (document.getElementById('wl-login-url')?.value || '').trim();
      const notes = (document.getElementById('wl-notes')?.value || '').trim();
      const autoRelogin = Boolean(document.getElementById('wl-auto-relogin')?.checked);

      if (!domain) {
        showToast('Please enter a website domain.');
        return;
      }
      if (!username && !email && !phone) {
        showToast('Please provide at least a Username/ID, Email, or Phone number.');
        return;
      }
      if (authMethod === 'password' && password && /^\\d{4,8}$/.test(password.trim())) {
        showToast('4–8 digit numeric OTP codes are not allowed in the password field. Switch to OTP / verification code if this site uses OTPs.');
        return;
      }

      const saveBtn = document.getElementById('wl-save-btn');
      const saveBtnTextEl = document.getElementById('wl-save-btn-text');
      if (saveBtn) saveBtn.disabled = true;
      if (saveBtnTextEl) saveBtnTextEl.textContent = 'Saving...';

      try {
        const res = await fetch('/api/dashboard/logins/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            domain,
            siteName: siteName || undefined,
            category: category || undefined,
            authMethod,
            username,
            email,
            phone,
            password: authMethod === 'otp_only' ? '' : password,
            loginUrl: loginUrl || undefined,
            notes: notes || undefined,
            autoRelogin,
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || 'Failed to save credentials');
        }
        if (Array.isArray(data.logins)) {
          websiteLogins = data.logins;
        }
        setControlSitePerm(domain, 'autoSignIn', autoRelogin);
        expandedControlDomains.add(domain);
        renderWebsiteLogins();
        closeWebsiteLoginModal();
        showToast(isEditingWebsiteLogin ? 'Updated website login' : 'Saved website login');
      } catch (err) {
        showToast(err.message || 'Could not save website credentials');
      } finally {
        if (saveBtn) saveBtn.disabled = false;
        if (saveBtnTextEl) saveBtnTextEl.textContent = isEditingWebsiteLogin ? 'Save changes' : 'Save login';
      }
    }

    function renderWebsiteLogins() {
      renderControlGlobalPermissions();
      renderConsumerAppsDirectory();
      const listEl = document.getElementById('logins-accordion-list');
      const activeCount = websiteLogins.filter((l) => l.loginStatus === 'logged_in' && !revokingDomainStates[l.domain]).length;
      const savedCredsCount = websiteLogins.filter(
        (l) => l.loginStatus !== 'revoked' && !revokingDomainStates[l.domain] && (l.hasPassword || l.username || l.email || l.phone || l.storedInSupabase)
      ).length;
      const totalCookies = websiteLogins.reduce(
        (acc, l) => acc + (revokingDomainStates[l.domain] ? 0 : Number(l.cookieCount) || 0),
        0
      );

      const badgeEl = document.getElementById('badge-login-count');
      if (badgeEl) badgeEl.textContent = String(activeCount || savedCredsCount);
      const mActive = document.getElementById('metric-active-logins');
      if (mActive) mActive.textContent = String(activeCount);
      const mSaved = document.getElementById('metric-saved-credentials');
      if (mSaved) mSaved.textContent = String(savedCredsCount);
      const mCookies = document.getElementById('metric-total-cookies');
      if (mCookies) mCookies.textContent = String(totalCookies);

      if (!listEl) return;

      if (!hasAutoExpandedFirstControlDomain && websiteLogins.length > 0) {
        const firstPreferred = websiteLogins.find((l) => l.loginStatus === 'logged_in') || websiteLogins[0];
        if (firstPreferred && firstPreferred.domain) {
          expandedControlDomains.add(firstPreferred.domain);
        }
        hasAutoExpandedFirstControlDomain = true;
      }

      const searchInput = document.getElementById('control-search-input');
      const query = (searchInput?.value || '').trim().toLowerCase();

      const filtered = websiteLogins.filter((item) => {
        const isLoggedIn = item.loginStatus === 'logged_in' && !revokingDomainStates[item.domain];
        if (currentControlFilter === 'signed_in' && !isLoggedIn) return false;
        if (currentControlFilter === 'signed_out' && isLoggedIn) return false;
        if (query) {
          const hay = [
            item.siteName,
            item.domain,
            item.email,
            item.username,
            item.phone,
            item.category,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

      if (websiteLogins.length === 0) {
        listEl.innerHTML = \`
          <div class="py-14 px-6 text-center space-y-3">
            <div class="w-11 h-11 rounded-full bg-zinc-100 text-zinc-500 flex items-center justify-center mx-auto">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="9"/>
                <path d="M3.6 9h16.8M3.6 15h16.8"/>
                <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/>
              </svg>
            </div>
            <div class="text-sm font-semibold text-zinc-900">No websites connected yet</div>
            <p class="text-xs text-zinc-500 max-w-sm mx-auto leading-relaxed">
              Sign in to any website during a Windface chat task, or click <strong>Add login</strong> to store credentials for automatic sign-in.
            </p>
            <div class="pt-1">
              <button type="button" onclick="openWebsiteLoginModal()" class="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                <span>+ Add login</span>
              </button>
            </div>
          </div>
        \`;
        return;
      }

      if (filtered.length === 0) {
        listEl.innerHTML = \`
          <div class="py-12 px-6 text-center space-y-2">
            <div class="text-sm font-medium text-zinc-700">No matching websites</div>
            <p class="text-xs text-zinc-400">Try clearing your search or switching back to All.</p>
          </div>
        \`;
        return;
      }

      listEl.innerHTML = filtered
        .map((item) => {
          const domain = item.domain || '';
          const escapedDomain = escapeHtml(domain);
          const jsDomain = domain.replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'");
          const revokingState = revokingDomainStates[domain];
          const recentRevoke = recentlyRevokedDomains[domain];
          const isJustRevoked = Boolean(recentRevoke && Date.now() - recentRevoke.at < 20000);
          const isLoggedIn = item.loginStatus === 'logged_in' && !revokingState;
          const isExpanded = expandedControlDomains.has(domain);
          const sitePerms = getControlSitePerms(domain, item);
          const cookieCount = revokingState ? 0 : Number(item.cookieCount) || 0;
          const authLabel =
            item.authMethod === 'otp_only'
              ? 'Phone OTP'
              : item.hasPassword || item.password
              ? 'Password'
              : item.phone && !item.email && !item.username
              ? 'Phone OTP'
              : 'Session';

          const metaParts = [domain, authLabel];
          if (cookieCount > 0) {
            metaParts.push(cookieCount + (cookieCount === 1 ? ' cookie' : ' cookies'));
          }

          const signedInIdentity =
            item.email ||
            item.username ||
            item.userId ||
            item.phone ||
            (isLoggedIn ? item.accountHint || 'Active browser session' : 'No saved account');

          const matchedCatalogApp = findConsumerAppByHost(domain);
          const faviconUrl =
            matchedCatalogApp?.iconUrl ||
            ('https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://' + encodeURIComponent(domain) + '&size=128');
          const fallbackFaviconUrl =
            matchedCatalogApp?.fallbackIconUrl ||
            ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain) + '&sz=128');
          const isFullBleedLoginIcon = matchedCatalogApp?.iconFit === 'cover';
          const initial = String(item.siteName || domain || 'W').trim().charAt(0).toUpperCase();

          let statusHtml = '';
          if (revokingState) {
            statusHtml = \`
              <span class="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                <svg class="w-3 h-3 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="2.5"></circle>
                  <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"></path>
                </svg>
                <span>Revoking...</span>
              </span>
            \`;
          } else if (isLoggedIn) {
            statusHtml = \`
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                <span>Signed in</span>
              </span>
            \`;
          } else {
            statusHtml = \`
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <span class="w-1.5 h-1.5 rounded-full bg-zinc-300 shrink-0"></span>
                <span>\${isJustRevoked ? 'Revoked' : 'Signed out'}</span>
              </span>
            \`;
          }

          const isPasswordRevealed = unmaskedLoginPasswords.has(domain);
          const maskedPass =
            item.hasPassword && item.password
              ? '••••••••' + (item.password.length > 2 ? item.password.slice(-2) : '')
              : '';

          const jsSiteName = String(item.siteName || domain).replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'");
          const jsLoginUrl = String(item.loginUrl || '').replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'");

          const expandedHtml = isExpanded
            ? \`
              <div class="mt-3.5 sm:ml-[52px] rounded-[18px] bg-[#F4F4F5]/90 p-4 sm:p-5 space-y-3.5">
                <!-- Signed in as row -->
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="text-zinc-500">Signed in as</span>
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="font-semibold text-zinc-950 truncate">\${escapeHtml(signedInIdentity)}</span>
                    \${
                      item.hasPassword && item.password
                        ? \`<span class="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 border-l border-zinc-300 pl-2.5">
                            <span class="font-mono text-zinc-700">\${isPasswordRevealed ? escapeHtml(item.password) : escapeHtml(maskedPass)}</span>
                            <button type="button" onclick="toggleRevealLoginPassword('\${jsDomain}', event)" class="text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer">\${isPasswordRevealed ? 'Hide' : 'Show'}</button>
                          </span>\`
                        : ''
                    }
                  </div>
                </div>

                <!-- Drawer Action Footer -->
                <div class="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-zinc-200/70">
                  \${
                    !isLoggedIn
                      ? \`<button
                          type="button"
                          onclick="event.stopPropagation(); launchLiveLoginForDomain('\${jsDomain}', '\${jsSiteName}', '\${jsLoginUrl}')"
                          class="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-zinc-950 hover:bg-zinc-800 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Sign in in chat</span>
                        </button>\`
                      : ''
                  }
                  <button
                    type="button"
                    onclick="event.stopPropagation(); openWebsiteLoginModal('\${jsDomain}')"
                    class="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/80 text-xs font-semibold text-zinc-800 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <svg class="w-3 h-3 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                    </svg>
                    <span>Edit login</span>
                  </button>
                  \${
                    item.loginStatus === 'revoked' && !isLoggedIn
                      ? \`<button
                          type="button"
                          onclick="event.stopPropagation(); dismissRevokedLogin('\${jsDomain}')"
                          class="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/80 text-xs font-semibold text-zinc-600 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Remove</span>
                        </button>\`
                      : \`<button
                          type="button"
                          onclick="event.stopPropagation(); revokeLoginAccess('\${jsDomain}')"
                          \${revokingState ? 'disabled' : ''}
                          class="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-[#FEE2E2]/80 hover:bg-[#FECACA]/90 text-xs font-semibold text-[#DC2626] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          <span>\${revokingState ? 'Revoking...' : 'Revoke access'}</span>
                        </button>\`
                  }
                </div>
              </div>
            \`
            : '';

          return \`
            <div class="px-5 py-4 transition-colors">
              <div
                onclick="toggleWebsiteAccordion('\${jsDomain}')"
                role="button"
                tabindex="0"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleWebsiteAccordion('\${jsDomain}');}"
                class="flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <div class="flex items-center gap-3.5 min-w-0 flex-1">
                  <div class="w-10 h-10 rounded-full bg-white border border-zinc-200/80 flex items-center justify-center shrink-0 overflow-hidden \${isFullBleedLoginIcon ? 'p-0' : 'p-1.5'} shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <img
                      src="\${escapeHtml(faviconUrl)}"
                      alt="\${escapeHtml(item.siteName || domain)}"
                      referrerpolicy="no-referrer"
                      loading="lazy"
                      class="\${isFullBleedLoginIcon ? 'w-full h-full object-cover' : 'w-6 h-6 object-contain rounded-sm'}"
                      onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.className='w-6 h-6 object-contain rounded-sm';this.src='\${escapeHtml(fallbackFaviconUrl)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
                    />
                    <span class="hidden text-xs font-bold text-zinc-700">\${escapeHtml(initial)}</span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-[14.5px] font-semibold text-zinc-950 leading-snug truncate">\${escapeHtml(item.siteName || domain)}</span>
                      \${statusHtml}
                    </div>
                    <div class="text-xs text-zinc-500 mt-0.5 truncate">
                      \${escapeHtml(metaParts.join(' · '))}
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-3 shrink-0">
                  <div class="flex items-center gap-2.5" onclick="event.stopPropagation()">
                    <span class="text-xs text-zinc-400 hidden sm:inline whitespace-nowrap">Auto sign-in</span>
                    \${renderControlToggleSwitch(
                      sitePerms.autoSignIn,
                      "toggleSitePermission('" + jsDomain + "', 'autoSignIn', event)",
                      'Auto sign-in for ' + (item.siteName || domain)
                    )}
                  </div>
                  <span class="w-7 h-7 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors shrink-0">
                    <svg class="w-4 h-4 transition-transform duration-200 \${isExpanded ? 'rotate-180' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m6 9 6 6 6-6"/>
                    </svg>
                  </span>
                </div>
              </div>
              \${expandedHtml}
            </div>
          \`;
        })
        .join('');
    }

    async function handleRevokeAllAccess() {
      if (isRevokingAll) return;
      const targets = websiteLogins.filter(
        (l) => l.domain && (l.loginStatus === 'logged_in' || l.loginStatus === 'logged_out' || l.hasPassword || l.username || l.email || l.phone)
      );
      if (targets.length === 0) {
        showToast('No active website sessions or saved logins to revoke.');
        return;
      }

      const labelEl = document.getElementById('text-revoke-all-access');
      if (!isRevokeAllArmed) {
        isRevokeAllArmed = true;
        if (labelEl) labelEl.textContent = 'Click again to confirm (' + targets.length + ')';
        if (revokeAllConfirmTimer) clearTimeout(revokeAllConfirmTimer);
        revokeAllConfirmTimer = setTimeout(() => {
          isRevokeAllArmed = false;
          if (labelEl) labelEl.textContent = 'Revoke all access';
        }, 4500);
        return;
      }

      if (revokeAllConfirmTimer) clearTimeout(revokeAllConfirmTimer);
      isRevokeAllArmed = false;
      isRevokingAll = true;
      if (labelEl) labelEl.textContent = 'Revoking all...';

      try {
        for (const item of targets) {
          await revokeLoginAccess(item.domain);
        }
        showToast('Signed out everywhere and cleared saved logins.');
      } finally {
        isRevokingAll = false;
        if (labelEl) labelEl.textContent = 'Revoke all access';
      }
    }

    async function revokeLoginAccess(domain) {
      if (!domain || revokingDomainStates[domain]) return;
      loginStateGeneration++;
      unmaskedLoginPasswords.delete(domain);
      const existingItem = websiteLogins.find((l) => l.domain === domain);
      const initialCookies = existingItem ? Number(existingItem.cookieCount) || 0 : 0;

      // Step 1: Instant live UI feedback at 0ms
      revokingDomainStates[domain] = {
        stageText: 'Revoking & Wiping Credentials...',
        detailText:
          initialCookies > 0
            ? 'Revoking ' + initialCookies + ' cookies & deleting saved credentials for ' + domain + '...'
            : 'Deleting saved credentials & session tokens for ' + domain + '...',
      };
      renderWebsiteLogins();

      const stageTimer = setTimeout(() => {
        if (revokingDomainStates[domain]) {
          revokingDomainStates[domain] = {
            stageText: 'Wiping Browser & Saved Login...',
            detailText: 'Clearing cookies, storage & saved auto-login record...',
          };
          renderWebsiteLogins();
        }
      }, 220);

      const syncStatusEl = document.getElementById('control-sync-status');
      if (syncStatusEl) {
        syncStatusEl.textContent = 'Revoking ' + domain + '...';
      }

      let lastErr = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res = await fetch('/api/dashboard/logins/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ domain }),
          });
          if (!res.ok) {
            throw new Error('HTTP ' + res.status);
          }
          const data = await res.json();
          clearTimeout(stageTimer);
          loginStateGeneration++;
          delete revokingDomainStates[domain];
          recentlyRevokedDomains[domain] = {
            at: Date.now(),
            removedCookies: Number(data.removedCookies) || initialCookies,
          };
          if (Array.isArray(data.logins)) {
            websiteLogins = data.logins;
          } else if (existingItem) {
            existingItem.loginStatus = 'revoked';
            existingItem.cookieCount = 0;
            existingItem.authCookies = [];
            existingItem.hasLocalStorage = false;
            existingItem.hasPassword = false;
            existingItem.password = undefined;
            existingItem.username = undefined;
            existingItem.email = undefined;
            existingItem.phone = undefined;
            existingItem.accountHint = 'Signed out · Session & saved login revoked';
          }
          renderWebsiteLogins();
          if (syncStatusEl) {
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            syncStatusEl.textContent = 'Synced ' + timeStr;
          }
          showToast(data.message || 'Revoked access for ' + domain);
          return;
        } catch (err) {
          lastErr = err;
          if (attempt === 1) {
            await new Promise((r) => setTimeout(r, 300));
          }
        }
      }

      clearTimeout(stageTimer);
      delete revokingDomainStates[domain];
      renderWebsiteLogins();
      showToast('Could not reach server to revoke ' + domain + '. Please try again.');
      console.warn('Revoke error:', lastErr);
    }

    async function dismissRevokedLogin(domain) {
      if (!domain) return;
      loginStateGeneration++;
      delete recentlyRevokedDomains[domain];
      expandedControlDomains.delete(domain);
      try {
        const res = await fetch('/api/dashboard/logins/dismiss', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain }),
        });
        const data = await res.json();
        loginStateGeneration++;
        if (data.logins) {
          websiteLogins = data.logins;
          renderWebsiteLogins();
        }
        showToast(data.message || 'Removed ' + domain + ' from list.');
      } catch (err) {
        showToast('Failed to remove ' + domain);
      }
    }

    async function handleCustomDomainRevoke(e) {
      e.preventDefault();
      const input = document.getElementById('custom-revoke-domain');
      if (!input) return;
      const domain = input.value.trim();
      if (!domain) return;
      input.value = '';
      await revokeLoginAccess(domain);
    }

    // 3. INTEGRATIONS (COMPOSIO 50-APP INTEGRATION HUB)
    let currentIntegrationCategory = 'all';
    let currentDrawerActions = [];
    let activeOAuthPollTimer = null;
    let activeConnectingAppId = null;
    let activeComposioAuthUrl = '';
    const connectingAppStates = {};
    const disconnectingAppStates = {};

    const INTEGRATION_CATEGORIES = [
      'all',
      'connected',
      'Google Workspace',
      'Developer',
      'Communication',
      'Productivity',
      'Project Mgmt',
      'CRM & Sales',
      'Media & Social',
      'Finance & Commerce',
    ];

    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'COMPOSIO_OAUTH_SUCCESS') {
        loadIntegrations(true, true);
        const appId = event.data.appId;
        const matched = oauthIntegrations.find((i) => i.id === appId);
        showToast('Connected ' + (matched ? matched.name : appId || 'integration') + ' via Composio.');
      }
    });

    function updateIntegrationCategoryTabsUI() {
      const totalCount = oauthIntegrations.length;
      const connectedCount = oauthIntegrations.filter((i) => i.status === 'connected').length;

      for (const c of INTEGRATION_CATEGORIES) {
        const btn = document.getElementById('int-cat-' + c);
        if (!btn) continue;

        btn.className =
          c === currentIntegrationCategory
            ? 'px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[#1E75A6] text-white shadow-2xs whitespace-nowrap shrink-0 cursor-pointer'
            : 'px-3.5 py-1.5 text-xs font-medium rounded-full bg-zinc-100/90 text-zinc-700 hover:bg-[#89CFF0]/25 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

        if (c === 'all') {
          btn.textContent = 'All (' + totalCount + ')';
        } else if (c === 'connected') {
          btn.textContent = 'Connected (' + connectedCount + ')';
        } else {
          const catCount = oauthIntegrations.filter((i) => i.category === c).length;
          btn.textContent = c + ' (' + catCount + ')';
        }
      }
    }

    function setIntegrationCategory(cat) {
      currentIntegrationCategory = cat;
      updateIntegrationCategoryTabsUI();
      renderIntegrations();
    }

    async function loadIntegrations(syncRemote = false, silent = false) {
      const iconEl = document.getElementById('icon-sync-integrations');
      const textEl = document.getElementById('text-sync-integrations');
      if (syncRemote && !silent) {
        if (iconEl) iconEl.classList.add('animate-spin');
        if (textEl) textEl.textContent = 'Syncing...';
      }

      try {
        const url = syncRemote
          ? '/api/dashboard/integrations?sync=true'
          : '/api/dashboard/integrations';
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        oauthIntegrations = Array.isArray(data.integrations) ? data.integrations : [];
        const connectedCount = oauthIntegrations.filter((i) => i.status === 'connected').length;
        const totalCount = oauthIntegrations.length;
        const badgeEl = document.getElementById('badge-integrations-count');
        if (badgeEl) badgeEl.textContent = connectedCount + '/' + totalCount;

        const kpiConn = document.getElementById('composio-kpi-connected');
        if (kpiConn) kpiConn.textContent = connectedCount + ' / ' + totalCount;

        const kpiCat = document.getElementById('composio-kpi-catalog');
        if (kpiCat) kpiCat.textContent = totalCount + ' Apps · 8 Categories';

        const kpiAct = document.getElementById('composio-kpi-actions');
        if (kpiAct && data.totalActionsCount) {
          kpiAct.textContent = data.totalActionsCount + '+ Live Actions';
        }

        updateIntegrationCategoryTabsUI();
        renderIntegrations();
        if (typeof renderNudgesPage === 'function' && Array.isArray(agentNudgesList) && agentNudgesList.length > 0) {
          renderNudgesPage();
        }
        if (typeof updateNudgeModalIconPreview === 'function') {
          updateNudgeModalIconPreview();
        }

        if (syncRemote && !silent) {
          showToast(
            'Synced ' +
              totalCount +
              ' integrations (' +
              connectedCount +
              ' active ' +
              (connectedCount === 1 ? 'connection' : 'connections') +
              ').'
          );
        }
      } catch (err) {
        console.warn('Error loading integrations:', err);
        if (syncRemote && !silent) {
          showToast('Failed to sync connections.');
        }
      } finally {
        if (syncRemote && !silent) {
          if (iconEl) iconEl.classList.remove('animate-spin');
          if (textEl) textEl.textContent = 'Sync Connections';
        }
      }
    }

    function renderIntegrations() {
      const grid = document.getElementById('integrations-grid');
      if (!grid) return;

      const query = (document.getElementById('integrations-search-input')?.value || '')
        .trim()
        .toLowerCase();

      // Always keep connected apps pinned to the top
      const sorted = oauthIntegrations.slice().sort((a, b) => {
        if (a.status === 'connected' && b.status !== 'connected') return -1;
        if (a.status !== 'connected' && b.status === 'connected') return 1;
        return 0;
      });

      const filtered = sorted.filter((item) => {
        if (currentIntegrationCategory === 'connected' && item.status !== 'connected') {
          return false;
        }
        if (
          currentIntegrationCategory !== 'all' &&
          currentIntegrationCategory !== 'connected' &&
          item.category !== currentIntegrationCategory
        ) {
          return false;
        }
        if (query) {
          const hay = (
            item.name +
            ' ' +
            item.id +
            ' ' +
            item.category +
            ' ' +
            item.description +
            ' ' +
            (item.scopes || []).join(' ')
          ).toLowerCase();
          return hay.includes(query);
        }
        return true;
      });

      if (filtered.length === 0) {
        const isConnTab = currentIntegrationCategory === 'connected' && !query;
        grid.innerHTML = \`
          <div class="col-span-full p-8 rounded-2xl glass-card text-center space-y-3">
            <div class="text-sm font-semibold text-zinc-800">\${isConnTab ? 'No apps connected yet' : 'No matching integrations found'}</div>
            <p class="text-xs text-zinc-500">\${isConnTab ? 'Switch to All (' + oauthIntegrations.length + ') and click Connect on any app (like Gmail, GitHub, Slack, Notion, or Zoho) to authorize it.' : 'Try clearing your search filter or switching back to All (' + oauthIntegrations.length + ').'}</p>
            <button onclick="document.getElementById('integrations-search-input').value=''; setIntegrationCategory('all');" class="px-4 py-2 text-xs font-semibold glass-btn text-zinc-800 rounded-xl">
              View All \${oauthIntegrations.length} Apps
            </button>
          </div>
        \`;
        return;
      }

      grid.innerHTML = filtered
        .map((item) => {
          const isConnected = item.status === 'connected';
          const isConnecting = Boolean(connectingAppStates[item.id]);
          const isDisconnecting = Boolean(disconnectingAppStates[item.id]);
          const actionsCount = item.actionCount || 1;
          const initials = String(item.name || item.id || 'AP')
            .slice(0, 2)
            .toUpperCase();
          const primaryIcon = item.iconUrl || ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(item.id + '.com') + '&sz=128');
          const fallbackIcon = item.fallbackIconUrl || primaryIcon;

          const catChipClass =
            item.category === 'Google Workspace' || item.category === 'Productivity'
              ? 'bg-[#E6E6FA] text-[#5B3FA3]'
              : item.category === 'Developer' || item.category === 'Project Mgmt'
              ? 'bg-[#89CFF0]/45 text-[#145B84]'
              : item.category === 'Communication' || item.category === 'Media & Social'
              ? 'bg-[#FFE5B4]/80 text-[#9A5314]'
              : 'bg-[#AAF0D1]/70 text-[#146C50]';

          return \`
            <div class="bg-white rounded-2xl border transition-all duration-200 p-5 flex flex-col justify-between space-y-4 relative group \${isConnected ? 'border-emerald-200/90 shadow-2xs ring-1 ring-emerald-500/10' : 'border-zinc-200/90 shadow-2xs hover:shadow-md hover:border-zinc-300'}">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-200/80 shadow-2xs flex items-center justify-center p-2.5 shrink-0 group-hover:scale-105 transition-transform duration-200">
                      <img
                        src="\${escapeHtml(primaryIcon)}"
                        alt="\${escapeHtml(item.name)}"
                        loading="lazy"
                class="w-7 h-7 sm:w-9 sm:h-9 object-contain"
                        onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='\${escapeHtml(fallbackIcon)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
                      />
                      <span class="hidden text-xs font-bold text-[#E60076]">\${escapeHtml(initials)}</span>
                    </div>
                    <div class="min-w-0 flex-1 pt-0.5">
                      <h3 class="text-sm sm:text-base font-bold text-zinc-900 truncate leading-snug group-hover:text-zinc-950 transition-colors">\${escapeHtml(item.name)}</h3>
                      <div class="mt-1 flex items-center">
                        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold \${catChipClass}">\${escapeHtml(item.category)}</span>
                      </div>
                    </div>
                  </div>
                  \${
                    isConnected
                      ? \`<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap shrink-0">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <span>Connected</span>
                        </span>\`
                      : \`<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-100/80 text-zinc-500 border border-zinc-200/60 whitespace-nowrap shrink-0">
                          <span class="w-1.5 h-1.5 rounded-full bg-zinc-300"></span>
                          <span>Available</span>
                        </span>\`
                  }
                </div>
                <p class="text-xs text-zinc-600 leading-relaxed line-clamp-2 min-h-[34px]">\${escapeHtml(item.description)}</p>
              </div>

              <div class="pt-3.5 border-t border-zinc-100 flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium truncate">
                  <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span><strong class="font-semibold text-zinc-700">\${actionsCount}</strong> \${actionsCount === 1 ? 'action' : 'actions'}</span>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  \${
                    isConnected
                      ? \`
                        <button
                          type="button"
                          onclick="launchComposioPopupOAuth('\${escapeHtml(item.id)}', true)"
                          \${isConnecting ? 'disabled' : ''}
                          class="px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-xl shadow-2xs active:scale-95 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          \${isConnecting ? 'Linking...' : 'Reconnect'}
                        </button>
                        <button
                          type="button"
                          onclick="disconnectOAuth('\${escapeHtml(item.id)}')"
                          \${isDisconnecting ? 'disabled' : ''}
                          class="px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:text-red-700 bg-white hover:bg-red-50 border border-red-200/80 rounded-xl shadow-2xs active:scale-95 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          \${isDisconnecting ? 'Removing...' : 'Disconnect'}
                        </button>
                      \`
                      : \`
                        <button
                          type="button"
                          onclick="launchComposioPopupOAuth('\${escapeHtml(item.id)}', false)"
                          \${isConnecting ? 'disabled' : ''}
                          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <svg class="w-3 h-3 text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
                          </svg>
                          <span>\${isConnecting ? 'Connecting...' : 'Connect'}</span>
                        </button>
                      \`
                  }
                </div>
              </div>
            </div>
          \`;
        })
        .join('');
    }

    function getComposioPermissionIconSvg(kind) {
      if (kind === 'eye') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
      if (kind === 'calendar-plus') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M12 13v4"/><path d="M10 15h4"/></svg>';
      }
      if (kind === 'edit') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
      }
      if (kind === 'trash') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>';
      }
      if (kind === 'send') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';
      }
      if (kind === 'plus') {
        return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>';
      }
      return '<svg class="w-4 h-4 text-zinc-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
    }

    function buildComposioPermissionRows(item) {
      const scopesList = Array.isArray(item.scopes) ? item.scopes : [];
      if (item.id === 'googlecalendar') {
        return [
          { icon: 'eye', label: 'View your events', scope: 'calendar.readonly' },
          { icon: 'calendar-plus', label: 'Create events', scope: 'calendar.events' },
          { icon: 'edit', label: 'Edit events', scope: 'calendar.events' },
          { icon: 'trash', label: 'Delete events', scope: 'calendar.events' },
        ];
      }
      if (item.id === 'gmail') {
        return [
          { icon: 'eye', label: 'Read your emails', scope: 'gmail.readonly' },
          { icon: 'send', label: 'Send emails', scope: 'gmail.send' },
          { icon: 'edit', label: 'Organize and modify emails', scope: 'gmail.modify' },
        ];
      }
      return scopesList.map((scope) => {
        const rawScope = String(scope || '');
        const lower = rawScope.toLowerCase();
        const withoutUrl = rawScope.includes('://') ? rawScope.slice(rawScope.lastIndexOf('/') + 1) : rawScope;
        const prettyBase = withoutUrl
          .replace(/[._:/-]+/g, ' ')
          .trim();
        const capLabel = prettyBase
          ? prettyBase.charAt(0).toUpperCase() + prettyBase.slice(1)
          : 'Access workspace data';
        if (lower.includes('readonly') || lower.includes('read') || lower.includes('view')) {
          return { icon: 'eye', label: capLabel, scope };
        }
        if (lower.includes('delete') || lower.includes('remove')) {
          return { icon: 'trash', label: capLabel, scope };
        }
        if (lower.includes('send') || lower.includes('publish')) {
          return { icon: 'send', label: capLabel, scope };
        }
        if (lower.includes('create') || lower.includes('add') || lower.includes('insert')) {
          return { icon: 'plus', label: capLabel, scope };
        }
        if (lower.includes('write') || lower.includes('edit') || lower.includes('modify') || lower.includes('update')) {
          return { icon: 'edit', label: capLabel, scope };
        }
        return { icon: 'shield', label: capLabel, scope };
      });
    }

    function renderComposioConnectModalState(item, state) {
      const container = document.getElementById('oauth-modal-body');
      if (!container || !item) return;

      const primaryIcon =
        item.iconUrl ||
        'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(item.id + '.com') + '&sz=128';
      const fallbackIcon = item.fallbackIconUrl || primaryIcon;
      const initials = String(item.name || item.id || 'AP')
        .slice(0, 2)
        .toUpperCase();
      const isGoogleProvider =
        item.provider === 'google' ||
        String(item.category || '').toLowerCase().includes('google');
      const providerLabel = isGoogleProvider ? 'Google' : item.name;

      const iconTileHtml = \`
          <img
            src="\${escapeHtml(primaryIcon)}"
            alt="\${escapeHtml(item.name)}"
            class="w-7 h-7 object-contain"
            onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='\${escapeHtml(fallbackIcon)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
          />
          <span class="hidden text-xs font-bold text-[#E60076]">\${escapeHtml(initials)}</span>
        \`;

      let bodySectionHtml = '';

      if (state.stage === 'loading') {
        bodySectionHtml = \`
          <div class="p-6 rounded-[20px] bg-[#F4F4F6] flex flex-col items-center justify-center text-center space-y-3">
            <div class="w-10 h-10 rounded-2xl bg-white border border-zinc-200/70 shadow-2xs flex items-center justify-center">
              <svg class="w-5 h-5 text-[#E60076] animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.5"></circle>
                <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"></path>
              </svg>
            </div>
            <div class="space-y-1">
              <div class="text-[13.5px] font-semibold text-zinc-950">Generating secure connection link...</div>
              <p class="text-xs text-zinc-500">Requesting authentication session for \${escapeHtml(item.name)}.</p>
            </div>
          </div>
        \`;
      } else if (state.stage === 'error') {
        bodySectionHtml = \`
          <div class="p-4 rounded-[20px] bg-red-50/80 border border-red-200/80 text-xs text-red-700 space-y-3">
            <div class="flex items-center gap-2 font-semibold text-red-900 text-[13.5px]">
              <svg class="w-4 h-4 text-red-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span>Could not generate auth link</span>
            </div>
            <p class="leading-relaxed text-red-700">\${escapeHtml(state.error || 'Unknown error occurred while contacting auth provider.')}</p>
            <button
              type="button"
              onclick="launchComposioPopupOAuth('\${escapeHtml(item.id)}', true)"
              class="h-9 px-4 rounded-full bg-[#111113] hover:bg-zinc-800 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Retry connection
            </button>
          </div>
        \`;
      } else if (state.stage === 'ready') {
        bodySectionHtml = \`
          <div class="space-y-4">
            <div class="space-y-2.5">
              <a
                href="\${escapeHtml(state.authUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                onclick="onComposioAuthLinkClicked('\${escapeHtml(item.id)}')"
                class="w-full h-[50px] px-5 rounded-full bg-[#111113] hover:bg-zinc-800 active:scale-[0.99] text-white font-semibold text-[15px] flex items-center justify-center gap-2 text-center cursor-pointer transition-all"
              >
                <span>Continue with \${escapeHtml(providerLabel)}</span>
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
              </a>
              <p class="text-center text-[12.5px] text-zinc-400">
                Opens \${escapeHtml(providerLabel)} in a new tab. \${item.authMode === 'API_KEY' ? 'Enter your credentials, then come back.' : 'Approve access, then come back.'}
              </p>
            </div>

            <div class="rounded-[18px] bg-[#F4F4F6] px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-6 h-6 rounded-full bg-[#FCE7F3] flex items-center justify-center shrink-0">
                  <span class="w-2.5 h-2.5 rounded-full bg-[#E60076] animate-pulse"></span>
                </span>
                <span id="oauth-modal-poll-status" class="text-[13.5px] text-zinc-600 truncate">
                  \${escapeHtml(state.statusText || 'Waiting for approval...')}
                </span>
              </div>
              <button
                type="button"
                id="btn-verify-composio-now"
                onclick="verifyComposioConnectionNow('\${escapeHtml(item.id)}', false)"
                class="text-[13.5px] font-semibold text-zinc-900 hover:text-black transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Verify now
              </button>
            </div>

            <div class="flex items-center justify-center gap-1.5 text-[13px] pt-0.5">
              <span class="text-zinc-400">Or share this link</span>
              <button
                type="button"
                onclick="copyComposioAuthLink('\${escapeHtml(state.authUrl)}')"
                class="inline-flex items-center gap-1.5 font-medium text-zinc-900 hover:text-black transition-colors cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-zinc-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="11" height="11" x="9" y="9" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>Copy link</span>
              </button>
            </div>
          </div>
        \`;
      }

      const permissionRows = buildComposioPermissionRows(item);
      const actionsCount =
        typeof item.actionCount === 'number' && item.actionCount > permissionRows.length
          ? item.actionCount
          : permissionRows.length;
      let scopesHtml = '';
      if (permissionRows.length > 0) {
        const rowsHtml = permissionRows
          .map((row) => \`
            <div class="px-3.5 py-3 flex items-center justify-between gap-3">
              <span class="flex items-center gap-3 min-w-0">
                \${getComposioPermissionIconSvg(row.icon)}
                <span class="text-[13.5px] font-medium text-zinc-900 truncate">\${escapeHtml(row.label)}</span>
              </span>
              <span class="text-[12px] font-mono text-zinc-400 shrink-0">\${escapeHtml(row.scope)}</span>
            </div>
          \`)
          .join('');
        scopesHtml = \`
          <details open class="group rounded-[20px] bg-[#F4F4F6] p-1.5">
            <summary class="list-none cursor-pointer px-3 py-2.5 flex items-center justify-between gap-3 select-none [&::-webkit-details-marker]:hidden">
              <span class="flex items-center gap-2 text-[13.5px]">
                <svg class="w-4 h-4 text-zinc-800 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="M12 22V2L4 5v7c0 6 8 10 8 10z" fill="currentColor"/>
                </svg>
                <span class="font-semibold text-zinc-900">Permissions</span>
                <span class="text-zinc-400">· \${actionsCount} \${actionsCount === 1 ? 'action' : 'actions'}</span>
              </span>
              <svg class="w-4 h-4 text-zinc-500 transition-transform duration-150 group-open:rotate-180 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div class="mt-1 rounded-[14px] bg-white border border-zinc-200/50 divide-y divide-zinc-100 max-h-[216px] overflow-y-auto">
              \${rowsHtml}
            </div>
          </details>
        \`;
      }

      container.innerHTML = \`
        <div class="flex items-center justify-between gap-3.5">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="w-12 h-12 rounded-2xl bg-white border border-zinc-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-center justify-center p-2.5 shrink-0">
              \${iconTileHtml}
            </div>
            <div class="min-w-0">
              <p class="text-[13px] text-zinc-500 truncate">\${escapeHtml(item.category)}</p>
              <h2 class="text-[20px] font-bold text-zinc-950 tracking-[-0.025em] leading-tight truncate">Connect \${escapeHtml(item.name)}</h2>
            </div>
          </div>
          <button type="button" onclick="closeOAuthModal()" aria-label="Close dialog" class="w-9 h-9 rounded-full bg-white border border-zinc-200/90 hover:bg-zinc-50 flex items-center justify-center text-zinc-800 hover:text-zinc-950 transition-colors shrink-0 cursor-pointer">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <p class="text-[14px] text-zinc-500 leading-[1.55]">\${escapeHtml(item.description)}</p>

        \${scopesHtml}

        \${bodySectionHtml}

        <div class="pt-4 border-t border-zinc-100 flex items-start gap-2.5 text-[12px] leading-relaxed text-zinc-400">
          <svg class="w-3.5 h-3.5 mt-0.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Z"/>
          </svg>
          <span>You can disconnect anytime. Windface never sees your \${escapeHtml(providerLabel)} password.</span>
        </div>
      \`;
    }

    function copyComposioAuthLink(url) {
      if (!url) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast('Copied authorization link to clipboard.');
        }).catch(() => {});
      }
    }

    function onComposioAuthLinkClicked(appId) {
      const statusEl = document.getElementById('oauth-modal-poll-status');
      if (statusEl) {
        statusEl.textContent = 'Waiting for approval...';
      }
      startComposioStatusPolling(appId);
    }

    function startComposioStatusPolling(appId) {
      if (activeOAuthPollTimer) clearInterval(activeOAuthPollTimer);
      activeOAuthPollTimer = setInterval(() => {
        if (!activeConnectingAppId || activeConnectingAppId !== appId) {
          clearInterval(activeOAuthPollTimer);
          activeOAuthPollTimer = null;
          return;
        }
        verifyComposioConnectionNow(appId, true);
      }, 3000);
    }

    async function verifyComposioConnectionNow(appId, isSilentPoll = false) {
      const btn = document.getElementById('btn-verify-composio-now');
      const statusEl = document.getElementById('oauth-modal-poll-status');
      if (!isSilentPoll && btn) {
        btn.disabled = true;
        btn.textContent = 'Checking...';
      }

      try {
        const res = await fetch('/api/dashboard/integrations/status?appId=' + encodeURIComponent(appId));
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.integrations)) {
          oauthIntegrations = data.integrations;
        }
        if (data.connected) {
          if (activeOAuthPollTimer) {
            clearInterval(activeOAuthPollTimer);
            activeOAuthPollTimer = null;
          }
          const matched = oauthIntegrations.find((i) => i.id === appId);
          closeOAuthModal();
          await loadIntegrations(false, true);
          showToast('Connected ' + (matched ? matched.name : appId) + ' successfully!');
          return;
        }

        if (!isSilentPoll) {
          if (statusEl) {
            statusEl.textContent = 'Still waiting for approval...';
          }
          showToast('Authorization not completed yet. Finish signing in on the opened tab and click Verify again.');
        }
      } catch (err) {
        if (!isSilentPoll) {
          showToast('Could not verify connection status right now.');
        }
      } finally {
        if (!isSilentPoll && btn) {
          btn.disabled = false;
          btn.textContent = 'Verify now';
        }
      }
    }

    async function launchComposioPopupOAuth(appId, forceNew = false) {
      const item = oauthIntegrations.find((i) => i.id === appId);
      if (!item) return;

      activeConnectingAppId = appId;
      connectingAppStates[appId] = true;
      renderIntegrations();

      const modal = document.getElementById('oauth-modal');
      if (modal) modal.classList.remove('hidden');
      renderComposioConnectModalState(item, { stage: 'loading' });

      try {
        const res = await fetch('/api/dashboard/integrations/initiate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appId,
            forceNew: Boolean(forceNew),
            account: item.connectedAccount || 'ashutoshrishi844101@gmail.com',
          }),
        });
        const data = await res.json();
        delete connectingAppStates[appId];
        renderIntegrations();

        if (!res.ok || !data.ok) {
          renderComposioConnectModalState(item, {
            stage: 'error',
            error: data.error || 'Failed to generate authentication link.',
          });
          return;
        }

        if (data.alreadyConnected) {
          if (Array.isArray(data.integrations)) {
            oauthIntegrations = data.integrations;
          }
          closeOAuthModal();
          await loadIntegrations(false, true);
          showToast(item.name + ' is already connected and active!');
          return;
        }

        if (data.redirectUrl) {
          activeComposioAuthUrl = data.redirectUrl;
          renderComposioConnectModalState(item, {
            stage: 'ready',
            authUrl: data.redirectUrl,
            statusText: 'Waiting for approval...',
          });
          startComposioStatusPolling(appId);
          return;
        }

        renderComposioConnectModalState(item, {
          stage: 'error',
          error: 'Could not retrieve an authentication URL.',
        });
      } catch (err) {
        delete connectingAppStates[appId];
        renderIntegrations();
        renderComposioConnectModalState(item, {
          stage: 'error',
          error: 'Network error while generating auth link.',
        });
      }
    }

    async function openComposioActionsDrawer(appId) {
      const item = oauthIntegrations.find((i) => i.id === appId);
      if (!item) return;

      const drawer = document.getElementById('composio-actions-drawer');
      if (!drawer) return;

      const iconWrap = document.getElementById('drawer-app-icon-wrap');
      if (iconWrap) {
        const primaryIcon = item.iconUrl || ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(item.id + '.com') + '&sz=128');
        const fallbackIcon = item.fallbackIconUrl || primaryIcon;
        const initials = String(item.name || item.id || 'AP').slice(0, 2).toUpperCase();
        iconWrap.innerHTML = \`
          <img
            src="\${escapeHtml(primaryIcon)}"
            alt="\${escapeHtml(item.name)}"
            class="w-5 h-5 object-contain"
            onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='\${escapeHtml(fallbackIcon)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
          />
          <span class="hidden text-xs font-bold text-[#E60076]">\${escapeHtml(initials)}</span>
        \`;
      }

      document.getElementById('drawer-app-meta').textContent =
        item.category + ' · ' + (item.authMode === 'API_KEY' ? 'API Key' : 'OAuth 2.0') + ' · ' + (item.status === 'connected' ? 'Connected' : 'Not Connected');
      document.getElementById('drawer-app-title').textContent = item.name + ' — Actions & Test Runner';
      document.getElementById('composio-test-app-id').value = item.id;
      document.getElementById('composio-test-output-wrap').classList.add('hidden');

      const connBtn = document.getElementById('drawer-connect-btn');
      if (connBtn) {
        if (item.status !== 'connected') {
          connBtn.classList.remove('hidden');
          connBtn.onclick = () => {
            closeComposioActionsDrawer();
            launchComposioPopupOAuth(item.id, false);
          };
        } else {
          connBtn.classList.add('hidden');
        }
      }

      drawer.classList.remove('hidden');
      const listEl = document.getElementById('drawer-actions-list');
      listEl.innerHTML = '<div class="p-4 text-center text-xs text-zinc-500">Loading actions...</div>';

      try {
        const res = await fetch('/api/dashboard/integrations/actions?appId=' + encodeURIComponent(appId));
        const data = await res.json();
        currentDrawerActions = Array.isArray(data.actions) ? data.actions : [];
        document.getElementById('drawer-actions-count').textContent =
          currentDrawerActions.length + ' ' + (currentDrawerActions.length === 1 ? 'action' : 'actions');

        if (currentDrawerActions.length === 0) {
          listEl.innerHTML = '<div class="p-4 text-center text-xs text-zinc-500">No actions found for this toolkit.</div>';
          return;
        }

        selectDrawerAction(0);
      } catch (err) {
        listEl.innerHTML = '<div class="p-4 text-center text-xs text-red-600">Failed to load actions.</div>';
      }
    }

    function selectDrawerAction(idx) {
      const act = currentDrawerActions[idx];
      if (!act) return;

      document.getElementById('composio-test-slug').value = act.slug;
      document.getElementById('composio-test-args').value = JSON.stringify(act.sampleArgs || {}, null, 2);

      const listEl = document.getElementById('drawer-actions-list');
      if (!listEl) return;

      listEl.innerHTML = currentDrawerActions
        .map((a, i) => {
          const isSelected = i === idx;
          const paramKeys = Object.keys(a.parameters || {});
          return \`
            <div
              onclick="selectDrawerAction(\${i})"
              class="p-3.5 rounded-xl border transition-all cursor-pointer \${
                isSelected
                  ? 'border-[#E60076]/50 bg-[#FDF2F8]'
                  : 'border-zinc-200/80 bg-zinc-50/60 hover:bg-zinc-100/70'
              }"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-zinc-900">\${escapeHtml(a.name)}</span>
                <code class="text-[11px] font-mono text-[#BE185D] tabular-nums">\${escapeHtml(a.slug)}</code>
              </div>
              <p class="text-xs text-zinc-600 mt-1">\${escapeHtml(a.description)}</p>
              <div class="text-[11px] text-zinc-400 mt-1.5 font-mono">
                Params: \${paramKeys.length > 0 ? escapeHtml(paramKeys.join(' · ')) : 'none'}
              </div>
            </div>
          \`;
        })
        .join('');
    }

    function closeComposioActionsDrawer() {
      const drawer = document.getElementById('composio-actions-drawer');
      if (drawer) drawer.classList.add('hidden');
    }

    async function handleRunComposioTestAction(e) {
      e.preventDefault();
      const appId = document.getElementById('composio-test-app-id').value;
      const actionSlug = document.getElementById('composio-test-slug').value;
      const rawArgs = document.getElementById('composio-test-args').value;
      const outWrap = document.getElementById('composio-test-output-wrap');
      const outPre = document.getElementById('composio-test-output');
      const runBtn = document.getElementById('composio-test-run-btn');

      let parsedArgs = {};
      try {
        parsedArgs = rawArgs.trim() ? JSON.parse(rawArgs) : {};
      } catch (jsonErr) {
        showToast('Invalid JSON in Action Input Parameters.');
        return;
      }

      if (runBtn) {
        runBtn.disabled = true;
        runBtn.textContent = 'Executing on Composio...';
      }

      try {
        const res = await fetch('/api/dashboard/integrations/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appId,
            actionSlug,
            arguments: parsedArgs,
          }),
        });
        const data = await res.json();
        outWrap.classList.remove('hidden');
        outPre.textContent = JSON.stringify(data, null, 2);
        if (data.ok) {
          showToast('Executed ' + actionSlug + ' on Composio successfully.');
          loadIntegrations(false, true);
        } else {
          showToast(data.error || 'Action execution returned an error.');
        }
      } catch (err) {
        outWrap.classList.remove('hidden');
        outPre.textContent = JSON.stringify({ ok: false, error: String(err) }, null, 2);
      } finally {
        if (runBtn) {
          runBtn.disabled = false;
          runBtn.textContent = 'Run Test Action';
        }
      }
    }

    function openOAuthModal(id) {
      launchComposioPopupOAuth(id, false);
    }

    function closeOAuthModal() {
      activeConnectingAppId = null;
      if (activeOAuthPollTimer) {
        clearInterval(activeOAuthPollTimer);
        activeOAuthPollTimer = null;
      }
      const modal = document.getElementById('oauth-modal');
      if (modal) modal.classList.add('hidden');
    }

    async function disconnectOAuth(id) {
      const item = oauthIntegrations.find((i) => i.id === id);
      disconnectingAppStates[id] = true;
      renderIntegrations();
      try {
        const res = await fetch('/api/dashboard/integrations/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        delete disconnectingAppStates[id];
        if (data.integrations) {
          oauthIntegrations = data.integrations;
          await loadIntegrations(false, true);
          showToast('Disconnected ' + (item ? item.name : id) + ' from Composio.');
        } else {
          renderIntegrations();
        }
      } catch (err) {
        delete disconnectingAppStates[id];
        renderIntegrations();
        showToast('Failed to disconnect integration.');
      }
    }

    // 5. MEMORY & DATA (SINGLE CONSTRAINED EDITABLE & DELETABLE AGENT MEMORY BOX)
    let isMemoryDirty = false;
    let lastLoadedAgentMemory = '';

    function updateMemoryStatsUi(text, updatedAtStr, statusLabel = 'Synced') {
      const clean = String(text || '');
      const lines = clean
        .split('\\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const lineCount = lines.length;
      const charCount = clean.length;

      const counterEl = document.getElementById('memory-char-counter');
      if (counterEl) {
        counterEl.textContent = charCount + ' ' + (charCount === 1 ? 'character' : 'characters') + ' · ' + lineCount + ' ' + (lineCount === 1 ? 'line' : 'lines');
      }

      const metaEl = document.getElementById('memory-updated-meta');
      if (metaEl) {
        const timeStr = updatedAtStr ? new Date(updatedAtStr).toLocaleString() : 'Just now';
        metaEl.textContent = (lineCount === 0 ? 'Memory is empty' : lineCount + ' remembered ' + (lineCount === 1 ? 'item' : 'items')) + ' · Last updated ' + timeStr;
      }

      const statusEl = document.getElementById('memory-sync-status');
      if (statusEl) {
        if (statusLabel === 'Unsaved edits') {
          statusEl.textContent = 'Unsaved edits';
          statusEl.className = 'px-2 py-0.5 text-[11px] font-medium rounded-md bg-amber-50 text-amber-700 border border-amber-200/80';
        } else if (statusLabel === 'Deleted') {
          statusEl.textContent = 'Empty';
          statusEl.className = 'px-2 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100 text-zinc-600 border border-zinc-200/80';
        } else {
          statusEl.textContent = 'Synced';
          statusEl.className = 'px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80';
        }
      }

      const badgeEl = document.getElementById('badge-memory-count');
      if (badgeEl) {
        badgeEl.textContent = String(lineCount);
      }
    }

    function handleMemoryEditorInput() {
      const editor = document.getElementById('agent-memory-editor');
      if (!editor) return;
      isMemoryDirty = editor.value !== lastLoadedAgentMemory;
      updateMemoryStatsUi(
        editor.value,
        supabaseContext?.updatedAt,
        isMemoryDirty ? 'Unsaved edits' : editor.value.trim() ? 'Synced' : 'Deleted'
      );
    }

    async function loadMemoryContext(forceSync = false) {
      try {
        const res = await fetch('/api/dashboard/memory' + (forceSync ? '?sync=true' : ''));
        if (!res.ok) return;
        const data = await res.json();
        supabaseContext = data;
        const memText = typeof data.memory === 'string' ? data.memory : '';
        lastLoadedAgentMemory = memText;
        isMemoryDirty = false;

        const editor = document.getElementById('agent-memory-editor');
        if (editor && document.activeElement !== editor) {
          editor.value = memText;
        } else if (editor && forceSync) {
          editor.value = memText;
        }

        updateMemoryStatsUi(memText, data.updatedAt, memText.trim() ? 'Synced' : 'Deleted');
      } catch (err) {
        console.warn('Error loading agent memory:', err);
      }
    }

    async function saveAgentMemoryFromUi() {
      const editor = document.getElementById('agent-memory-editor');
      const saveBtn = document.getElementById('memory-save-btn');
      if (!editor) return;
      const newMemory = editor.value;

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
      }
      try {
        const res = await fetch('/api/dashboard/memory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ memory: newMemory }),
        });
        const data = await res.json();
        if (data.ok) {
          const savedText = typeof data.memory === 'string' ? data.memory : '';
          lastLoadedAgentMemory = savedText;
          isMemoryDirty = false;
          editor.value = savedText;
          updateMemoryStatsUi(savedText, data.updatedAt, savedText.trim() ? 'Synced' : 'Deleted');
          showToast('Agent memory saved.');
        } else {
          showToast('Failed to save agent memory.');
        }
      } catch (err) {
        showToast('Error saving agent memory.');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Memory';
        }
      }
    }

    async function clearAgentMemoryFromUi() {
      const editor = document.getElementById('agent-memory-editor');
      const delBtn = document.getElementById('memory-delete-btn');
      if (delBtn) {
        delBtn.disabled = true;
        delBtn.textContent = 'Deleting...';
      }
      try {
        const res = await fetch('/api/dashboard/memory/clear', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clearChatHistory: false }),
        });
        const data = await res.json();
        if (data.ok) {
          lastLoadedAgentMemory = '';
          isMemoryDirty = false;
          if (editor) editor.value = '';
          updateMemoryStatsUi('', data.updatedAt, 'Deleted');
          showToast('Agent memory completely deleted.');
        } else {
          showToast('Failed to delete agent memory.');
        }
      } catch (err) {
        showToast('Error deleting agent memory.');
      } finally {
        if (delBtn) {
          delBtn.disabled = false;
          delBtn.textContent = 'Delete All Memory';
        }
      }
    }

    // 6. NUDGES (DAILY REPETITIVE TASKS & 3x/DAY PROACTIVE ENGINE)
    agentNudgesList = Array.isArray(agentNudgesList) ? agentNudgesList : [];
    let proactiveEngineConfig = {
      enabled: true,
      dailyCheckCount: 3,
      slots: [
        { id: 'morning', label: 'Morning Briefing & Check-In', time: '09:30', description: 'Scans your Memory, Connected Apps, and Daily Nudges to spot morning priorities or pending tasks.' },
        { id: 'afternoon', label: 'Afternoon Progress & Follow-Up', time: '14:30', description: 'Reviews recent threads, active logins, and mid-day routines when you are idle to suggest helpful actions.' },
        { id: 'evening', label: 'Evening Wrap-Up & Next-Day Prep', time: '20:00', description: 'Checks upcoming travel, reorders, or unfinished tasks and asks if you want Windface to handle anything tonight.' },
      ],
      recentLogs: [],
    };
    let nudgesContextStats = {
      memoryFactsCount: 0,
      connectedAppsCount: 0,
      savedLoginsCount: 0,
      activeNudgesCount: 0,
    };
    let currentNudgesViewMode = 'routines';
    let currentNudgesFilter = 'all';
    let openNudgeActionMenuId = null;

    async function loadNudgesData(syncRemote = false) {
      try {
        const res = await fetch('/api/dashboard/nudges' + (syncRemote ? '?sync=true' : ''));
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
        }
        if (data.proactiveConfig) {
          proactiveEngineConfig = data.proactiveConfig;
        }
        if (data.contextStats) {
          nudgesContextStats = data.contextStats;
        }
        renderNudgesPage();
      } catch (err) {
        console.warn('Error loading nudges:', err);
      }
    }

    function setNudgesViewMode(mode) {
      currentNudgesViewMode = mode || 'routines';
      openNudgeActionMenuId = null;
      const modes = ['routines', 'scheduled', 'completed'];
      for (const m of modes) {
        const tabBtn = document.getElementById('nudges-tab-' + m);
        if (tabBtn) {
          tabBtn.className =
            m === currentNudgesViewMode
              ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap'
              : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap';
        }
      }
      const freqWrap = document.getElementById('nudges-frequency-filters');
      if (freqWrap) {
        freqWrap.classList.toggle('hidden', currentNudgesViewMode !== 'routines');
      }
      renderNudgesPage();
    }

    function setNudgesFilter(filter) {
      currentNudgesFilter = filter || 'all';
      openNudgeActionMenuId = null;
      const filters = ['all', 'daily', 'weekly', 'paused'];
      for (const f of filters) {
        const btn = document.getElementById('nudge-filter-' + f);
        if (btn) {
          btn.className =
            f === currentNudgesFilter
              ? 'px-3 py-1 rounded-full text-xs font-semibold bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs transition-all cursor-pointer'
              : 'px-2.5 py-1 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer';
        }
      }
      renderNudgesPage();
    }

    function toggleNudgeActionMenu(id, ev) {
      if (ev) ev.stopPropagation();
      openNudgeActionMenuId = openNudgeActionMenuId === id ? null : id;
      renderNudgesPage();
    }

    const NUDGE_EXTRA_SITES = [
      { keywords: ['youtube', 'yt'], domain: 'youtube.com', name: 'YouTube' },
      { keywords: ['gmail'], domain: 'mail.google.com', name: 'Gmail' },
      { keywords: ['google calendar', 'gcal'], domain: 'calendar.google.com', name: 'Calendar' },
      { keywords: ['google drive', 'gdrive'], domain: 'drive.google.com', name: 'Drive' },
      { keywords: ['github'], domain: 'github.com', name: 'GitHub' },
      { keywords: ['linkedin'], domain: 'linkedin.com', name: 'LinkedIn' },
      { keywords: ['reddit'], domain: 'reddit.com', name: 'Reddit' },
      { keywords: ['twitter', 'x.com'], domain: 'x.com', name: 'X' },
      { keywords: ['instagram', 'insta'], domain: 'instagram.com', name: 'Instagram' },
      { keywords: ['whatsapp'], domain: 'whatsapp.com', name: 'WhatsApp' },
      { keywords: ['telegram'], domain: 'telegram.org', name: 'Telegram' },
      { keywords: ['slack'], domain: 'slack.com', name: 'Slack' },
      { keywords: ['discord'], domain: 'discord.com', name: 'Discord' },
      { keywords: ['notion'], domain: 'notion.so', name: 'Notion' },
      { keywords: ['spotify'], domain: 'spotify.com', name: 'Spotify' },
      { keywords: ['netflix'], domain: 'netflix.com', name: 'Netflix' },
      { keywords: ['hotstar', 'jiohotstar'], domain: 'hotstar.com', name: 'Hotstar' },
      { keywords: ['jiocinema'], domain: 'jiocinema.com', name: 'JioCinema' },
      { keywords: ['instamart'], domain: 'swiggy.com', name: 'Swiggy Instamart' },
      { keywords: ['moneycontrol'], domain: 'moneycontrol.com', name: 'Moneycontrol' },
      { keywords: ['cricbuzz'], domain: 'cricbuzz.com', name: 'Cricbuzz' },
      { keywords: ['duolingo'], domain: 'duolingo.com', name: 'Duolingo' },
      { keywords: ['strava'], domain: 'strava.com', name: 'Strava' },
      { keywords: ['leetcode'], domain: 'leetcode.com', name: 'LeetCode' },
      { keywords: ['chatgpt', 'openai'], domain: 'chatgpt.com', name: 'ChatGPT' },
      { keywords: ['hacker news', 'hackernews', 'ycombinator'], domain: 'news.ycombinator.com', name: 'Hacker News' },
      { keywords: ['product hunt', 'producthunt'], domain: 'producthunt.com', name: 'Product Hunt' },
      { keywords: ['wikipedia'], domain: 'wikipedia.org', name: 'Wikipedia' },
      { keywords: ['stackoverflow', 'stack overflow'], domain: 'stackoverflow.com', name: 'Stack Overflow' },
      { keywords: ['confirmtkt'], domain: 'confirmtkt.com', name: 'ConfirmTkt' },
      { keywords: ['ixigo'], domain: 'ixigo.com', name: 'Ixigo' },
      { keywords: ['cleartrip'], domain: 'cleartrip.com', name: 'Cleartrip' },
      { keywords: ['jiomart'], domain: 'jiomart.com', name: 'JioMart' },
      { keywords: ['croma'], domain: 'croma.com', name: 'Croma' },
      { keywords: ['ajio'], domain: 'ajio.com', name: 'Ajio' },
      { keywords: ['urban company', 'urbancompany'], domain: 'urbancompany.com', name: 'Urban Company' },
      { keywords: ['lenskart'], domain: 'lenskart.com', name: 'Lenskart' },
      { keywords: ['tata cliq', 'tatacliq'], domain: 'tatacliq.com', name: 'Tata CLiQ' },
      { keywords: ['icici'], domain: 'icicibank.com', name: 'ICICI' },
      { keywords: ['hdfc'], domain: 'hdfcbank.com', name: 'HDFC' },
      { keywords: ['sbi'], domain: 'onlinesbi.sbi', name: 'SBI' },
    ];

    function detectNudgeSiteMatch(titleText, fullText) {
      const checkSources = [String(titleText || '').toLowerCase(), String(fullText || '').toLowerCase()];

      // 1. Explicit URL or domain anywhere in title or instructions
      for (const src of checkSources) {
        const urlMatch = src.match(/\\b(?:https?:\\/\\/)?(?:www\\.)?([a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:com|in|co\\.in|org|net|io|ai|app|gov\\.in|edu|dev|me|tv|co))\\b/i);
        if (urlMatch && urlMatch[1]) {
          const dom = urlMatch[1].toLowerCase().replace(/^www\\./, '');
          return { domain: dom, name: dom.split('.')[0].toUpperCase() };
        }
      }

      function matchesWholeKeyword(text, kw) {
        if (!text || !kw) return false;
        const escaped = kw.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&');
        return new RegExp('(^|[^a-z0-9])' + escaped + '($|[^a-z0-9])', 'i').test(text);
      }

      // 2. Build sorted Integrations catalog (longest name first so e.g. "Google Sheets" beats "Google")
      const integrationsList = Array.isArray(oauthIntegrations)
        ? oauthIntegrations.slice().sort((a, b) => String(b?.name || '').length - String(a?.name || '').length)
        : [];
      const catalog = Array.isArray(CONSUMER_APPS_CATALOG) ? CONSUMER_APPS_CATALOG : [];

      const integrationShortAliasMap = {
        googlesheets: ['sheets', 'gsheets', 'spreadsheet'],
        googledocs: ['gdocs'],
        googleslides: ['gslides'],
        googleforms: ['gforms'],
        googlecalendar: ['gcal'],
        googledrive: ['gdrive'],
        googlemeet: ['gmeet'],
        googletasks: ['gtasks'],
        microsoft_teams: ['ms teams', 'msteams'],
      };

      // Title priority first, then full text across Integrations, Connections catalog, and Extra sites
      for (const src of checkSources) {
        if (!src) continue;

        // 2a. Match against Integrations page (100+ apps with official iconUrl + fallbackIconUrl)
        for (const app of integrationsList) {
          const rawName = String(app?.name || '').trim();
          const rawId = String(app?.id || '').trim();
          if (!rawName && !rawId) continue;
          const cleanName = rawName.toLowerCase();
          const cleanId = rawId.toLowerCase();
          const spacedId = cleanId.replace(/[_-]+/g, ' ').trim();
          const extraAliases = integrationShortAliasMap[cleanId] || [];
          const candidates = [cleanName, cleanId, spacedId, ...extraAliases].filter(
            (c) => c && c.length >= 2 && c !== 'x' && c !== 'vi' && c !== 'ai'
          );
          if (candidates.some((kw) => matchesWholeKeyword(src, kw))) {
            const primaryIcon =
              app.iconUrl ||
              ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(cleanId + '.com') + '&sz=128');
            const fallbackIcon = app.fallbackIconUrl || primaryIcon;
            return {
              iconUrl: primaryIcon,
              fallbackIconUrl: fallbackIcon,
              domain: cleanId + '.com',
              name: rawName || rawId,
              source: 'integration',
            };
          }
        }

        // 2b. Match against Connections Consumer App Catalog
        for (const app of catalog) {
          const cleanName = String(app.name || '').toLowerCase();
          const cleanId = String(app.id || '').toLowerCase().replace(/-/g, ' ');
          const baseDom = String(app.domain || '').toLowerCase().replace(/^www\\./, '').split('.')[0];
          const candidates = [cleanName, cleanId, baseDom].filter((c) => c && c.length >= 2 && c !== 'vi' && c !== 'x');
          if (candidates.some((kw) => matchesWholeKeyword(src, kw))) {
            return {
              iconUrl: app.iconUrl || '',
              fallbackIconUrl: app.fallbackIconUrl || '',
              domain: app.iconDomain || app.domain,
              name: app.name,
              brandBg: app.brandBg || '',
              brandText: app.brandText || '',
            };
          }
        }

        // 2c. Match against popular sites fallback list
        for (const extra of NUDGE_EXTRA_SITES) {
          if (extra.keywords.some((kw) => matchesWholeKeyword(src, kw))) {
            return { domain: extra.domain, name: extra.name };
          }
        }
      }
      return null;
    }

    function getNudgeVisualIcon(item, sizeMode) {
      const isLarge = sizeMode === 'lg';
      const imgSizeClass = isLarge ? 'w-9 h-9' : 'w-7 h-7';
      const svgSizeClass = isLarge ? 'w-7 h-7' : 'w-5 h-5';
      const titleRaw = String(item?.title || '').trim();
      const titleLower = titleRaw.toLowerCase();
      const hay = (titleRaw + ' ' + (item?.category || '') + ' ' + (item?.instruction || '')).toLowerCase();

      // 1. Automatic Integration / Website / App Logo Detection
      const siteMatch = detectNudgeSiteMatch(titleLower, hay);
      if (siteMatch && (siteMatch.iconUrl || siteMatch.domain)) {
        const primaryUrl =
          siteMatch.iconUrl ||
          ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(siteMatch.domain) + '&sz=128');
        const secondaryUrl = siteMatch.fallbackIconUrl || primaryUrl;
        const fallbackLetter = escapeHtml((siteMatch.name || siteMatch.domain || 'W').charAt(0).toUpperCase());
        const onErrorAttr =
          secondaryUrl && secondaryUrl !== primaryUrl
            ? 'if(this.dataset.fb!==\\x271\\x27){this.dataset.fb=\\x271\\x27;this.src=\\x27' +
              escapeHtml(secondaryUrl) +
              '\\x27;}else{this.style.display=\\x27none\\x27;this.nextElementSibling.style.display=\\x27flex\\x27;}'
            : 'this.style.display=\\x27none\\x27;this.nextElementSibling.style.display=\\x27flex\\x27;';
        return {
          bgClass: 'bg-white border border-zinc-200/80 shadow-2xs overflow-hidden',
          svgHtml:
            '<img src="' +
            escapeHtml(primaryUrl) +
            '" alt="' +
            escapeHtml(siteMatch.name || siteMatch.domain || 'App') +
            '" class="' +
            imgSizeClass +
            ' object-contain rounded-md" onerror="' +
            onErrorAttr +
            '" />' +
            '<span style="display:none" class="w-full h-full items-center justify-center ' +
            (isLarge ? 'text-base' : 'text-xs') +
            ' font-bold text-zinc-700 bg-zinc-50">' +
            fallbackLetter +
            '</span>',
        };
      }

      const activityIcon = getNudgeActivityIcon(titleRaw, hay);
      return {
        bgClass: activityIcon.bgClass,
        svgHtml: String(activityIcon.svgHtml || '').replace('class="w-4 h-4"', 'class="' + svgSizeClass + '"'),
      };
    }

    function getNudgeActivityIcon(titleRaw, hay) {
      // 2. Smart Activity, Habit & Daily Routine SVG Library (30+ categories)
      // Jogging / Running / Walking / Cardio
      if (/\\b(jog|jogging|run|running|sprint|marathon|treadmill|cardio|walk|walking|steps|brisk|stroll)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#ECFDF5] text-[#059669]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4" r="2"/><path d="M10.5 8.5 13 7l3 2.5 2.5-.5"/><path d="M13 7l-2.5 5.5L15 15l-1 6"/><path d="M10.5 12.5 7 15.5l-2 3.5"/></svg>',
        };
      }
      // Gym / Workout / Exercise / Fitness
      if (/\\b(gym|workout|work out|exercise|fitness|weights|dumbbell|lift|pushup|push-up|squat|abs|crossfit|strength)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#EEF2FF] text-[#4F46E5]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>',
        };
      }
      // Yoga / Meditation / Mindfulness / Prayer
      if (/\\b(yoga|meditat|mindful|breath|stretch|pray|prayer|puja|pooja|mantra|gratitude|pranayama)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F5F3FF] text-[#7C3AED]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4"/><path d="M21 5h-4"/></svg>',
        };
      }
      // Cycling / Bicycle
      if (/\\b(cycl|bicycle|biking|bike ride)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#ECFEFF] text-[#0891B2]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>',
        };
      }
      // Swimming / Water Hydration
      if (/\\b(swim|swimming|pool)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F0F9FF] text-[#0284C7]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>',
        };
      }
      if (/\\b(water|hydrat|drink|paani|glasses)\\b/.test(hay) && !/plant|garden|bill/.test(hay)) {
        return {
          bgClass: 'bg-[#F0F9FF] text-[#0284C7]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
        };
      }
      // Milk / Dairy (strictly dairy only — no longer catches generic apps/orders!)
      if (/\\b(milk|dairy|doodh|curd|paneer|amul|mother dairy)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#EFF6FF] text-[#2563EB]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8"/><path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2"/></svg>',
        };
      }
      // Vegetables / Fruits / Groceries
      if (/\\b(vegetable|vegetables|veggie|sabzi|fruit|fruits|grocer|grocery|groceries|ration|supermarket|produce)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F0FDF4] text-[#16A34A]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/></svg>',
        };
      }
      // Medicine / Vitamins / Health / Doctor
      if (/\\b(medicine|meds|pill|pills|tablet|vitamin|supplement|dose|doctor|clinic|health|checkup|insulin|bp|pharmacy)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFF1F2] text-[#E11D48]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>',
        };
      }
      // Coffee / Tea / Chai
      if (/\\b(coffee|chai|tea|espresso|latte|cappuccino)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FEF3C7] text-[#B45309]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>',
        };
      }
      // Food / Meal / Cooking / Lunch / Dinner / Breakfast
      if (/\\b(food|meal|lunch|dinner|breakfast|cook|cooking|recipe|kitchen|restaurant|tiffin|snack|biryani|pizza)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFF7ED] text-[#EA580C]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
        };
      }
      // Air Quality / AQI / Weather / Wind / Rain
      if (/air quality|\\b(aqi|weather|wind|rain|pollut|forecast|temperature|umbrella|humidity|monsoon)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#ECFDF5] text-[#0D9488]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>',
        };
      }
      // Train / Railway / Tatkal / PNR
      if (/\\b(train|railway|tatkal|pnr|metro|rail)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFFBEB] text-[#D97706]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>',
        };
      }
      // Flight / Airport / Travel / Hotel
      if (/\\b(flight|airport|plane|fly|trip|travel|hotel|vacation|boarding|passport|cab|taxi|bus)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F0F9FF] text-[#0284C7]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
        };
      }
      // Stocks / Market / Crypto / Portfolio / SIP / Gold
      if (/\\b(stock|stocks|share|nifty|sensex|crypto|bitcoin|portfolio|mutual fund|sip|gold|market|nasdaq|trading|invest)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#ECFDF5] text-[#059669]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
        };
      }
      // Bills / Electricity / Rent / EMI / Recharge / Finance
      if (/\\b(bill|bills|electricity|rent|emi|finance|invoice|pay|payment|bank|credit|recharge|broadband|wifi|gas|tax|salary|expense|budget|upi)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F5F3FF] text-[#7C3AED]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h4"/></svg>',
        };
      }
      // Shopping / Order / Package / Price / Deals
      if (/\\b(shop|shopping|package|parcel|delivery|order|price|deal|discount|cart|buy|wishlist)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFF7ED] text-[#EA580C]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
        };
      }
      // Email / Inbox / Newsletter
      if (/\\b(email|mail|inbox|newsletter|unread)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#EFF6FF] text-[#2563EB]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
        };
      }
      // Calendar / Meeting / Standup / Appointment
      if (/\\b(calendar|meeting|standup|sync|zoom|meet|appointment|event|deadline|interview|schedule)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#EEF2FF] text-[#4F46E5]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>',
        };
      }
      // Study / Book / Reading / Exam / Course
      if (/\\b(read|reading|book|books|study|studying|exam|learn|homework|revis|course|lecture|class|flashcard|upsc|jee|neet|practice)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFFBEB] text-[#D97706]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
        };
      }
      // Coding / Programming / Dev / Deploy / Server
      if (/\\b(code|coding|program|deploy|server|backup|repo|commit|pr|bug|dsa|api|script|build)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F4F4F5] text-[#27272A]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>',
        };
      }
      // Music / Video / Podcast / Movie / Cricket / Sports
      if (/\\b(music|song|podcast|video|movie|watch|stream|cricket|match|score|ipl|football|game|play)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFF1F2] text-[#E11D48]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
        };
      }
      // Plants / Garden
      if (/\\b(plant|plants|garden|flower|succulent|balcony)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F0FDF4] text-[#15803D]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>',
        };
      }
      // Pet / Dog / Cat
      if (/\\b(pet|dog|cat|puppy|kitten|vet)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFF7ED] text-[#C2410C]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>',
        };
      }
      // Cleaning / Laundry / Chores
      if (/\\b(clean|cleaning|laundry|wash|trash|garbage|chore|chores|room|desk|tidy|iron)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F0FDFA] text-[#0D9488]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
        };
      }
      // Call / Family / Birthday / Gift
      if (/\\b(call|mom|dad|parent|family|friend|birthday|anniversary|gift|wish)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FDF2F8] text-[#DB2777]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
        };
      }
      // Car / Fuel / Petrol / Vehicle
      if (/\\b(car|petrol|diesel|fuel|servicing|tyre|puc|vehicle|parking|bike)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F4F4F5] text-[#3F3F46]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
        };
      }
      // News / Headlines / Briefing / Summary
      if (/\\b(news|headline|headlines|brief|briefing|digest|summary|recap|pulse|current affairs|update)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#F1F5F9] text-[#334155]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>',
        };
      }
      // Sleep / Bedtime / Night / Skincare
      if (/\\b(sleep|bedtime|night|wind down|nap|rest|skincare|brush)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#EEF2FF] text-[#4338CA]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
        };
      }
      // Wake / Morning / Alarm / Sunrise
      if (/\\b(wake|alarm|sunrise|morning)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFFBEB] text-[#D97706]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
        };
      }
      // Journal / Notes / Diary / Write / Goal
      if (/\\b(journal|diary|note|notes|write|reflect|goal|todo|review|log)\\b/.test(hay)) {
        return {
          bgClass: 'bg-[#FFFBEB] text-[#B45309]',
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
        };
      }

      // 3. Deterministic clean fallback: distinct tinted badge + crisp bell/clock icon or monogram
      if (titleRaw) {
        const palettes = [
          'bg-[#FDF2F8] text-[#DB2777]',
          'bg-[#EEF2FF] text-[#4F46E5]',
          'bg-[#ECFDF5] text-[#059669]',
          'bg-[#FFF7ED] text-[#EA580C]',
          'bg-[#F5F3FF] text-[#7C3AED]',
          'bg-[#F0F9FF] text-[#0284C7]',
        ];
        let hash = 0;
        for (let i = 0; i < titleRaw.length; i++) hash = (hash * 31 + titleRaw.charCodeAt(i)) >>> 0;
        return {
          bgClass: palettes[hash % palettes.length],
          svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
        };
      }
      return {
        bgClass: 'bg-[#FDF2F8] text-[#E60076]',
        svgHtml: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
      };
    }

    function updateNudgeModalIconPreview() {
      const previewEl = document.getElementById('nudge-form-icon-preview');
      if (!previewEl) return;
      const title = document.getElementById('nudge-form-title')?.value || '';
      const instruction = document.getElementById('nudge-form-instruction')?.value || '';
      const category = document.getElementById('nudge-form-category')?.value || '';
      const icon = getNudgeVisualIcon({ title, instruction, category }, 'lg');
      previewEl.className = 'w-14 h-14 rounded-2xl ' + icon.bgClass + ' flex items-center justify-center shrink-0 transition-all';
      previewEl.innerHTML = icon.svgHtml;
    }

    async function handleQuickRoutineInputSubmit(event) {
      event.preventDefault();
      const inputEl = document.getElementById('nudges-quick-routine-input');
      const submitBtn = document.getElementById('nudges-quick-routine-submit');
      const rawText = (inputEl && inputEl.value ? inputEl.value : '').trim();
      if (!rawText) return;

      const lower = rawText.toLowerCase();
      let time24 = '09:00';
      const ampmMatch = lower.match(/\\b(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)\\b/i);
      if (ampmMatch) {
        let hr = parseInt(ampmMatch[1], 10);
        const mn = parseInt(ampmMatch[2] || '0', 10);
        const mer = ampmMatch[3].toLowerCase();
        if (mer === 'pm' && hr < 12) hr += 12;
        if (mer === 'am' && hr === 12) hr = 0;
        time24 = String(Math.min(23, Math.max(0, hr))).padStart(2, '0') + ':' + String(Math.min(59, Math.max(0, mn))).padStart(2, '0');
      } else {
        const hhmmMatch = lower.match(/\\b([01]?\\d|2[0-3]):([0-5]\\d)\\b/);
        if (hhmmMatch) {
          time24 = String(hhmmMatch[1]).padStart(2, '0') + ':' + hhmmMatch[2];
        } else if (/evening|tonight/.test(lower)) {
          time24 = '20:00';
        } else if (/afternoon/.test(lower)) {
          time24 = '14:30';
        } else if (/morning/.test(lower)) {
          time24 = '08:30';
        }
      }

      const dayTokens = [
        { idx: 0, rx: /\\b(sun|sunday)\\b/ },
        { idx: 1, rx: /\\b(mon|monday)\\b/ },
        { idx: 2, rx: /\\b(tue|tues|tuesday)\\b/ },
        { idx: 3, rx: /\\b(wed|wednesday)\\b/ },
        { idx: 4, rx: /\\b(thu|thur|thurs|thursday)\\b/ },
        { idx: 5, rx: /\\b(fri|friday)\\b/ },
        { idx: 6, rx: /\\b(sat|saturday)\\b/ },
      ];
      const matchedDays = dayTokens.filter((d) => d.rx.test(lower)).map((d) => d.idx);

      const isExplicitOneTime =
        /\\b(once|one-time|tomorrow|tonight|today)\\b/.test(lower) ||
        /\\b\\d{1,2}\\s+(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|nov|november|dec|december)\\b/.test(lower);
      const isWeekly = !isExplicitOneTime && (/\\bweekly\\b/.test(lower) || matchedDays.length > 0);
      const isWeekdays = !isExplicitOneTime && !isWeekly && /\\bweekdays\\b/.test(lower);

      let cleanedTitle = rawText
        .replace(/^(every\\s+(day|morning|evening|afternoon|weekday|weekdays|week|sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|wed|thu|fri|sat)[,\\s]*)/i, '')
        .replace(/^(daily|weekly)[,\\s]*/i, '')
        .replace(/\\b(at\\s+)?\\d{1,2}(:\\d{2})?\\s*(am|pm)\\b[,\\s]*/gi, '')
        .replace(/^[,\\-:\\s]+/, '')
        .trim();
      if (!cleanedTitle) cleanedTitle = rawText;
      const finalTitle = cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1, 56);

      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch('/api/dashboard/nudges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: finalTitle,
            instruction: rawText,
            nudgeType: isExplicitOneTime ? 'one_time' : 'recurring',
            frequency: isExplicitOneTime ? 'once' : isWeekly ? 'weekly' : isWeekdays ? 'weekdays' : 'daily',
            daysOfWeek: isWeekly ? (matchedDays.length ? matchedDays : [5]) : undefined,
            scheduledAt: isExplicitOneTime ? rawText : undefined,
            naturalScheduleText: isExplicitOneTime ? rawText : undefined,
            timesOfDay: [time24],
            category: isExplicitOneTime ? 'Nudge Schedule' : isWeekly ? 'Weekly Routine' : 'Daily Routine',
          }),
        });
        const data = await res.json();
        if (data.ok) {
          if (inputEl) inputEl.value = '';
          agentNudgesList = Array.isArray(data.nudges) ? data.nudges : agentNudgesList;
          if (isExplicitOneTime) {
            setNudgesViewMode('scheduled');
          } else {
            setNudgesViewMode('routines');
          }
          showToast('Created "' + finalTitle + '"');
        } else {
          showToast('Could not create nudge.');
        }
      } catch (err) {
        showToast('Failed to create nudge.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }

    function formatClientWeeklyDays(days) {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      if (!Array.isArray(days) || days.length === 0) return 'Mon';
      return days
        .map((d) => Number(d))
        .filter((d) => d >= 0 && d <= 6)
        .map((d) => names[d])
        .join(', ');
    }

    function openNativePickerById(inputId) {
      const el = document.getElementById(inputId);
      if (!el) return;
      try {
        if (typeof el.showPicker === 'function') {
          el.showPicker();
          return;
        }
      } catch {}
      el.focus();
      el.click();
    }

    function parse24HourTo12Parts(time24) {
      const raw = String(time24 || '09:00').trim();
      const match = raw.match(/^(\\d{1,2}):(\\d{2})/);
      let h24 = match ? Number(match[1]) : 9;
      let m = match ? Number(match[2]) : 0;
      if (isNaN(h24) || h24 < 0 || h24 > 23) h24 = 9;
      if (isNaN(m) || m < 0 || m > 59) m = 0;
      const period = h24 >= 12 ? 'PM' : 'AM';
      let h12 = h24 % 12;
      if (h12 === 0) h12 = 12;
      const h24Str = String(h24).padStart(2, '0');
      const mStr = String(m).padStart(2, '0');
      const h12Str = String(h12).padStart(2, '0');
      return {
        h24,
        m,
        h12,
        period,
        time24: h24Str + ':' + mStr,
        label12: h12Str + ':' + mStr + ' ' + period,
      };
    }

    function to24HourFrom12Parts(h12, m, period) {
      let hr = Number(h12) || 12;
      if (hr < 1) hr = 1;
      if (hr > 12) hr = 12;
      let min = Number(m);
      if (isNaN(min) || min < 0 || min > 59) min = 0;
      const isPm = String(period || 'AM').toUpperCase() === 'PM';
      let h24 = hr % 12;
      if (isPm) h24 += 12;
      return String(h24).padStart(2, '0') + ':' + String(min).padStart(2, '0');
    }

    let nudgeRecClockState = { h12: 9, m: 0, period: 'AM', dialMode: 'hour' };
    let nudgeOneClockState = { h12: 9, m: 0, period: 'PM', dialMode: 'hour' };
    let nudgeCalendarViewYear = 2026;
    let nudgeCalendarViewMonth = 10; // 0-indexed (10 = November)
    let activeAnalogClockDragPrefix = null;

    function getClockStateByPrefix(prefix) {
      return prefix === 'nudge-rec' ? nudgeRecClockState : nudgeOneClockState;
    }

    function commitClockStateByPrefix(prefix) {
      const st = getClockStateByPrefix(prefix);
      const t24 = to24HourFrom12Parts(st.h12, st.m, st.period);
      if (prefix === 'nudge-rec') {
        applyModalRecurringClockTime(t24);
      } else {
        const timeEl = document.getElementById('nudge-form-time-picker');
        if (timeEl) timeEl.value = t24;
        syncNudgeScheduleFromDateAndTimePickers();
      }
    }

    function setAnalogClockDialMode(prefix, mode) {
      const st = getClockStateByPrefix(prefix);
      st.dialMode = mode === 'minute' ? 'minute' : 'hour';
      renderNudgeClockPanelGrids(prefix);
    }

    function stepAnalogClockMinute(prefix, delta) {
      const st = getClockStateByPrefix(prefix);
      let nextM = (Number(st.m) || 0) + Number(delta || 0);
      if (nextM >= 60) {
        nextM = nextM % 60;
        st.h12 = (Number(st.h12) % 12) + 1;
      } else if (nextM < 0) {
        nextM = (nextM + 60) % 60;
        st.h12 = Number(st.h12) - 1;
        if (st.h12 < 1) st.h12 = 12;
      }
      st.m = nextM;
      st.dialMode = 'minute';
      commitClockStateByPrefix(prefix);
    }

    function setAnalogClockDirectValue(prefix, part, val) {
      const st = getClockStateByPrefix(prefix);
      if (part === 'hour') {
        let h = parseInt(val, 10);
        if (!isNaN(h) && h >= 1 && h <= 12) {
          st.h12 = h;
          commitClockStateByPrefix(prefix);
        }
      } else if (part === 'minute') {
        let m = parseInt(val, 10);
        if (!isNaN(m) && m >= 0 && m <= 59) {
          st.m = m;
          commitClockStateByPrefix(prefix);
        }
      } else if (part === 'period') {
        st.period = val === 'PM' ? 'PM' : 'AM';
        commitClockStateByPrefix(prefix);
      }
    }

    function updateAnalogClockFromPointerEvent(prefix, ev, isPointerUp) {
      const svgEl = document.getElementById(prefix + '-dial-svg');
      if (!svgEl) return;
      const rect = svgEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = ev.clientX - cx;
      const dy = ev.clientY - cy;
      if (Math.hypot(dx, dy) < 12) return;

      // Angle in degrees where 0 deg is 12 o'clock, increasing clockwise (0..360)
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (deg < 0) deg += 360;

      const st = getClockStateByPrefix(prefix);
      if (st.dialMode === 'hour') {
        let hr = Math.round(deg / 30) % 12;
        if (hr === 0) hr = 12;
        st.h12 = hr;
        if (isPointerUp) {
          st.dialMode = 'minute';
        }
      } else {
        let mn = Math.round(deg / 6) % 60;
        if (mn < 0) mn += 60;
        st.m = mn;
      }
      commitClockStateByPrefix(prefix);
    }

    function handleAnalogDialPointerDown(prefix, ev) {
      activeAnalogClockDragPrefix = prefix;
      if (ev.currentTarget && ev.currentTarget.setPointerCapture && ev.pointerId !== undefined) {
        try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch {}
      }
      updateAnalogClockFromPointerEvent(prefix, ev, false);
    }

    function handleAnalogDialPointerMove(prefix, ev) {
      if (activeAnalogClockDragPrefix !== prefix) return;
      updateAnalogClockFromPointerEvent(prefix, ev, false);
    }

    function handleAnalogDialPointerUp(prefix, ev) {
      if (activeAnalogClockDragPrefix !== prefix) return;
      activeAnalogClockDragPrefix = null;
      updateAnalogClockFromPointerEvent(prefix, ev, true);
    }

    function renderNudgeClockPanelGrids(prefix) {
      const mount = document.getElementById(prefix === 'nudge-rec' ? 'nudge-rec-analog-clock-mount' : 'nudge-one-analog-clock-mount');
      if (!mount) return;
      const st = getClockStateByPrefix(prefix);
      const isHourMode = st.dialMode !== 'minute';
      const hStr = String(st.h12).padStart(2, '0');
      const mStr = String(st.m).padStart(2, '0');

      // Calculate clock hand angle & tip coordinates on a 220x220 dial (center 110, 110)
      const cx = 110;
      const cy = 110;
      const handRadius = 76;
      const angleDeg = isHourMode ? ((st.h12 % 12) * 30) : (st.m * 6);
      const angleRad = ((angleDeg - 90) * Math.PI) / 180;
      const tipX = (cx + handRadius * Math.cos(angleRad)).toFixed(1);
      const tipY = (cy + handRadius * Math.sin(angleRad)).toFixed(1);

      // Build 60 subtle minute ticks around outer rim
      let ticksSvg = '';
      for (let i = 0; i < 60; i++) {
        const a = ((i * 6 - 90) * Math.PI) / 180;
        const isMajor = i % 5 === 0;
        const r1 = isMajor ? 94 : 97;
        const r2 = 101;
        const x1 = (cx + r1 * Math.cos(a)).toFixed(1);
        const y1 = (cy + r1 * Math.sin(a)).toFixed(1);
        const x2 = (cx + r2 * Math.cos(a)).toFixed(1);
        const y2 = (cy + r2 * Math.sin(a)).toFixed(1);
        ticksSvg += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (isMajor ? '#d4d4d8' : '#e4e4e7') + '" stroke-width="' + (isMajor ? '1.6' : '1') + '" stroke-linecap="round" />';
      }

      // Build 12 dial numbers around circle
      let numbersSvg = '';
      for (let i = 0; i < 12; i++) {
        const val = isHourMode ? (i === 0 ? 12 : i) : (i * 5);
        const label = isHourMode ? String(val) : String(val).padStart(2, '0');
        const deg = i * 30;
        const rad = ((deg - 90) * Math.PI) / 180;
        const nx = (cx + 76 * Math.cos(rad)).toFixed(1);
        const ny = (cy + 76 * Math.sin(rad)).toFixed(1);
        const isSelected = isHourMode ? (st.h12 === val) : (st.m === val);
        const textFill = isSelected ? '#ffffff' : '#27272a';
        const fontWeight = isSelected ? '700' : '600';
        numbersSvg +=
          '<g class="cursor-pointer">' +
          '<text x="' + nx + '" y="' + ny + '" fill="' + textFill + '" font-size="13" font-weight="' + fontWeight + '" font-family="JetBrains Mono, monospace" text-anchor="middle" dominant-baseline="central">' + label + '</text>' +
          '</g>';
      }

      const closeFn = prefix === 'nudge-rec' ? 'toggleNudgeRecurringClockPanel(false)' : 'toggleNudgeOneTimeTimePanel(false)';

      mount.innerHTML =
        '<div class="flex flex-col items-center space-y-3">' +
          '<!-- Top Digital Display + AM/PM Switcher -->' +
          '<div class="w-full flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-100">' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;hour&apos;)" class="px-3 py-1.5 rounded-xl font-mono text-xl font-bold transition-all cursor-pointer ' + (isHourMode ? 'bg-[#E60076] text-white shadow-xs' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200') + '" title="Click to set Hour on clock dial">' + hStr + '</button>' +
              '<span class="font-mono text-xl font-bold text-zinc-400">:</span>' +
              '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;minute&apos;)" class="px-3 py-1.5 rounded-xl font-mono text-xl font-bold transition-all cursor-pointer ' + (!isHourMode ? 'bg-[#E60076] text-white shadow-xs' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200') + '" title="Click to set Minute on clock dial">' + mStr + '</button>' +
              '<div class="flex flex-col gap-0.5 ml-1">' +
                '<button type="button" onclick="stepAnalogClockMinute(&apos;' + prefix + '&apos;, 1)" class="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-[10px] font-mono font-bold text-zinc-700 leading-none cursor-pointer" title="+1 Minute">+1m</button>' +
                '<button type="button" onclick="stepAnalogClockMinute(&apos;' + prefix + '&apos;, -1)" class="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-[10px] font-mono font-bold text-zinc-700 leading-none cursor-pointer" title="-1 Minute">-1m</button>' +
              '</div>' +
            '</div>' +
            '<div class="inline-flex rounded-xl p-1 bg-zinc-100 border border-zinc-200/80">' +
              '<button type="button" onclick="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;period&apos;, &apos;AM&apos;)" class="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ' + (st.period === 'AM' ? 'bg-[#E60076] text-white shadow-2xs' : 'text-zinc-600 hover:text-zinc-900') + '">AM</button>' +
              '<button type="button" onclick="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;period&apos;, &apos;PM&apos;)" class="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ' + (st.period === 'PM' ? 'bg-[#E60076] text-white shadow-2xs' : 'text-zinc-600 hover:text-zinc-900') + '">PM</button>' +
            '</div>' +
          '</div>' +

          '<!-- Mode Hint Pill -->' +
          '<div class="flex items-center justify-between w-full text-[11px] text-zinc-500 px-1">' +
            '<span>' + (isHourMode ? '1. Drag or tap clock hand to pick <strong>Hour (1–12)</strong>' : '2. Drag or tap clock hand to pick <strong>any Minute (00–59)</strong>') + '</span>' +
            '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;' + (isHourMode ? 'minute' : 'hour') + '&apos;)" class="text-[#E60076] font-semibold hover:underline cursor-pointer">' + (isHourMode ? 'Switch to Minutes →' : '← Switch to Hours') + '</button>' +
          '</div>' +

          '<!-- Interactive Circular Analog Clock Face -->' +
          '<div class="relative flex items-center justify-center py-1">' +
            '<svg id="' + prefix + '-dial-svg" viewBox="0 0 220 220" class="w-[210px] h-[210px] touch-none cursor-pointer select-none" ' +
              'onpointerdown="handleAnalogDialPointerDown(&apos;' + prefix + '&apos;, event)" ' +
              'onpointermove="handleAnalogDialPointerMove(&apos;' + prefix + '&apos;, event)" ' +
              'onpointerup="handleAnalogDialPointerUp(&apos;' + prefix + '&apos;, event)">' +
              '<circle cx="110" cy="110" r="104" fill="#fafafa" stroke="#e4e4e7" stroke-width="1.5" />' +
              ticksSvg +
              '<!-- Clock Hand Line -->' +
              '<line x1="110" y1="110" x2="' + tipX + '" y2="' + tipY + '" stroke="#E60076" stroke-width="2.5" stroke-linecap="round" />' +
              '<!-- Clock Hand Selector Knob -->' +
              '<circle cx="' + tipX + '" cy="' + tipY + '" r="16" fill="#E60076" />' +
              '<!-- Center Pin -->' +
              '<circle cx="110" cy="110" r="4.5" fill="#E60076" />' +
              numbersSvg +
            '</svg>' +
          '</div>' +

          '<!-- Exact Minute / Hour Direct Input Footer -->' +
          '<div class="w-full flex items-center justify-between gap-2 pt-2 border-t border-zinc-100">' +
            '<div class="flex items-center gap-1.5 text-xs text-zinc-600">' +
              '<span>Exact time:</span>' +
              '<input type="number" min="1" max="12" value="' + st.h12 + '" onchange="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;hour&apos;, this.value)" class="w-12 px-1.5 py-1 text-center font-mono text-xs font-bold bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#E60076]" />' +
              '<span class="font-bold">:</span>' +
              '<input type="number" min="0" max="59" value="' + mStr + '" onchange="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;minute&apos;, this.value)" class="w-12 px-1.5 py-1 text-center font-mono text-xs font-bold bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#E60076]" />' +
              '<span class="font-mono font-semibold text-zinc-800">' + st.period + '</span>' +
            '</div>' +
            '<button type="button" onclick="' + closeFn + '" class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#E60076] text-white hover:bg-[#CC0069] shadow-2xs cursor-pointer">Done</button>' +
          '</div>' +
        '</div>';
    }

    function toggleNudgeRecurringClockPanel(forceOpen) {
      const panel = document.getElementById('nudge-recurring-clock-panel');
      if (!panel) return;
      const shouldShow = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !shouldShow);
      if (shouldShow) {
        const clockInput = document.getElementById('nudge-form-recurring-clock');
        const p = parse24HourTo12Parts(clockInput ? clockInput.value : '09:00');
        nudgeRecClockState = { h12: p.h12, m: p.m, period: p.period, dialMode: 'hour' };
        renderNudgeClockPanelGrids('nudge-rec');
      }
    }

    function setNudgeRecurringClockParts(hr, mn, per) {
      if (hr !== null && hr !== undefined) nudgeRecClockState.h12 = Number(hr);
      if (mn !== null && mn !== undefined) nudgeRecClockState.m = Number(mn);
      if (per) nudgeRecClockState.period = String(per);
      const t24 = to24HourFrom12Parts(nudgeRecClockState.h12, nudgeRecClockState.m, nudgeRecClockState.period);
      applyModalRecurringClockTime(t24);
    }

    function applyModalRecurringClockTime(timeVal) {
      const parsed = parse24HourTo12Parts(timeVal || '09:00');
      const clean = parsed.time24;
      nudgeRecClockState.h12 = parsed.h12;
      nudgeRecClockState.m = parsed.m;
      nudgeRecClockState.period = parsed.period;
      const clockInput = document.getElementById('nudge-form-recurring-clock');
      const clockLabel = document.getElementById('nudge-form-recurring-clock-label');
      const timesInput = document.getElementById('nudge-form-times');
      const freqEl = document.getElementById('nudge-form-frequency');
      if (clockInput) clockInput.value = clean;
      if (clockLabel) clockLabel.textContent = parsed.label12;
      renderNudgeClockPanelGrids('nudge-rec');
      if (timesInput) {
        if (freqEl && freqEl.value === '3x_daily' && timesInput.value.includes(',')) {
          const parts = timesInput.value.split(',').map((s) => s.trim()).filter(Boolean);
          if (!parts.includes(clean)) {
            if (parts.length >= 3) parts[parts.length - 1] = clean;
            else parts.push(clean);
          }
          timesInput.value = parts.join(', ');
        } else {
          timesInput.value = clean;
        }
      }
    }

    function handleRecurringTimesManualInput(rawVal) {
      const firstToken = String(rawVal || '').split(',')[0].trim();
      if (/^\\d{1,2}:\\d{2}$/.test(firstToken)) {
        const parsed = parse24HourTo12Parts(firstToken);
        const clockInput = document.getElementById('nudge-form-recurring-clock');
        const clockLabel = document.getElementById('nudge-form-recurring-clock-label');
        if (clockInput) clockInput.value = parsed.time24;
        if (clockLabel) clockLabel.textContent = parsed.label12;
        nudgeRecClockState.h12 = parsed.h12;
        nudgeRecClockState.m = parsed.m;
        nudgeRecClockState.period = parsed.period;
        renderNudgeClockPanelGrids('nudge-rec');
      }
    }

    function getDefaultTomorrowIso() {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return yyyy + '-' + mm + '-' + dd;
    }

    function toggleNudgeOneTimeDatePanel(forceOpen) {
      const panel = document.getElementById('nudge-onetime-date-panel');
      const timePanel = document.getElementById('nudge-onetime-time-panel');
      if (!panel) return;
      const shouldShow = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !shouldShow);
      if (shouldShow && timePanel) timePanel.classList.add('hidden');
      if (shouldShow) {
        const dateEl = document.getElementById('nudge-form-date-picker');
        const curVal = (dateEl && dateEl.value) ? dateEl.value : getDefaultTomorrowIso();
        const parts = curVal.split('-').map(Number);
        if (parts.length === 3 && parts[0] && parts[1]) {
          nudgeCalendarViewYear = parts[0];
          nudgeCalendarViewMonth = parts[1] - 1;
        }
        renderNudgeCalendarGrid();
      }
    }

    function shiftNudgeCalendarMonth(delta) {
      nudgeCalendarViewMonth += Number(delta || 0);
      if (nudgeCalendarViewMonth < 0) {
        nudgeCalendarViewMonth = 11;
        nudgeCalendarViewYear -= 1;
      } else if (nudgeCalendarViewMonth > 11) {
        nudgeCalendarViewMonth = 0;
        nudgeCalendarViewYear += 1;
      }
      renderNudgeCalendarGrid();
    }

    function renderNudgeCalendarGrid() {
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const labelEl = document.getElementById('nudge-calendar-month-label');
      const gridEl = document.getElementById('nudge-calendar-days-grid');
      const dateEl = document.getElementById('nudge-form-date-picker');
      const selectedIso = (dateEl && dateEl.value) ? dateEl.value : '';

      if (labelEl) {
        labelEl.textContent = (monthNames[nudgeCalendarViewMonth] || 'November') + ' ' + nudgeCalendarViewYear;
      }
      if (!gridEl) return;

      const firstDayWeek = new Date(nudgeCalendarViewYear, nudgeCalendarViewMonth, 1).getDay();
      const daysInMonth = new Date(nudgeCalendarViewYear, nudgeCalendarViewMonth + 1, 0).getDate();
      let html = '';

      for (let i = 0; i < firstDayWeek; i++) {
        html += '<span></span>';
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = nudgeCalendarViewYear + '-' + String(nudgeCalendarViewMonth + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
        const isSel = iso === selectedIso;
        const cls = isSel
          ? 'py-1.5 rounded-lg text-xs font-mono font-bold bg-[#E60076] text-white shadow-2xs cursor-pointer'
          : 'py-1.5 rounded-lg text-xs font-mono font-medium bg-zinc-50 hover:bg-zinc-100 text-zinc-800 cursor-pointer';
        html += '<button type="button" data-iso="' + iso + '" onclick="selectNudgeCalendarIso(this.getAttribute(&quot;data-iso&quot;))" class="' + cls + '">' + day + '</button>';
      }
      gridEl.innerHTML = html;
    }

    function selectNudgeCalendarIso(isoStr) {
      const dateEl = document.getElementById('nudge-form-date-picker');
      if (dateEl && isoStr) {
        dateEl.value = isoStr;
      }
      syncNudgeScheduleFromDateAndTimePickers();
      renderNudgeCalendarGrid();
    }

    function selectRelativeNudgeDate(offsetDays) {
      const d = new Date();
      d.setDate(d.getDate() + Number(offsetDays || 0));
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const iso = yyyy + '-' + mm + '-' + dd;
      nudgeCalendarViewYear = yyyy;
      nudgeCalendarViewMonth = d.getMonth();
      selectNudgeCalendarIso(iso);
    }

    function toggleNudgeOneTimeTimePanel(forceOpen) {
      const panel = document.getElementById('nudge-onetime-time-panel');
      const datePanel = document.getElementById('nudge-onetime-date-panel');
      if (!panel) return;
      const shouldShow = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !shouldShow);
      if (shouldShow && datePanel) datePanel.classList.add('hidden');
      if (shouldShow) {
        const timeEl = document.getElementById('nudge-form-time-picker');
        const p = parse24HourTo12Parts(timeEl ? timeEl.value : '21:00');
        nudgeOneClockState = { h12: p.h12, m: p.m, period: p.period, dialMode: 'hour' };
        renderNudgeClockPanelGrids('nudge-one');
      }
    }

    function setNudgeOneTimeClockParts(hr, mn, per) {
      if (hr !== null && hr !== undefined) nudgeOneClockState.h12 = Number(hr);
      if (mn !== null && mn !== undefined) nudgeOneClockState.m = Number(mn);
      if (per) nudgeOneClockState.period = String(per);
      const t24 = to24HourFrom12Parts(nudgeOneClockState.h12, nudgeOneClockState.m, nudgeOneClockState.period);
      const timeEl = document.getElementById('nudge-form-time-picker');
      if (timeEl) timeEl.value = t24;
      syncNudgeScheduleFromDateAndTimePickers();
    }

    function formatFriendlyDateLabelFromIso(dateIso, timeStr) {
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const parts = String(dateIso || '').split('-').map((n) => Number(n));
      if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
        return { shortDate: 'Choose Date', naturalText: '' };
      }
      const [year, monthIdx, day] = [parts[0], parts[1] - 1, parts[2]];
      const monthName = months[monthIdx] || 'November';
      const shortMonth = shortMonths[monthIdx] || 'Nov';
      const parsedTime = parse24HourTo12Parts(timeStr || '21:00');
      return {
        shortDate: day + ' ' + shortMonth + ' ' + year,
        naturalText: day + ' ' + monthName + ' ' + year + ' at ' + parsedTime.label12,
      };
    }

    function syncNudgeScheduleFromDateAndTimePickers() {
      const dateEl = document.getElementById('nudge-form-date-picker');
      const timeEl = document.getElementById('nudge-form-time-picker');
      const dateBtnLabel = document.getElementById('nudge-form-date-btn-label');
      const timeBtnLabel = document.getElementById('nudge-form-time-btn-label');
      const naturalEl = document.getElementById('nudge-form-natural-schedule');
      const schedAtEl = document.getElementById('nudge-form-scheduled-at');

      const dateVal = (dateEl && dateEl.value) ? dateEl.value : getDefaultTomorrowIso();
      const timeVal = (timeEl && timeEl.value) ? timeEl.value : '21:00';
      const parsedTime = parse24HourTo12Parts(timeVal);
      const formatted = formatFriendlyDateLabelFromIso(dateVal, parsedTime.time24);

      nudgeOneClockState.h12 = parsedTime.h12;
      nudgeOneClockState.m = parsedTime.m;
      nudgeOneClockState.period = parsedTime.period;
      renderNudgeClockPanelGrids('nudge-one');

      if (dateBtnLabel) {
        dateBtnLabel.textContent = formatted.shortDate;
      }
      if (timeBtnLabel) {
        timeBtnLabel.textContent = parsedTime.label12;
      }
      if (naturalEl && formatted.naturalText) {
        naturalEl.value = formatted.naturalText;
      }
      if (schedAtEl && dateVal && parsedTime.time24) {
        schedAtEl.value = dateVal + 'T' + parsedTime.time24;
      }
    }

    function applyModalQuickSchedulePreset(naturalLabel, dateIso, timeStr) {
      const dateEl = document.getElementById('nudge-form-date-picker');
      const timeEl = document.getElementById('nudge-form-time-picker');
      const naturalEl = document.getElementById('nudge-form-natural-schedule');
      const schedAtEl = document.getElementById('nudge-form-scheduled-at');
      if (dateEl && dateIso) dateEl.value = dateIso;
      if (timeEl && timeStr) timeEl.value = timeStr;
      syncNudgeScheduleFromDateAndTimePickers();
      if (naturalEl && naturalLabel) naturalEl.value = naturalLabel;
      if (schedAtEl && dateIso && timeStr) schedAtEl.value = dateIso + 'T' + timeStr;
    }

    function formatTimelineSlotTitle(slot) {
      const id = String(slot?.id || '').toLowerCase();
      if (id === 'morning') return 'Morning briefing';
      if (id === 'afternoon') return 'Afternoon pulse';
      if (id === 'evening') return 'Evening wrap-up';
      return slot?.label || 'Proactive check-in';
    }

    function getShortRoutineLabel(title) {
      const clean = String(title || '').trim();
      if (!clean) return 'Routine';
      if (/air quality|aqi/i.test(clean)) return 'AQI check';
      if (/youtube/i.test(clean)) return 'YouTube brief';
      return clean.length > 22 ? clean.slice(0, 20) + '...' : clean;
    }

    function renderNudgesPage() {
      const activeCount = agentNudgesList.filter((n) => n.status === 'active').length;
      const badgeEl = document.getElementById('badge-nudges-count');
      if (badgeEl) badgeEl.textContent = String(activeCount);

      // Keep the + menu Nudges flyout list synced
      renderChatNudgesFlyoutList();

      // Separate recurring routines vs scheduled one-time vs completed
      const recurringNudges = agentNudgesList.filter(
        (n) => n.nudgeType !== 'one_time' && n.frequency !== 'once' && n.status !== 'completed'
      );
      const scheduledList = agentNudgesList.filter(
        (n) => (n.nudgeType === 'one_time' || n.frequency === 'once') && n.status !== 'completed'
      );
      const completedList = agentNudgesList.filter((n) => n.status === 'completed');

      const countRoutinesEl = document.getElementById('nudges-tab-count-routines');
      const countScheduledEl = document.getElementById('nudges-tab-count-scheduled');
      const countCompletedEl = document.getElementById('nudges-tab-count-completed');
      if (countRoutinesEl) countRoutinesEl.textContent = String(recurringNudges.length);
      if (countScheduledEl) countScheduledEl.textContent = String(scheduledList.length);
      if (countCompletedEl) countCompletedEl.textContent = String(completedList.length);

      // Sync Proactive toggle switch UI
      const toggleSwitch = document.getElementById('proactive-toggle-switch');
      const isEnabled = proactiveEngineConfig && proactiveEngineConfig.enabled !== false;
      if (toggleSwitch) {
        toggleSwitch.setAttribute('aria-checked', isEnabled ? 'true' : 'false');
        toggleSwitch.className = isEnabled
          ? 'w-9 h-5 rounded-full bg-zinc-950 p-0.5 flex items-center justify-end transition-colors cursor-pointer shrink-0'
          : 'w-9 h-5 rounded-full bg-zinc-200 p-0.5 flex items-center justify-start transition-colors cursor-pointer shrink-0';
      }

      // Render 3 compact Proactive Check-In slot rows
      const slotsGrid = document.getElementById('proactive-slots-grid');
      if (slotsGrid) {
        const slots = Array.isArray(proactiveEngineConfig?.slots) ? proactiveEngineConfig.slots : [];
        slotsGrid.innerHTML = slots
          .map((slot, idx) => {
            const slotId = String(slot.id || '').toLowerCase();
            const shortName =
              slotId === 'morning' || /morning/i.test(slot.label || '')
                ? 'Morning'
                : slotId === 'afternoon' || /afternoon/i.test(slot.label || '')
                ? 'Afternoon'
                : 'Evening';
            const iconSvg =
              shortName === 'Morning'
                ? '<svg class="w-4 h-4 text-amber-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
                : shortName === 'Afternoon'
                ? '<svg class="w-4 h-4 text-sky-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/></svg>'
                : '<svg class="w-4 h-4 text-indigo-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
            const parsedTime = parse24HourTo12Parts(slot.time || '09:30');
            return \`
              <div
                onclick="openNativePickerById('proactive-slot-input-\${idx}')"
                class="px-3 py-2.5 rounded-xl bg-[#F4F4F5]/85 hover:bg-[#F4F4F5] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                title="Click to edit \${shortName} check-in time"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  \${iconSvg}
                  <span class="text-xs font-medium text-zinc-800 truncate">\${shortName}</span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-xs font-semibold text-zinc-900 tabular-nums">\${escapeHtml(parsedTime.label12)}</span>
                  <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/>
                    <polyline points="12 7 12 12 15.5 14"/>
                  </svg>
                  <input
                    id="proactive-slot-input-\${idx}"
                    type="time"
                    value="\${escapeHtml(parsedTime.time24)}"
                    onclick="event.stopPropagation()"
                    onchange="updateProactiveSlotTime(\${idx}, this.value)"
                    class="sr-only"
                  />
                </div>
              </div>
            \`;
          })
          .join('');
      }

      // Render recent proactive check-in logs (only if any exist)
      const logsList = document.getElementById('proactive-logs-list');
      if (logsList) {
        const logs = Array.isArray(proactiveEngineConfig?.recentLogs)
          ? proactiveEngineConfig.recentLogs.slice(0, 3)
          : [];
        if (logs.length === 0) {
          logsList.innerHTML = '';
        } else {
          logsList.innerHTML = logs
            .map(
              (log) => \`
            <div class="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/70 flex flex-col gap-0.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-semibold text-zinc-900 truncate">\${escapeHtml(log.actionSuggested || (log.slot + ' check-in'))}</span>
                <span class="text-[10px] font-mono text-zinc-400 shrink-0">\${formatRelativeTimeShort(log.sentAt)}</span>
              </div>
              <p class="text-[11px] text-zinc-500 leading-relaxed line-clamp-2">\${escapeHtml(log.message)}</p>
            </div>
          \`
            )
            .join('');
        }
      }

      // Render Right Rail: Up next today (IST date + vertical timeline)
      const dateLabelEl = document.getElementById('nudges-today-date-label');
      const timelineEl = document.getElementById('nudges-up-next-timeline');
      const nowIst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
      const istDayIdx = nowIst.getDay();
      if (dateLabelEl) {
        const wdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const monNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        dateLabelEl.textContent = wdayNames[istDayIdx] + ', ' + nowIst.getDate() + ' ' + monNames[nowIst.getMonth()];
      }
      if (timelineEl) {
        const timeGroups = new Map();
        function addTimelineEntry(time24, label) {
          const cleanTime = parse24HourTo12Parts(time24 || '09:00').time24;
          if (!timeGroups.has(cleanTime)) timeGroups.set(cleanTime, []);
          const arr = timeGroups.get(cleanTime);
          if (!arr.includes(label)) arr.push(label);
        }

        for (const item of recurringNudges) {
          if (item.status !== 'active') continue;
          const isToday =
            item.frequency === 'daily' ||
            item.frequency === '3x_daily' ||
            (item.frequency === 'weekdays' && istDayIdx >= 1 && istDayIdx <= 5) ||
            (item.frequency === 'weekly' && Array.isArray(item.daysOfWeek) && item.daysOfWeek.map(Number).includes(istDayIdx));
          if (!isToday) continue;
          const times = Array.isArray(item.timesOfDay) && item.timesOfDay.length > 0 ? item.timesOfDay : ['09:00'];
          for (const t of times) {
            addTimelineEntry(t, getShortRoutineLabel(item.title));
          }
        }

        if (isEnabled && Array.isArray(proactiveEngineConfig?.slots)) {
          for (const slot of proactiveEngineConfig.slots) {
            addTimelineEntry(slot.time || '09:30', formatTimelineSlotTitle(slot));
          }
        }

        const sortedEntries = Array.from(timeGroups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        if (sortedEntries.length === 0) {
          timelineEl.innerHTML = '<div class="text-xs text-zinc-400">No upcoming items scheduled today.</div>';
        } else {
          const nowHhmm = String(nowIst.getHours()).padStart(2, '0') + ':' + String(nowIst.getMinutes()).padStart(2, '0');
          let nextIdx = sortedEntries.findIndex(([t24]) => t24 >= nowHhmm);
          if (nextIdx === -1) nextIdx = 0;

          timelineEl.innerHTML =
            '<div class="absolute left-[4.5px] top-2 bottom-2 w-px bg-zinc-200/90"></div>' +
            sortedEntries
              .map(([t24, labels], idx) => {
                const parsed = parse24HourTo12Parts(t24);
                const isNext = idx === nextIdx;
                const dotHtml = isNext
                  ? '<span class="absolute -left-5 top-1 w-2.5 h-2.5 rounded-full bg-[#E60076] ring-4 ring-[#E60076]/20"></span>'
                  : '<span class="absolute -left-5 top-1 w-2.5 h-2.5 rounded-full bg-[#F4F4F5] border-2 border-zinc-300"></span>';
                return \`
                  <div class="relative">
                    \${dotHtml}
                    <div class="text-[11px] font-medium text-zinc-400 tabular-nums leading-tight">\${escapeHtml(parsed.label12)}</div>
                    <div class="text-[12.5px] font-medium text-zinc-900 leading-snug mt-0.5">\${escapeHtml(labels.join(', '))}</div>
                  </div>
                \`;
              })
              .join('');
        }
      }

      // Render Unified Left List Card according to currentNudgesViewMode
      const listEl = document.getElementById('nudges-list-container');
      if (!listEl) return;

      if (currentNudgesViewMode === 'routines') {
        const filtered = recurringNudges.filter((n) => {
          if (currentNudgesFilter === 'all') return true;
          if (currentNudgesFilter === 'daily') return n.frequency === 'daily' || n.frequency === '3x_daily' || n.frequency === 'weekdays';
          if (currentNudgesFilter === 'weekly') return n.frequency === 'weekly';
          return n.status === currentNudgesFilter;
        });

        if (filtered.length === 0) {
          listEl.innerHTML = \`
            <div class="py-10 px-6 text-center space-y-1.5">
              <div class="text-sm font-semibold text-zinc-800">No \${currentNudgesFilter === 'all' ? '' : currentNudgesFilter + ' '}routines yet</div>
              <p class="text-xs text-zinc-400">
                Describe a routine above or click <strong>+ New nudge</strong> to schedule your first automation.
              </p>
            </div>
          \`;
          return;
        }

        listEl.innerHTML = filtered
          .map((item) => {
            const isActive = item.status === 'active';
            const slug = '/' + toNudgeSlug(item.title);
            const timesStr = Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') : '09:00';
            const cadenceText =
              item.frequency === 'weekly'
                ? 'Weekly (' + formatClientWeeklyDays(item.daysOfWeek) + ') · ' + timesStr + ' IST'
                : item.frequency === 'weekdays'
                ? 'Weekdays · ' + timesStr + ' IST'
                : item.frequency === '3x_daily'
                ? '3× Daily · ' + timesStr + ' IST'
                : 'Daily · ' + timesStr + ' IST';
            const icon = getNudgeVisualIcon(item);
            const isMenuOpen = openNudgeActionMenuId === item.id;

            return \`
              <div class="px-4 sm:px-5 py-4 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div class="flex items-start gap-3.5 min-w-0 flex-1">
                  <div class="w-11 h-11 rounded-2xl \${icon.bgClass} flex items-center justify-center shrink-0 mt-0.5">
                    \${icon.svgHtml}
                  </div>
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="text-[14px] font-semibold text-zinc-950 truncate">\${escapeHtml(item.title)}</h3>
                      \${!isActive ? '<span class="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-zinc-100 text-zinc-500">Paused</span>' : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-[12px] text-zinc-500">
                      <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="9"/>
                        <polyline points="12 7 12 12 15.5 14"/>
                      </svg>
                      <span class="tabular-nums">\${escapeHtml(cadenceText)}</span>
                      <span class="text-zinc-300">·</span>
                      <button
                        type="button"
                        onclick="switchTab('chat'); setTimeout(() => selectExistingNudgeFromFlyout('\${escapeJsStr(item.id)}'), 40);"
                        class="font-mono text-[12px] text-zinc-400 hover:text-[#E60076] transition-colors cursor-pointer"
                        title="Use \${escapeHtml(slug)} in Chat"
                      >\${escapeHtml(slug)}</button>
                    </div>
                    <p class="text-[12.5px] text-zinc-400 leading-snug line-clamp-1">\${escapeHtml(item.instruction)}</p>
                  </div>
                </div>

                <div class="flex items-center gap-2.5 shrink-0 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onclick="runNudgeItemNow('\${escapeJsStr(item.id)}')"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-zinc-50 active:bg-zinc-100 text-zinc-900 border border-zinc-200/90 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Run now in Chat"
                  >
                    <svg class="w-2.5 h-2.5 text-zinc-900 fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                    <span>Run</span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked="\${isActive ? 'true' : 'false'}"
                    onclick="toggleNudgeItemStatus('\${escapeJsStr(item.id)}')"
                    title="\${isActive ? 'Pause routine' : 'Enable routine'}"
                    class="w-9 h-5 rounded-full p-0.5 flex items-center \${isActive ? 'bg-zinc-950 justify-end' : 'bg-zinc-200 justify-start'} transition-colors cursor-pointer shrink-0"
                  >
                    <span class="w-4 h-4 rounded-full bg-white shadow-xs"></span>
                  </button>

                  <div class="relative" data-nudge-menu>
                    <button
                      type="button"
                      onclick="toggleNudgeActionMenu('\${escapeJsStr(item.id)}', event)"
                      title="More actions"
                      class="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
                    >
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="1.5"/>
                        <circle cx="12" cy="12" r="1.5"/>
                        <circle cx="19" cy="12" r="1.5"/>
                      </svg>
                    </button>
                    \${
                      isMenuOpen
                        ? \`
                          <div class="absolute right-0 top-full mt-1.5 z-40 w-36 rounded-xl bg-white border border-zinc-200/90 shadow-lg p-1 space-y-0.5">
                            <button
                              type="button"
                              onclick="openNudgeActionMenuId = null; openNudgeModal('\${escapeJsStr(item.id)}')"
                              class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                            >Edit routine</button>
                            <button
                              type="button"
                              onclick="openNudgeActionMenuId = null; switchTab('chat'); setTimeout(() => selectExistingNudgeFromFlyout('\${escapeJsStr(item.id)}'), 40);"
                              class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                            >Use in Chat</button>
                            <button
                              type="button"
                              onclick="openNudgeActionMenuId = null; deleteNudgeItem('\${escapeJsStr(item.id)}')"
                              class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            >Delete</button>
                          </div>
                        \`
                        : ''
                    }
                  </div>
                </div>
              </div>
            \`;
          })
          .join('');
      } else if (currentNudgesViewMode === 'scheduled') {
        if (scheduledList.length === 0) {
          listEl.innerHTML = \`
            <div class="py-10 px-6 text-center space-y-1.5">
              <div class="text-sm font-semibold text-zinc-800">No one-time schedules</div>
              <p class="text-xs text-zinc-400">
                Click <strong>Schedule once</strong> in the top right to set a task for a specific date and time.
              </p>
            </div>
          \`;
          return;
        }

        listEl.innerHTML = scheduledList
          .map((item) => {
            const slug = '/' + toNudgeSlug(item.title);
            const appointedLabel =
              item.scheduledDateLabel ||
              item.scheduledAt ||
              (Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') + ' IST' : 'Scheduled');
            const icon = getNudgeVisualIcon(item);
            const isMenuOpen = openNudgeActionMenuId === item.id;

            return \`
              <div class="px-4 sm:px-5 py-4 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div class="flex items-start gap-3.5 min-w-0 flex-1">
                  <div class="w-11 h-11 rounded-2xl \${icon.bgClass} flex items-center justify-center shrink-0 mt-0.5">
                    \${icon.svgHtml}
                  </div>
                  <div class="min-w-0 flex-1 space-y-1">
                    <h3 class="text-[14px] font-semibold text-zinc-950 truncate">\${escapeHtml(item.title)}</h3>
                    <div class="flex flex-wrap items-center gap-1.5 text-[12px] text-zinc-500">
                      <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="9"/>
                        <polyline points="12 7 12 12 15.5 14"/>
                      </svg>
                      <span class="tabular-nums">\${escapeHtml(appointedLabel)}</span>
                      <span class="text-zinc-300">·</span>
                      <span class="font-mono text-[12px] text-zinc-400">\${escapeHtml(slug)}</span>
                    </div>
                    <p class="text-[12.5px] text-zinc-400 leading-snug line-clamp-1">\${escapeHtml(item.instruction)}</p>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onclick="runNudgeItemNow('\${escapeJsStr(item.id)}')"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200/90 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <svg class="w-2.5 h-2.5 text-zinc-900 fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                    <span>Run</span>
                  </button>
                  <button
                    type="button"
                    onclick="completeKairosItem('\${escapeJsStr(item.id)}')"
                    class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200/90 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                  >Done</button>
                  <div class="relative" data-nudge-menu>
                    <button
                      type="button"
                      onclick="toggleNudgeActionMenu('\${escapeJsStr(item.id)}', event)"
                      title="More actions"
                      class="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
                    >
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="1.5"/>
                        <circle cx="12" cy="12" r="1.5"/>
                        <circle cx="19" cy="12" r="1.5"/>
                      </svg>
                    </button>
                    \${
                      isMenuOpen
                        ? \`
                          <div class="absolute right-0 top-full mt-1.5 z-40 w-36 rounded-xl bg-white border border-zinc-200/90 shadow-lg p-1 space-y-0.5">
                            <button
                              type="button"
                              onclick="openNudgeActionMenuId = null; openNudgeModal('\${escapeJsStr(item.id)}', 'one_time')"
                              class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                            >Edit schedule</button>
                            <button
                              type="button"
                              onclick="openNudgeActionMenuId = null; deleteNudgeItem('\${escapeJsStr(item.id)}')"
                              class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            >Delete</button>
                          </div>
                        \`
                        : ''
                    }
                  </div>
                </div>
              </div>
            \`;
          })
          .join('');
      } else {
        if (completedList.length === 0) {
          listEl.innerHTML = \`
            <div class="py-10 px-6 text-center space-y-1.5">
              <div class="text-sm font-semibold text-zinc-800">No completed nudges yet</div>
              <p class="text-xs text-zinc-400">
                Completed one-time schedules will appear here once finished.
              </p>
            </div>
          \`;
          return;
        }

        listEl.innerHTML = completedList
          .map((item) => {
            const appointedLabel =
              item.scheduledDateLabel ||
              item.scheduledAt ||
              (Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') + ' IST' : '');
            const completedTimeStr = item.completedAt || item.lastRunAt
              ? formatRelativeTimeShort(item.completedAt || item.lastRunAt)
              : 'Completed';
            const icon = getNudgeVisualIcon(item);

            return \`
              <div class="px-4 sm:px-5 py-4 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div class="flex items-start gap-3.5 min-w-0 flex-1">
                  <div class="w-11 h-11 rounded-2xl \${icon.bgClass} opacity-60 flex items-center justify-center shrink-0 mt-0.5">
                    \${icon.svgHtml}
                  </div>
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="text-[14px] font-semibold text-zinc-500 line-through truncate">\${escapeHtml(item.title)}</h3>
                      <span class="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-700">Done · \${escapeHtml(completedTimeStr)}</span>
                    </div>
                    \${appointedLabel ? \`<div class="text-[12px] text-zinc-400">\${escapeHtml(appointedLabel)}</div>\` : ''}
                    <p class="text-[12.5px] text-zinc-400 leading-snug line-clamp-1">\${escapeHtml(item.instruction)}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onclick="reopenCompletedNudgeItem('\${escapeJsStr(item.id)}')"
                    class="px-3 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200/90 shadow-2xs transition-colors cursor-pointer"
                  >Re-open</button>
                  <button
                    type="button"
                    onclick="deleteNudgeItem('\${escapeJsStr(item.id)}')"
                    class="px-3 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-red-50 text-zinc-500 hover:text-red-600 border border-zinc-200/90 transition-colors cursor-pointer"
                  >Delete</button>
                </div>
              </div>
            \`;
          })
          .join('');
      }
    }

    let selectedNudgeWeeklyDays = [1];

    function renderNudgeWeeklyDayButtons() {
      const buttons = document.querySelectorAll('#nudge-weekly-days-buttons .nudge-day-btn');
      buttons.forEach((btn) => {
        const dayNum = Number(btn.getAttribute('data-day'));
        const isSelected = selectedNudgeWeeklyDays.includes(dayNum);
        btn.className = isSelected
          ? 'nudge-day-btn px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-950 text-white border border-zinc-950 transition-colors cursor-pointer'
          : 'nudge-day-btn px-3 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200/90 transition-colors cursor-pointer';
      });
    }

    function toggleNudgeWeeklyDay(dayNum) {
      const d = Number(dayNum);
      if (selectedNudgeWeeklyDays.includes(d)) {
        if (selectedNudgeWeeklyDays.length > 1) {
          selectedNudgeWeeklyDays = selectedNudgeWeeklyDays.filter((x) => x !== d);
        }
      } else {
        selectedNudgeWeeklyDays = [...selectedNudgeWeeklyDays, d].sort((a, b) => a - b);
      }
      renderNudgeWeeklyDayButtons();
    }

    function setNudgeModalType(mode) {
      const typeInput = document.getElementById('nudge-form-type');
      const tabRecurring = document.getElementById('nudge-mode-tab-recurring');
      const tabOnetime = document.getElementById('nudge-mode-tab-onetime');
      const recurringWrap = document.getElementById('nudge-recurring-fields');
      const onetimeWrap = document.getElementById('nudge-onetime-fields');
      const saveBtnText = document.getElementById('nudge-form-save-btn-text');
      const saveBtn = document.getElementById('nudge-form-save-btn');
      const isOneTime = mode === 'one_time';

      if (typeInput) typeInput.value = isOneTime ? 'one_time' : 'recurring';
      if (tabRecurring) {
        tabRecurring.className = !isOneTime
          ? 'px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-zinc-950 shadow-xs transition-all cursor-pointer'
          : 'px-3.5 py-2 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer';
      }
      if (tabOnetime) {
        tabOnetime.className = isOneTime
          ? 'px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-zinc-950 shadow-xs transition-all cursor-pointer'
          : 'px-3.5 py-2 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-all cursor-pointer';
      }
      if (recurringWrap) recurringWrap.classList.toggle('hidden', isOneTime);
      if (onetimeWrap) onetimeWrap.classList.toggle('hidden', !isOneTime);
      if (saveBtnText) {
        saveBtnText.textContent = isOneTime ? 'Save schedule' : 'Save nudge';
      } else if (saveBtn) {
        saveBtn.textContent = isOneTime ? 'Save schedule' : 'Save nudge';
      }
    }

    function handleNudgeFrequencyChange() {
      const freqEl = document.getElementById('nudge-form-frequency');
      const timesEl = document.getElementById('nudge-form-times');
      const weeklyWrap = document.getElementById('nudge-weekly-days-wrap');
      if (!freqEl || !timesEl) return;
      if (weeklyWrap) {
        weeklyWrap.classList.toggle('hidden', freqEl.value !== 'weekly');
      }
      if (freqEl.value === '3x_daily' && (!timesEl.value.includes(',') || timesEl.value.trim() === '09:00')) {
        timesEl.value = '09:00, 14:00, 20:00';
      } else if (freqEl.value !== '3x_daily' && timesEl.value.includes(',')) {
        timesEl.value = '09:00';
      }
    }

    function openNudgeModal(editId, presetMode) {
      const modal = document.getElementById('nudge-modal');
      const titleHeader = document.getElementById('nudge-modal-title');
      const idInput = document.getElementById('nudge-form-id');
      const titleInput = document.getElementById('nudge-form-title');
      const instrInput = document.getElementById('nudge-form-instruction');
      const freqInput = document.getElementById('nudge-form-frequency');
      const timesInput = document.getElementById('nudge-form-times');
      const catInput = document.getElementById('nudge-form-category');
      const naturalInput = document.getElementById('nudge-form-natural-schedule');
      const schedAtInput = document.getElementById('nudge-form-scheduled-at');
      const datePicker = document.getElementById('nudge-form-date-picker');
      const timePicker = document.getElementById('nudge-form-time-picker');
      const dateBtnLabel = document.getElementById('nudge-form-date-btn-label');
      const timeBtnLabel = document.getElementById('nudge-form-time-btn-label');
      const recClockLabel = document.getElementById('nudge-form-recurring-clock-label');
      const recClockInput = document.getElementById('nudge-form-recurring-clock');
      // Hide any open inline clock/calendar panels when opening modal
      toggleNudgeRecurringClockPanel(false);
      toggleNudgeOneTimeDatePanel(false);
      toggleNudgeOneTimeTimePanel(false);

      const defaultTomorrow = getDefaultTomorrowIso();
      const existing = editId ? agentNudgesList.find((n) => n.id === editId) : null;
      if (existing) {
        const isOneTime = existing.nudgeType === 'one_time' || existing.frequency === 'once';
        if (titleHeader) titleHeader.textContent = isOneTime ? 'Edit Nudge Schedule' : 'Edit Nudge';
        if (idInput) idInput.value = existing.id;
        if (titleInput) titleInput.value = existing.title || '';
        if (instrInput) instrInput.value = existing.instruction || '';
        if (freqInput) freqInput.value = isOneTime ? 'daily' : (existing.frequency || 'daily');
        const firstTime = Array.isArray(existing.timesOfDay) && existing.timesOfDay[0] ? existing.timesOfDay[0] : '09:00';
        const parsedFirst = parse24HourTo12Parts(firstTime);
        if (timesInput) timesInput.value = Array.isArray(existing.timesOfDay) ? existing.timesOfDay.join(', ') : '09:00';
        if (recClockInput) recClockInput.value = parsedFirst.time24;
        if (recClockLabel) recClockLabel.textContent = parsedFirst.label12;
        if (catInput) catInput.value = existing.category || (isOneTime ? 'Nudge Schedule' : 'Daily Routine');
        selectedNudgeWeeklyDays =
          Array.isArray(existing.daysOfWeek) && existing.daysOfWeek.length > 0
            ? existing.daysOfWeek.slice()
            : [1];
        if (naturalInput) naturalInput.value = existing.scheduledDateLabel || '';
        if (schedAtInput) schedAtInput.value = existing.scheduledAt || '';
        if (existing.scheduledAt && String(existing.scheduledAt).includes('T')) {
          const [dPart, tPart] = String(existing.scheduledAt).split('T');
          const tClean = parse24HourTo12Parts(tPart.slice(0, 5));
          if (datePicker && dPart) datePicker.value = dPart;
          if (timePicker) timePicker.value = tClean.time24;
          const f = formatFriendlyDateLabelFromIso(dPart, tClean.time24);
          if (dateBtnLabel) dateBtnLabel.textContent = f.shortDate;
          if (timeBtnLabel) timeBtnLabel.textContent = tClean.label12 + ' (' + tClean.time24 + ')';
        } else {
          if (datePicker) datePicker.value = defaultTomorrow;
          if (timePicker) timePicker.value = parsedFirst.time24;
          if (dateBtnLabel) dateBtnLabel.textContent = existing.scheduledDateLabel || 'Choose Date';
          if (timeBtnLabel) timeBtnLabel.textContent = parsedFirst.label12 + ' (' + parsedFirst.time24 + ')';
        }
        setNudgeModalType(isOneTime ? 'one_time' : 'recurring');
      } else {
        const isOneTime = presetMode === 'one_time';
        if (titleHeader) {
          titleHeader.textContent = isOneTime
            ? 'New Nudge Schedule (Fixed Time)'
            : presetMode === 'weekly'
            ? 'New Weekly Nudge'
            : 'New Nudge';
        }
        if (idInput) idInput.value = '';
        if (titleInput) titleInput.value = '';
        if (instrInput) instrInput.value = '';
        if (freqInput) freqInput.value = presetMode === 'weekly' ? 'weekly' : 'daily';
        if (timesInput) timesInput.value = '09:00';
        if (recClockInput) recClockInput.value = '09:00';
        if (recClockLabel) recClockLabel.textContent = '09:00 AM';
        if (catInput) {
          catInput.value = isOneTime
            ? 'Nudge Schedule'
            : presetMode === 'weekly'
            ? 'Weekly Routine'
            : 'Daily Routine';
        }
        selectedNudgeWeeklyDays = [1];
        if (datePicker) datePicker.value = defaultTomorrow;
        if (timePicker) timePicker.value = '21:00';
        syncNudgeScheduleFromDateAndTimePickers();
        setNudgeModalType(isOneTime ? 'one_time' : 'recurring');
      }
      renderNudgeWeeklyDayButtons();
      handleNudgeFrequencyChange();
      updateNudgeModalIconPreview();
      modal.classList.remove('hidden');
    }

    function closeNudgeModal() {
      const modal = document.getElementById('nudge-modal');
      if (modal) modal.classList.add('hidden');
    }

    async function handleSaveNudgeModal(event) {
      event.preventDefault();
      const id = document.getElementById('nudge-form-id')?.value || '';
      const modeType = document.getElementById('nudge-form-type')?.value || 'recurring';
      const title = document.getElementById('nudge-form-title')?.value?.trim() || '';
      const instruction = document.getElementById('nudge-form-instruction')?.value?.trim() || '';
      const frequency = document.getElementById('nudge-form-frequency')?.value || 'daily';
      const timesRaw = document.getElementById('nudge-form-times')?.value || '09:00';
      const oneTimeVal = document.getElementById('nudge-form-time-picker')?.value || '21:00';
      const oneDateVal = document.getElementById('nudge-form-date-picker')?.value || '';
      const category = document.getElementById('nudge-form-category')?.value?.trim() || 'Daily Routine';
      const naturalScheduleText = document.getElementById('nudge-form-natural-schedule')?.value?.trim() || '';
      const scheduledAtPicker = document.getElementById('nudge-form-scheduled-at')?.value?.trim() || (oneDateVal && oneTimeVal ? (oneDateVal + 'T' + oneTimeVal) : '');
      if (!title || !instruction) return;

      const isOneTime = modeType === 'one_time';
      const timesOfDay = isOneTime
        ? [oneTimeVal]
        : timesRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

      try {
        const res = await fetch('/api/dashboard/nudges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: id || undefined,
            title,
            instruction,
            nudgeType: isOneTime ? 'one_time' : 'recurring',
            frequency: isOneTime ? 'once' : frequency,
            daysOfWeek: !isOneTime && frequency === 'weekly' ? selectedNudgeWeeklyDays : undefined,
            scheduledAt: isOneTime ? (scheduledAtPicker || naturalScheduleText) : undefined,
            naturalScheduleText: isOneTime ? naturalScheduleText : undefined,
            timesOfDay,
            category: isOneTime ? 'Nudge Schedule' : category,
          }),
        });
        const data = await res.json();
        if (data.ok) {
          agentNudgesList = Array.isArray(data.nudges) ? data.nudges : agentNudgesList;
          renderNudgesPage();
          closeNudgeModal();
          showToast(
            isOneTime
              ? 'Saved Nudge Schedule "' + title + '".'
              : 'Saved ' + frequency + ' nudge "' + title + '".'
          );
        }
      } catch (err) {
        showToast('Failed to save nudge.');
      }
    }

    async function handleQuickKairosTaskSubmit(event) {
      event.preventDefault();
      const instrEl = document.getElementById('quick-kairos-instruction');
      const whenEl = document.getElementById('quick-kairos-when');
      const instruction = instrEl?.value?.trim() || '';
      const whenText = whenEl?.value?.trim() || '';
      if (!instruction || !whenText) return;

      try {
        const res = await fetch('/api/dashboard/nudges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: instruction.slice(0, 60),
            instruction: instruction + ' (Scheduled for ' + whenText + ')',
            nudgeType: 'one_time',
            frequency: 'once',
            scheduledAt: whenText,
            naturalScheduleText: whenText,
            category: 'Nudge Schedule',
          }),
        });
        const data = await res.json();
        if (data.ok) {
          if (instrEl) instrEl.value = '';
          if (whenEl) whenEl.value = '';
          agentNudgesList = Array.isArray(data.nudges) ? data.nudges : agentNudgesList;
          renderNudgesPage();
          const label = data.nudge?.scheduledDateLabel || whenText;
          showToast('Nudge Schedule set for ' + label + '!');
        }
      } catch (err) {
        showToast('Failed to set Nudge Schedule.');
      }
    }

    async function completeKairosItem(id) {
      try {
        const res = await fetch('/api/dashboard/nudges/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            status: 'completed',
            summary: 'Marked completed by user — expired and moved to Completed Nudge Schedules.',
          }),
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
          renderNudgesPage();
          showToast('Nudge Schedule completed!');
        }
      } catch (err) {
        showToast('Failed to mark task completed.');
      }
    }

    async function reopenCompletedNudgeItem(id) {
      try {
        const res = await fetch('/api/dashboard/nudges/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, status: 'active' }),
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
          renderNudgesPage();
          showToast('Re-activated task.');
        }
      } catch (err) {
        showToast('Failed to re-open task.');
      }
    }

    async function quickCreatePresetNudge(title, instruction, timeStr, category, frequency = 'daily', daysOfWeek = undefined) {
      try {
        const res = await fetch('/api/dashboard/nudges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            instruction,
            nudgeType: 'recurring',
            frequency: frequency || 'daily',
            daysOfWeek,
            timesOfDay: [timeStr || '09:00'],
            category: category || 'Daily Routine',
          }),
        });
        const data = await res.json();
        if (data.ok) {
          agentNudgesList = Array.isArray(data.nudges) ? data.nudges : agentNudgesList;
          renderNudgesPage();
          showToast('Added "' + title + '" to your nudges.');
        }
      } catch (err) {
        showToast('Could not add preset nudge.');
      }
    }

    async function toggleNudgeItemStatus(id) {
      try {
        const res = await fetch('/api/dashboard/nudges/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
          renderNudgesPage();
          showToast('Updated nudge status.');
        }
      } catch (err) {
        showToast('Failed to update nudge status.');
      }
    }

    async function deleteNudgeItem(id) {
      try {
        const res = await fetch('/api/dashboard/nudges/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
          renderNudgesPage();
          showToast('Removed nudge.');
        }
      } catch (err) {
        showToast('Failed to delete nudge.');
      }
    }

    async function runNudgeItemNow(id) {
      try {
        const res = await fetch('/api/dashboard/nudges/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (data.ok) {
          if (Array.isArray(data.nudges)) agentNudgesList = data.nudges;
          renderNudgesPage();
          showToast(data.message || 'Running nudge in Chat now...');
          switchTab('chat');
          await pollChatState(data.chatId || activeChatId, false);
        }
      } catch (err) {
        showToast('Failed to run nudge.');
      }
    }

    async function toggleProactiveEngine() {
      const nextEnabled = !(proactiveEngineConfig && proactiveEngineConfig.enabled !== false);
      try {
        const res = await fetch('/api/dashboard/nudges/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proactiveEnabled: nextEnabled }),
        });
        const data = await res.json();
        if (data.ok && data.proactiveConfig) {
          proactiveEngineConfig = data.proactiveConfig;
          renderNudgesPage();
          if (typeof syncProfileModalPreferencesUI === 'function') syncProfileModalPreferencesUI();
          showToast(
            nextEnabled
              ? '3×/Day Proactive Agent Mode enabled.'
              : 'Proactive Agent Mode paused.'
          );
        }
      } catch (err) {
        showToast('Failed to toggle proactive mode.');
      }
    }

    async function updateProactiveSlotTime(slotIdx, newTime) {
      if (!proactiveEngineConfig || !Array.isArray(proactiveEngineConfig.slots)) return;
      const updatedSlots = proactiveEngineConfig.slots.map((s, idx) =>
        idx === slotIdx ? { ...s, time: newTime } : s
      );
      try {
        const res = await fetch('/api/dashboard/nudges/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slots: updatedSlots }),
        });
        const data = await res.json();
        if (data.ok && data.proactiveConfig) {
          proactiveEngineConfig = data.proactiveConfig;
          renderNudgesPage();
          showToast('Updated proactive check-in time to ' + newTime + ' IST.');
        }
      } catch (err) {
        showToast('Failed to update slot time.');
      }
    }

    async function triggerProactiveCheckNow(slot) {
      const btn = document.getElementById('nudges-trigger-proactive-btn');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Scanning Context &amp; Sending Nudge...</span>';
      }
      showToast('Scanning Memory, Connected Apps & Chats for meaningful actions...');
      try {
        const res = await fetch('/api/dashboard/nudges/proactive-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot: slot || 'manual' }),
        });
        const data = await res.json();
        if (data.proactiveConfig) {
          proactiveEngineConfig = data.proactiveConfig;
        }
        if (Array.isArray(data.nudges)) {
          agentNudgesList = data.nudges;
        }
        renderNudgesPage();
        if (data.sent) {
          showToast('Proactive message sent to your Chat & Telegram!');
          await pollChatState(activeChatId, false);
        } else {
          showToast(data.message || 'Proactive check completed.');
        }
      } catch (err) {
        showToast('Failed to run proactive check.');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = \`
            <svg class="w-3.5 h-3.5 text-[#E60076]" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
            <span>Check now</span>
          \`;
        }
      }
    }

    // Initial bootstrap
    updateStealthModeUI();
    updateVoiceUI();
    pollChatState().then(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const initialPrompt = (params.get('prompt') || '').trim();
        if (initialPrompt) {
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, '', cleanUrl);
          const inputEl = document.getElementById('chat-input');
          if (inputEl) {
            inputEl.value = initialPrompt;
            handleChatInputAutoResize(inputEl);
            inputEl.focus();
            const formEl = document.getElementById('chat-form');
            if (formEl) {
              handleChatSubmit({ preventDefault: () => {} });
            }
          }
        }
      } catch (e) {}
    });
    renderConsumerAppsDirectory();
    loadWebsiteLogins(false);
    setTimeout(() => loadWebsiteLogins(true, false), 800);
    loadIntegrations(false, true);
    setTimeout(() => loadIntegrations(true, true), 500);
    loadMemoryContext();
    loadDashboardMascot(true);
    loadNudgesData(true);
    setInterval(pollChatState, 1500);
    setInterval(() => {
      if (currentTab === 'control') {
        loadWebsiteLogins(true, false);
      }
      if (currentTab === 'nudges') {
        loadNudgesData(false);
      }
    }, 8000);
  </script>
</body>
</html>`;
}
