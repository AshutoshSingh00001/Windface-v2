export function renderWindfaceDashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Windface — User Dashboard</title>
  <meta name="description" content="Windface User Dashboard — Chat Interface, Login Access Control Center, Government Document Vault, OAuth Integrations, and Memory & Data." />
  <meta property="og:title" content="Windface — User Dashboard" />
  <meta property="og:description" content="Windface User Dashboard — Chat Interface, Login Access Control Center, Government Document Vault, OAuth Integrations, and Memory & Data." />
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
            windpink: '#ff477e',
            windpinkHover: '#e6396d',
          }
        }
      }
    }
  </script>
  <style>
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
      background: linear-gradient(180deg, rgba(255, 86, 136, 0.98) 0%, rgba(255, 71, 126, 0.94) 100%);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(230, 57, 109, 0.75);
      border-radius: 16px;
      color: #ffffff;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.35),
        0 3px 10px -2px rgba(255, 71, 126, 0.3);
      transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background 150ms ease, box-shadow 150ms ease;
    }
    .glass-btn-primary:hover {
      background: linear-gradient(180deg, rgba(255, 74, 128, 1) 0%, rgba(230, 57, 109, 0.98) 100%);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.45),
        0 5px 14px -2px rgba(161, 161, 170, 0.45);
    }
    .glass-btn-primary:active {
      transform: translateY(0.5px) scale(0.99);
      box-shadow: 0 5px 16px -1px rgba(82, 82, 91, 0.5);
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
      background: rgba(255, 71, 126, 0.12);
      border: 1px solid rgba(255, 71, 126, 0.28);
      border-radius: 12px;
      color: #ff477e;
      transition: all 150ms ease;
    }
    .glass-nav-active {
      background-color: #E4E4E7;
      border: 1px solid transparent;
      border-radius: 12px;
      color: #09090B;
      box-shadow: none;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .glass-nav-active:hover {
      background-color: #D4D4D8;
      color: #09090B;
      box-shadow: none;
    }
    .glass-nav-active:active {
      background-color: #D4D4D8;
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
      background-color: #F4F4F5;
      color: #09090B;
      box-shadow: none;
    }
    .glass-nav-inactive:active {
      background-color: #E4E4E7;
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
      background: linear-gradient(135deg, rgba(255, 71, 126, 0.1) 0%, rgba(255, 71, 126, 0.05) 100%);
      border: 1px solid rgba(255, 71, 126, 0.25);
      border-radius: 18px;
      box-shadow: 0 2px 6px rgba(255, 71, 126, 0.06);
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
      border-color: rgba(255, 71, 126, 0.35);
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

  <!-- Left Sidebar (Pastel White Background #FAF9F6, Flat No-Shadow, Compact Size, Grey Hover & Active States) -->
  <aside id="app-sidebar" class="fixed inset-y-0 left-0 z-50 w-[240px] -translate-x-full lg:static lg:translate-x-0 border-r border-zinc-200/80 bg-[#FAF9F6] flex flex-col justify-between shrink-0 h-full select-none transition-transform duration-200 ease-out shadow-2xl lg:shadow-none">
    <!-- Top & Middle Scrollable Area -->
    <div class="flex-1 flex flex-col min-h-0">
      <!-- Sidebar Brand Header + Compact "New" Action -->
      <div class="px-3 pt-3 pb-1 flex flex-col gap-2 shrink-0">
        <div class="px-1 flex items-center justify-between">
          <a href="/" class="flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900 whitespace-nowrap">
            <span>Windface</span>
          </a>
          <div class="flex items-center gap-1">
            <button type="button" onclick="closeMobileSidebar()" aria-label="Close Menu" class="lg:hidden w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Compact "New" Button: Flat, No Shadow, Light Grey Hover, Darker Grey Active, width 70px, no command-k -->
        <button
          type="button"
          onclick="startNewChatSession()"
          class="w-[70px] h-[36px] bg-zinc-50 hover:bg-zinc-100 active:bg-zinc-200 border border-zinc-200/80 px-2 py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer"
        >
          <span class="w-4 h-4 rounded-md bg-[#ff477e]/12 text-[#ff477e] flex items-center justify-center shrink-0">
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </span>
          <span>New</span>
        </button>
      </div>

      <!-- 5 Core Sidebar Navigation Components: Compact Height 40px, No Shadow, Grey Hover / Active -->
      <nav class="px-2.5 py-1 space-y-0.5 shrink-0" aria-label="Main Navigation">
        <!-- 1. Chat -->
        <button onclick="switchTab('chat')" id="side-nav-chat" class="w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
          <span>Chat</span>
        </button>

        <!-- 2. Control center -->
        <button onclick="switchTab('control')" id="side-nav-control" class="w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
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
          <span>Control center</span>
        </button>

        <!-- 3. Vault -->
        <button onclick="switchTab('vault')" id="side-nav-vault" class="w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>Vault</span>
        </button>

        <!-- 4. Integrations -->
        <button onclick="switchTab('integrations')" id="side-nav-integrations" class="w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22v-5" />
            <path d="M9 8V2" />
            <path d="M15 8V2" />
            <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
          </svg>
          <span>Integrations</span>
        </button>

        <!-- 5. Memory & data -->
        <button onclick="switchTab('memory')" id="side-nav-memory" class="w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5a3 3 0 1 0-5.997.125a4 4 0 0 0-2.526 5.77a4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
            <path d="M12 5a3 3 0 1 1 5.997.125a4 4 0 0 1 2.526 5.77a4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
            <path d="M15 13a4.5 4.5 0 0 1-3-4" />
            <path d="M17.999 5.125a3 3 0 0 1-.398 1.375" />
            <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
            <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
            <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
            <path d="M6 18a4 4 0 0 1-1.967-.516" />
            <path d="M18 18a4 4 0 0 0 1.967-.516" />
            <path d="M12 5v13" />
          </svg>
          <span>Memory &amp; data</span>
        </button>

        <!-- 6. Nudges (Daily Repetitive Tasks & 3x/Day Proactive Agent) -->
        <button onclick="switchTab('nudges')" id="side-nav-nudges" class="w-full h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer">
          <div class="flex items-center gap-2.5 min-w-0">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              <path d="M4 2C2.8 3.7 2 5.7 2 8" />
              <path d="M22 8c0-2.3-.8-4.3-2-6" />
            </svg>
            <span>Nudges</span>
          </div>
          <span id="badge-nudges-count" class="h-[16px] min-w-[16px] px-1.5 inline-flex items-center justify-center text-[10px] font-mono font-semibold text-[#ff477e] bg-[#ff477e]/10 rounded-md tabular-nums leading-none">0</span>
        </button>
      </nav>

      <!-- Compact Tasks Section: Flat, No Shadow, Grey Hover / Selected Theme -->
      <div class="flex-1 min-h-0 flex flex-col border-t border-zinc-100 mt-2 pt-2 px-2.5">
        <div class="px-1 pb-1.5 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="inline-flex items-center text-xs font-semibold text-zinc-500 leading-none">Tasks</span>
            <span id="sidebar-chat-threads-count" class="h-[12px] min-w-[12px] px-1 inline-flex items-center justify-center text-[10px] font-mono text-zinc-500 bg-zinc-100 rounded-full tabular-nums leading-none">1</span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onclick="toggleChatSearchBar()"
              title="Search tasks"
              class="w-[24px] h-[18px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 active:bg-zinc-200 transition-colors cursor-pointer"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="7"/>
                <path d="m20 20-3.5-3.5"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Collapsible Instant Thread Filter -->
        <div id="sidebar-chat-search-wrap" class="hidden px-0.5 pb-2 shrink-0">
          <input
            type="text"
            id="sidebar-chat-search-input"
            oninput="renderSidebarChatHistory()"
            placeholder="Search tasks..."
            class="w-full px-2.5 py-1 text-xs bg-zinc-50 text-zinc-900 placeholder-zinc-400 border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-400"
          />
        </div>

        <!-- Compact Scrollable Threads List -->
        <div id="sidebar-chat-history-list" class="flex-1 overflow-y-auto space-y-1 pr-0.5 pb-2">
          <div class="px-2 py-2 text-xs text-zinc-400">Loading chats...</div>
        </div>
      </div>
    </div>

    <!-- Bottom User Profile Card: Flat, No Shadow, Clean Hover -->
    <div class="p-2.5 border-t border-zinc-200/60 bg-[#FAF9F6] shrink-0">
      <div class="p-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 hover:bg-zinc-100 transition-colors flex items-center gap-2">
        <div class="w-7 h-7 rounded-full bg-zinc-200 text-zinc-700 font-semibold text-xs flex items-center justify-center shrink-0">
          AS
        </div>
        <div class="text-xs font-semibold text-zinc-900 truncate leading-tight">Ashutosh Singh</div>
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
          <span class="w-2 h-2 rounded-full bg-[#ff477e] shrink-0"></span>
          <span id="toast-text" class="truncate">Action completed.</span>
        </div>
        <button onclick="hideToast()" class="text-zinc-300 hover:text-white underline ml-3 shrink-0">Dismiss</button>
      </div>

      <!-- VIEW 1: CHAT INTERFACE (Grey Background #F4F4F5 Matching Grey Theme) -->
      <section id="view-chat" class="flex-1 flex flex-col min-h-0 relative bg-[#F4F4F5] overflow-hidden">
        <!-- Floating Glass Top Bar (Completely transparent overlay so chat messages are fully visible behind while scrolling, matching bottom form) -->
        <div id="chat-top-header-bar" class="absolute top-0 inset-x-0 z-30 px-3 sm:px-6 py-3 pointer-events-none bg-transparent flex items-center justify-between gap-2">
          <!-- Mobile & Tablet Sidebar Drawer Trigger + Active Thread Breadcrumb Capsule -->
          <div class="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 bg-white/80 backdrop-blur-md border border-zinc-200/90 rounded-full shadow-xs">
            <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden w-6 h-6 -ml-1 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 cursor-pointer">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <div class="flex items-center gap-2 min-w-0">
              <span id="header-active-title" class="text-xs sm:text-sm font-semibold text-zinc-900 truncate">New conversation</span>
            </div>
          </div>

          <!-- Action Buttons Capsule -->
          <div class="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button onclick="startNewChatSession()" class="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 bg-white/80 backdrop-blur-md border border-zinc-200/90 rounded-full shadow-xs whitespace-nowrap cursor-pointer hover:bg-white transition-colors">
              <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              <span class="hidden sm:inline">New</span>
            </button>
          </div>
        </div>

        <!-- Chat Messages Stream (Padded top & bottom so messages scroll freely behind both floating top and bottom glass bars) -->
        <div id="chat-messages-container" class="flex-1 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 pt-14 sm:pt-16 pb-44 sm:pb-36 space-y-4 sm:space-y-5 bg-[#F4F4F5]">
          <div id="chat-loading-spiral-wrapper" class="flex-1 min-h-[55vh] flex items-center justify-center p-6 select-none">
            <div class="w-9 h-9 rounded-full border-[3px] border-pink-200 border-t-[#ff477e] animate-spin"></div>
          </div>
        </div>

        <!-- Floating Chat Composer Dock (Floating Overlay with No Solid Opaque Background) -->
        <div id="chat-composer-wrapper" class="absolute bottom-0 inset-x-0 px-3 sm:px-6 pb-4 pt-1 pointer-events-none z-20 flex flex-col justify-end">
          <!-- Google AI Studio Style Floating Question Modal on Top of the Type Box -->
          <div id="ask-user-floating-dock" class="pointer-events-auto hidden w-[896px] max-w-full mx-auto mb-2.5 z-30 transition-all duration-200"></div>

          <!-- Attached Image / Audio / Video / Any File Preview Bar -->
          <div id="chat-image-preview-bar" class="pointer-events-auto hidden w-[896px] max-w-full mx-auto mb-2 px-3 py-2.5 rounded-2xl glass-card flex flex-col gap-2 shadow-md">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <img id="chat-image-preview-thumb" src="" alt="Attached preview" class="w-11 h-11 rounded-xl object-cover border border-zinc-200/80 shrink-0 bg-zinc-100" />
                <div id="chat-file-preview-badge" class="hidden w-11 h-11 rounded-xl border border-zinc-200/80 shrink-0 bg-zinc-900 text-white flex flex-col items-center justify-center font-bold text-[10px] tracking-wider uppercase select-none">
                  <span id="chat-file-preview-ext">FILE</span>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <div id="chat-image-preview-name" class="text-xs font-semibold text-zinc-900 truncate">document.jpg</div>
                    <span id="chat-file-preview-size" class="hidden text-[10px] font-medium text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded-md shrink-0"></span>
                  </div>
                  <div id="chat-image-preview-sub" class="text-[11px] text-zinc-500 truncate">Windface will read this attachment &amp; stage it in the sandbox if needed</div>
                </div>
              </div>
              <button
                type="button"
                onclick="clearChatImageAttachment()"
                class="px-2.5 py-1 text-xs font-semibold glass-btn text-zinc-700 hover:text-rose-600 rounded-lg shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
            <div id="chat-audio-preview-wrap" class="hidden w-full pt-0.5">
              <audio id="chat-audio-preview-player" controls preload="metadata" class="w-full h-8"></audio>
            </div>
          </div>

          <form
            id="chat-form"
            onsubmit="handleChatSubmit(event)"
            class="pointer-events-auto w-[896px] max-w-full mx-auto bg-white border border-zinc-200 rounded-[28px] shadow-[0_8px_30px_rgb(0,0,0,0.06)] focus-within:border-zinc-300 focus-within:shadow-[0_12px_40px_rgb(0,0,0,0.1)] px-4 pt-3.5 pb-3 transition-all duration-200 flex flex-col gap-2 relative"
          >
            <!-- Active Voice Recording Bar (shown when recording speech) -->
            <div id="chat-voice-recording-bar" class="hidden w-full items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-pink-50/90 border border-pink-200 text-xs font-medium text-pink-700 animate-in fade-in duration-150">
              <div class="flex items-center gap-2 min-w-0">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff477e] opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ff477e]"></span>
                </span>
                <span class="font-semibold text-zinc-900 truncate">Listening... speak your message</span>
                <span class="hidden sm:inline text-[11px] text-pink-600">· Click mic or send to finish</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <div class="flex items-center gap-0.5">
                  <span class="w-1 h-3 bg-[#ff477e] rounded-full animate-pulse"></span>
                  <span class="w-1 h-4 bg-[#ff477e] rounded-full animate-pulse delay-75"></span>
                  <span class="w-1 h-2 bg-[#ff477e] rounded-full animate-pulse delay-150"></span>
                  <span class="w-1 h-5 bg-[#ff477e] rounded-full animate-pulse"></span>
                </div>
                <button type="button" onclick="cancelVoiceRecording(event)" class="text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 cursor-pointer">Cancel</button>
              </div>
            </div>

            <!-- Top Textarea Area -->
            <div class="w-full min-w-0 flex items-start gap-2">
              <textarea
                id="chat-input"
                rows="1"
                placeholder="Ask Windface anything..."
                oninput="handleChatInputAutoResize(this)"
                onkeydown="handleChatInputKeydown(event)"
                class="w-full min-w-0 resize-none bg-transparent text-zinc-900 placeholder-zinc-400 text-[15px] leading-relaxed focus:outline-none p-0 max-h-44 overflow-y-auto break-words box-border whitespace-pre-wrap"
                autocomplete="off"
              ></textarea>
            </div>

            <!-- Bottom Action Controls Row -->
            <div class="w-full flex items-center justify-between gap-2 shrink-0">
              <!-- Left Action: + Icon Attachment Menu + Active Slash Nudge Indicator -->
              <div class="relative flex items-center gap-2 min-w-0">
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
                  accept="image/*,audio/*,video/*,.mp3,.mp4,.wav,.m4a,.ogg,.aac,.flac,.webm,.mov,.mkv"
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

                <!-- + Button (Crisp Solid Style with Stealth Indicator) -->
                <button
                  type="button"
                  id="chat-attach-btn"
                  onclick="toggleChatAttachMenu(event)"
                  title="Add files, use Nudges, or toggle Stealth Mode"
                  aria-label="Attach"
                  class="relative w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-700 hover:text-zinc-950 border border-zinc-200 shadow-sm active:scale-95 flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0 select-none"
                >
                  <svg id="chat-attach-icon" class="w-4 h-4 transition-transform duration-200 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  <!-- Stealth Mode Dot Badge on + Button -->
                  <span id="chat-attach-stealth-dot" class="hidden absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff477e] ring-2 ring-white"></span>
                </button>

                <!-- Active Stealth Mode Pill (Shown when Stealth Mode is ON) -->
                <div
                  id="chat-stealth-mode-pill"
                  class="hidden items-center gap-2 px-2.5 py-1 rounded-xl bg-white/95 hover:bg-white backdrop-blur-md border border-pink-200/90 shadow-2xs text-xs font-medium text-zinc-800 transition-all select-none"
                  title="Stealth Mode is active. Agent is ultra-cautious and strictly avoids risky tasks & deletions."
                >
                  <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span class="font-semibold text-zinc-900 whitespace-nowrap">Stealth Mode</span>
                  <span class="text-[10px] font-semibold text-[#ff477e] bg-pink-50 border border-pink-200/80 px-1.5 py-0.5 rounded-md leading-none whitespace-nowrap">Active</span>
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
                  <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  </svg>
                  <span class="font-semibold text-zinc-900 whitespace-nowrap">Voice</span>
                  <button
                    type="button"
                    onclick="toggleVoiceModeAudioResponse(event)"
                    id="chat-voice-mode-toggle-label"
                    class="text-[10px] font-semibold text-[#ff477e] bg-pink-50 border border-pink-200/80 px-1.5 py-0.5 rounded-md leading-none whitespace-nowrap cursor-pointer hover:bg-pink-100"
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
                  <span id="chat-slash-nudge-pill-label" class="font-mono font-semibold text-[#ff477e]">/nudge</span>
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
                      <span class="truncate">Upload or add any file</span>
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
                    <span class="truncate">Photos, audio &amp; video</span>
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
                    <div id="stealth-mode-toggle-track" class="w-8 h-4.5 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0">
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
                  class="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-700 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0 select-none"
                >
                  <svg id="chat-voice-icon" class="w-4 h-4 text-zinc-600 transition-colors pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
                  class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 19V5M5 12l7-7 7 7"/>
                  </svg>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      <!-- VIEW 2: CONTROL CENTER (WEBSITE LOGIN ACCESS & REVOKE - Pastel White Background) -->
      <section id="view-control" class="hidden flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-5 sm:space-y-6 bg-[#FAF9F6]">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-200/80">
          <div class="flex items-start gap-3">
            <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-0.5">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight" style="text-wrap: balance;">Control Center — Website Logins &amp; Auto-Login Credentials</h1>
              <p class="text-xs sm:text-sm text-zinc-500 mt-1">
                View and manage saved website credentials stored in Supabase for automatic re-login when sessions expire. Ephemeral OTPs and verification codes are never stored. Revoking access immediately logs out of the website and wipes both browser cookies and saved Supabase credentials.
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2.5 shrink-0 flex-wrap">
            <span id="control-sync-status" class="text-xs text-zinc-400 hidden sm:inline tabular-nums">Supabase sync active</span>
            <button type="button" onclick="openWebsiteLoginModal()" class="glass-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap cursor-pointer">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
              </svg>
              <span>Add Website Login</span>
            </button>
            <button id="btn-refresh-logins" onclick="loadWebsiteLogins(true, true)" class="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-800 rounded-xl whitespace-nowrap">
              <svg id="icon-refresh-logins" class="w-3.5 h-3.5 text-zinc-600 transition-transform" viewBox="0 0 24 24" fill="none">
                <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span id="text-refresh-logins">Refresh Logins</span>
            </button>
          </div>
        </div>

        <!-- Summary Metrics Row -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div class="glass-card p-4 sm:p-5 rounded-2xl">
            <div class="text-xs font-semibold text-zinc-500">Active Logged-In Websites</div>
            <div id="metric-active-logins" class="text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">0</div>
            <div class="text-xs text-zinc-500 mt-1">Live browser sessions active right now</div>
          </div>
          <div class="glass-card p-4 sm:p-5 rounded-2xl">
            <div class="text-xs font-semibold text-zinc-500">Saved Auto-Login Credentials</div>
            <div id="metric-saved-credentials" class="text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">0</div>
            <div class="text-xs text-zinc-500 mt-1">Stored in Supabase (Fixed IDs &amp; Passwords, zero OTPs)</div>
          </div>
          <div class="glass-card p-4 sm:p-5 rounded-2xl">
            <div class="text-xs font-semibold text-zinc-500">Total Auth &amp; Session Cookies</div>
            <div id="metric-total-cookies" class="text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">0</div>
            <div class="text-xs text-zinc-500 mt-1">Part of active website login sessions</div>
          </div>
        </div>

        <!-- Quick Domain Revoke Bar -->
        <form onsubmit="handleCustomDomainRevoke(event)" class="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div class="text-xs font-semibold text-zinc-800 shrink-0">Revoke Specific Website Domain:</div>
          <input
            type="text"
            id="custom-revoke-domain"
            placeholder="e.g. parivahan.gov.in, incometax.gov.in, blinkit.com, amazon.in"
            class="flex-1 min-w-0 px-3.5 py-2 text-sm bg-white/90 text-zinc-900 placeholder-zinc-400 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e] focus:ring-2 focus:ring-[#ff477e]/15"
          />
          <button type="submit" class="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 border border-red-700/80 rounded-xl shadow-xs hover:shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-all">
            Revoke Access
          </button>
        </form>

        <!-- Website Logins Table -->
        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[780px] text-left border-collapse">
              <thead>
                <tr class="bg-zinc-50/80 border-b border-zinc-200/80 text-xs font-semibold text-zinc-600">
                  <th class="py-3.5 px-4">Website / Service</th>
                  <th class="py-3.5 px-4">Domain</th>
                  <th class="py-3.5 px-4">Session &amp; Auto-Login State</th>
                  <th class="py-3.5 px-4">Stored Login Details (Supabase)</th>
                  <th class="py-3.5 px-4 text-right">Session Cookies</th>
                  <th class="py-3.5 px-4 text-right">Actions &amp; Access Control</th>
                </tr>
              </thead>
              <tbody id="logins-table-body" class="divide-y divide-zinc-200/70 text-sm text-zinc-900">
                <tr>
                  <td colspan="6" class="py-8 text-center text-zinc-500">Loading website logins...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ADD / EDIT WEBSITE LOGIN MODAL -->
        <div id="website-login-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45 backdrop-blur-xs">
          <div class="bg-white rounded-3xl border border-zinc-200/90 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div class="px-6 py-4 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-50/60">
              <div>
                <h3 id="website-login-modal-title" class="text-base font-bold text-zinc-900">Save Website Login Credentials</h3>
                <p class="text-xs text-zinc-500 mt-0.5">Stored in Supabase for automatic agent re-login when sessions expire.</p>
              </div>
              <button type="button" onclick="closeWebsiteLoginModal()" class="glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
            <form id="website-login-form" onsubmit="handleSaveWebsiteLogin(event)" class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Website Domain or URL *</label>
                  <input type="text" id="wl-domain" required placeholder="e.g. parivahan.gov.in" class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Website / Portal Name</label>
                  <input type="text" id="wl-site-name" placeholder="e.g. Parivahan Sewa Portal" class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Login Type</label>
                  <select id="wl-auth-method" onchange="handleLoginAuthMethodChange()" class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]">
                    <option value="password">Fixed Password Login (Email / Phone / Username + Password)</option>
                    <option value="otp_only">OTP / Verification Code Login (Save Identifier Only)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                  <input type="text" id="wl-category" placeholder="e.g. Government Portal, E-Commerce" class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Username / User ID</label>
                  <input type="text" id="wl-username" placeholder="Username / Citizen ID" class="w-full px-3 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Email Address</label>
                  <input type="email" id="wl-email" placeholder="user@example.com" class="w-full px-3 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Phone / Mobile</label>
                  <input type="text" id="wl-phone" placeholder="10-digit mobile" class="w-full px-3 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
              </div>

              <div id="wl-password-container">
                <label class="block text-xs font-semibold text-zinc-700 mb-1">Fixed Password (Never enter OTPs or temporary codes)</label>
                <div class="relative">
                  <input type="password" id="wl-password" placeholder="Enter fixed account password" class="w-full px-3.5 py-2 pr-20 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                  <button type="button" onclick="toggleModalPasswordVisibility()" id="wl-password-toggle-btn" class="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-semibold text-zinc-600 hover:text-zinc-900 rounded-lg bg-zinc-200/60">
                    Show
                  </button>
                </div>
                <p class="text-[11px] text-zinc-500 mt-1">Strict guardrail: 4–8 digit one-time codes (OTPs) are automatically rejected and never stored.</p>
              </div>

              <div id="wl-otp-notice" class="hidden p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-800">
                <strong>OTP-Based Login Selected:</strong> Only your fixed identifier (Phone, Email, or Username) will be stored in Supabase. When logged out, Windface will pre-fill your identifier and request the OTP code from you live.
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Login Page URL (Optional)</label>
                  <input type="text" id="wl-login-url" placeholder="https://..." class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-zinc-700 mb-1">Notes / Portal Hint (Optional)</label>
                  <input type="text" id="wl-notes" placeholder="e.g. Select Citizen Login tab" class="w-full px-3.5 py-2 text-sm bg-zinc-50/90 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
                </div>
              </div>

              <label class="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input type="checkbox" id="wl-auto-relogin" checked class="w-4 h-4 rounded accent-[#ff477e]" />
                <span class="text-xs font-medium text-zinc-700">Automatically sign back in using these credentials when the website session expires</span>
              </label>

              <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-200/80">
                <button type="button" onclick="closeWebsiteLoginModal()" class="glass-btn px-4 py-2 text-xs font-semibold text-zinc-700 rounded-xl">Cancel</button>
                <button type="submit" id="wl-save-btn" class="glass-btn-primary px-5 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer">Save to Supabase</button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <!-- VIEW 3: VAULT (AGENT-DRIVEN PERSONAL & OFFICIAL RECORDS IN SUPABASE - Pastel White Background) -->
      <section id="view-vault" class="hidden flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-5 sm:space-y-6 bg-[#FAF9F6]">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-200/80">
          <div class="flex items-start gap-3">
            <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-0.5">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight" style="text-wrap: balance;">Vault</h1>
              <p class="text-xs sm:text-sm text-zinc-500 mt-1">
                Official IDs, addresses, and personal information cards automatically organized by Windface and persisted in Database. Click any card to inspect its full details.
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <button onclick="loadVaultDocuments(true)" class="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-800 rounded-xl whitespace-nowrap">
              <svg class="w-3.5 h-3.5 text-zinc-600" viewBox="0 0 24 24" fill="none">
                <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>Sync Database</span>
            </button>
            <button onclick="openVaultModal()" class="glass-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-800 rounded-xl whitespace-nowrap cursor-pointer">
              <svg class="w-3.5 h-3.5 text-zinc-600" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
              </svg>
              <span>New Vault Card</span>
            </button>
          </div>
        </div>

        <!-- Category Filter Tabs -->
        <div class="flex items-center gap-2 p-1.5 bg-zinc-200/60 border border-zinc-200/90 rounded-2xl max-w-full overflow-x-auto shadow-2xs">
          <button onclick="setVaultFilter('all')" id="vault-filter-all" class="h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl bg-white text-zinc-950 shadow-xs border border-zinc-200/90 whitespace-nowrap transition-all cursor-pointer">
            All Cards
          </button>
          <button onclick="setVaultFilter('government_id')" id="vault-filter-government_id" class="h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-medium rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-white/70 active:bg-white/90 whitespace-nowrap transition-all cursor-pointer">
            Government IDs
          </button>
          <button onclick="setVaultFilter('address')" id="vault-filter-address" class="h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-medium rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-white/70 active:bg-white/90 whitespace-nowrap transition-all cursor-pointer">
            Addresses
          </button>
          <button onclick="setVaultFilter('personal_info')" id="vault-filter-personal_info" class="h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-medium rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-white/70 active:bg-white/90 whitespace-nowrap transition-all cursor-pointer">
            Personal Info
          </button>
          <button onclick="setVaultFilter('official_record')" id="vault-filter-official_record" class="h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-medium rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-white/70 active:bg-white/90 whitespace-nowrap transition-all cursor-pointer">
            Official Records
          </button>
        </div>

        <!-- Front-Page Vault Cards Grid -->
        <div id="vault-cards-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div class="col-span-full p-8 text-center text-sm text-zinc-500">Loading Vault cards from Database...</div>
        </div>
      </section>

      <!-- VIEW 4: INTEGRATIONS (COMPOSIO 50-APP INTEGRATION HUB - Pastel White Background) -->
      <section id="view-integrations" class="hidden flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-5 sm:space-y-6 bg-[#FAF9F6]">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-200/80">
          <div class="flex items-start gap-3">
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
              <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
            </div>
            <div class="mt-2.5">
              <div id="composio-kpi-connected" class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">0 / 100</div>
              <div class="text-[11px] text-zinc-400 mt-1 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Active OAuth &amp; API credentials</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-200/80 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">App Toolkits</span>
              <div class="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center shrink-0">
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
              <div class="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/60 flex items-center justify-center shrink-0">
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
                class="w-full px-4 py-2.5 text-sm bg-zinc-50/90 text-zinc-900 placeholder-zinc-400 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e] focus:ring-2 focus:ring-[#ff477e]/15"
              />
            </div>
          </div>

          <div id="integrations-category-tabs" class="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button onclick="setIntegrationCategory('all')" id="int-cat-all" class="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-zinc-800 text-white border border-zinc-700 shadow-xs whitespace-nowrap shrink-0">All (100)</button>
            <button onclick="setIntegrationCategory('connected')" id="int-cat-connected" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Connected</button>
            <button onclick="setIntegrationCategory('Google Workspace')" id="int-cat-Google Workspace" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Google Workspace</button>
            <button onclick="setIntegrationCategory('Developer')" id="int-cat-Developer" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Developer</button>
            <button onclick="setIntegrationCategory('Communication')" id="int-cat-Communication" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Communication</button>
            <button onclick="setIntegrationCategory('Productivity')" id="int-cat-Productivity" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Productivity</button>
            <button onclick="setIntegrationCategory('Project Mgmt')" id="int-cat-Project Mgmt" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Project Mgmt</button>
            <button onclick="setIntegrationCategory('CRM & Sales')" id="int-cat-CRM & Sales" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">CRM &amp; Sales</button>
            <button onclick="setIntegrationCategory('Media & Social')" id="int-cat-Media & Social" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Media &amp; Social</button>
            <button onclick="setIntegrationCategory('Finance & Commerce')" id="int-cat-Finance & Commerce" class="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0">Finance &amp; Commerce</button>
          </div>
        </div>

        <div id="integrations-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div class="p-8 text-center text-sm text-zinc-500">Loading integrations...</div>
        </div>
      </section>

      <!-- VIEW 5: MEMORY & DATA (SINGLE CONSTRAINED EDITABLE & DELETABLE AGENT MEMORY BOX - Pastel White Background) -->
      <section id="view-memory" class="hidden flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-5 sm:space-y-6 bg-[#FAF9F6]">
        <div class="max-w-3xl mx-auto space-y-5 sm:space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-200/80">
            <div class="flex items-start gap-3">
              <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-0.5">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <div>
                <h1 class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight" style="text-wrap: balance;">Agent Memory</h1>
                <p class="text-xs sm:text-sm text-zinc-500 mt-1">
                  Everything the Windface AI Agent remembers across sessions is constrained inside the single editable box below. Edit it directly or delete it completely at any time.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <button onclick="sendResetCommand()" class="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl whitespace-nowrap">
                <svg class="w-3.5 h-3.5 text-zinc-600" viewBox="0 0 24 24" fill="none">
                  <path d="M4 12C4 7.58172 7.58172 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.4183 16.4183 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>Reset Session</span>
              </button>
              <button onclick="loadMemoryContext(true)" class="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl whitespace-nowrap">
                <svg class="w-3.5 h-3.5 text-zinc-600" viewBox="0 0 24 24" fill="none">
                  <path d="M4 12C4 7.58 7.58 4 12 4C15.07 4 17.73 5.73 19.07 8.25M20 4V8.5H15.5M20 12C20 16.42 16.42 20 12 20C8.93 20 6.27 18.27 4.93 15.75M4 20V15.5H8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>Sync</span>
              </button>
            </div>
          </div>

          <!-- SINGLE CONSTRAINED AGENT MEMORY BOX -->
          <div class="bg-white rounded-3xl border border-zinc-200/90 shadow-xl shadow-zinc-200/50 p-5 sm:p-7 space-y-5 relative overflow-hidden transition-all">
            <!-- Subtle top accent gradient bar -->
            <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#ff477e] via-purple-500 to-indigo-500"></div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <h2 class="text-base font-bold text-zinc-900 tracking-tight">Memory</h2>
                  <span id="memory-sync-status" class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80">Synced</span>
                </div>
                <p id="memory-updated-meta" class="text-xs text-zinc-500 tabular-nums">
                  Loaded from Database · 0 lines
                </p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="memory-delete-btn"
                  onclick="clearAgentMemoryFromUi()"
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-red-200/80 bg-red-50/70 text-red-600 hover:bg-red-100 hover:text-red-700 transition-all cursor-pointer whitespace-nowrap"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                  <span>Delete All Memory</span>
                </button>
                <button
                  type="button"
                  id="memory-save-btn"
                  onclick="saveAgentMemoryFromUi()"
                  class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 active:bg-black border border-zinc-900 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap"
                >
                  <svg class="w-3.5 h-3.5 text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                    <polyline points="17 21 17 13 7 13 7 21"></polyline>
                    <polyline points="7 3 7 8 15 8"></polyline>
                  </svg>
                  <span>Save Memory</span>
                </button>
              </div>
            </div>

            <!-- Streamlined, Distraction-Free Directive Editor Shell -->
            <div class="rounded-2xl border border-zinc-200/90 bg-zinc-50/40 hover:bg-zinc-50/70 focus-within:bg-white focus-within:border-zinc-400 focus-within:ring-4 focus-within:ring-zinc-900/5 shadow-2xs transition-all overflow-hidden">
              <div class="relative">
                <textarea
                  id="agent-memory-editor"
                  rows="12"
                  oninput="handleMemoryEditorInput()"
                  placeholder="Agent memory is currently empty.&#10;&#10;Add standing preferences, login numbers, or permanent rules for Windface here (e.g.&#10;• Always check connected integrations before executing external actions&#10;• Use phone number 6206220795 for Flipkart and Blinkit logins&#10;• Prefer morning delivery slots&#10;• Default delivery address: Primary Home Vault card)..."
                  class="w-full p-4 sm:p-5 text-sm font-mono leading-relaxed bg-transparent text-zinc-900 placeholder-zinc-400 border-0 focus:outline-none resize-y min-h-[260px]"
                ></textarea>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-zinc-500 border-t border-zinc-100">
              <div class="flex items-center gap-2 font-mono text-[11px]">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span id="memory-char-counter" class="tabular-nums font-semibold text-zinc-700">0 characters · 0 lines</span>
              </div>
              <div class="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                <svg class="w-3.5 h-3.5 text-zinc-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                <span>Injected directly into Windface Agent context on every task</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 6: NUDGES (DAILY & WEEKLY NUDGES, NUDGE SCHEDULE & 3x/DAY PROACTIVE ENGINE) -->
      <section id="view-nudges" class="hidden flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="max-w-3xl mx-auto space-y-5">
          <!-- Simple Top Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-start gap-3">
              <button type="button" onclick="toggleMobileSidebar()" aria-label="Open Navigation Menu" class="lg:hidden glass-btn w-8 h-8 rounded-full flex items-center justify-center text-zinc-700 hover:text-zinc-900 shrink-0 mt-0.5 cursor-pointer">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7H20M4 12H16M4 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <div>
                <h1 class="text-lg sm:text-xl font-bold tracking-tight text-zinc-900">Nudges</h1>
                <p class="text-xs sm:text-sm text-zinc-500 mt-0.5">
                  Daily &amp; weekly tasks, fixed-time Nudge Schedules, and 3× daily proactive check-ins when you're idle.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onclick="startNewNudgeInChat()"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-700 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_16px_-3px_rgba(24,24,27,0.1)] transition-all duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                title="Use /nudge in Chat"
              >
                <span class="font-mono text-[#ff477e] font-semibold">/nudge</span>
              </button>
              <button
                type="button"
                onclick="openNudgeModal()"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_16px_-3px_rgba(24,24,27,0.1)] transition-all duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                <span>New Nudge</span>
              </button>
            </div>
          </div>

          <!-- DAILY & WEEKLY NUDGES LIST -->
          <div class="bg-white rounded-2xl border border-zinc-200/90 shadow-sm p-4 sm:p-5 space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-sm font-bold text-zinc-900">Daily &amp; Weekly Nudges</h2>
              <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100/80 backdrop-blur-md border border-zinc-200/60">
                <button onclick="setNudgesFilter('all')" id="nudge-filter-all" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/80 backdrop-blur-md text-zinc-900 shadow-sm transition-all cursor-pointer">All</button>
                <button onclick="setNudgesFilter('daily')" id="nudge-filter-daily" class="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer">Daily</button>
                <button onclick="setNudgesFilter('weekly')" id="nudge-filter-weekly" class="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer">Weekly</button>
                <button onclick="setNudgesFilter('active')" id="nudge-filter-active" class="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer">Active</button>
                <button onclick="setNudgesFilter('paused')" id="nudge-filter-paused" class="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer">Paused</button>
              </div>
            </div>

            <!-- Repetitive Tasks Container -->
            <div id="nudges-list-container" class="space-y-2.5">
            </div>

            <!-- Bottom "New nudge" row (starts /nudge in Chat) + Quick Presets -->
            <div class="pt-2.5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onclick="startNewNudgeInChat()"
                class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_16px_-3px_rgba(24,24,27,0.1)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                <span>New nudge</span>
                <span class="font-mono text-[11px] font-semibold text-[#ff477e] bg-white/80 border border-zinc-200/80 px-1.5 py-0.5 rounded-md">/nudge</span>
              </button>

              <div class="flex flex-wrap items-center gap-1.5">
                <button onclick="quickCreatePresetNudge('morning', 'Open Blinkit and check the current price and availability of Amul Taaza 500ml milk and daily essentials, and let me know if any discounts are live.', '08:30', 'Daily Routine', 'daily')" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer">
                  <span class="text-zinc-400">+</span>
                  <span class="font-mono font-semibold text-[#ff477e]">/morning</span>
                  <span class="text-zinc-500 font-normal">(08:30)</span>
                </button>
                <button onclick="quickCreatePresetNudge('weekly-irctc', 'Every Friday morning, check official IRCTC weekend train availability and active PNR status updates from my recent travel queries.', '10:00', 'Travel & IRCTC', 'weekly', [5])" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer">
                  <span class="text-zinc-400">+</span>
                  <span class="font-mono font-semibold text-[#ff477e]">/weekly-irctc</span>
                  <span class="text-zinc-500 font-normal">(Fri 10:00)</span>
                </button>
              </div>
            </div>
          </div>

          <!-- NUDGE SCHEDULE (LIST ONLY — CREATION HANDLED IN MODAL) -->
          <div class="bg-white rounded-2xl border border-zinc-200/90 shadow-sm p-4 sm:p-5 space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <h2 class="text-sm font-bold text-zinc-900">Nudge Schedule</h2>
                <span class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100/90 text-zinc-600 border border-zinc-200/80">Fixed Time · Expires When Done</span>
                <span id="kairos-active-count-pill" class="text-xs font-mono text-zinc-400">0 active</span>
              </div>
              <button
                type="button"
                onclick="openNudgeModal(null, 'one_time')"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_16px_-3px_rgba(24,24,27,0.1)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>Schedule Nudge</span>
              </button>
            </div>

            <!-- Active Nudge Schedule List -->
            <div id="kairos-active-list-container" class="space-y-2">
            </div>
          </div>

          <!-- COMPLETED NUDGE SCHEDULES (SEPARATE SECTION FOR COMPLETED FIXED-TIME TASKS) -->
          <div class="bg-white rounded-2xl border border-zinc-200/90 shadow-sm p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <h2 class="text-sm font-bold text-zinc-900">Completed Nudge Schedules</h2>
                <span class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80">Completed</span>
              </div>
              <span id="kairos-completed-count-pill" class="text-xs font-mono text-zinc-400">0 completed</span>
            </div>

            <div id="kairos-completed-list-container" class="space-y-2">
            </div>
          </div>

          <!-- PROACTIVE 3x/DAY ENGINE CARD (COMPACT & CLEAN) -->
          <div class="bg-white rounded-2xl border border-zinc-200/90 shadow-sm p-4 sm:p-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <h2 class="text-sm font-bold text-zinc-900">Proactive Check-Ins (3× Daily)</h2>
                  <span id="proactive-status-pill" class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80">Active · 3× Daily</span>
                </div>
                <p class="text-xs text-zinc-500">
                  When you're idle, Windface checks your Vault, Memory, Connected Apps &amp; Logins 3 times a day and messages you if something needs attention.
                </p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  onclick="triggerProactiveCheckNow('manual')"
                  id="nudges-trigger-proactive-btn"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-50/80 hover:bg-zinc-100/90 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <svg class="w-3.5 h-3.5 text-[#ff477e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  <span>Check now</span>
                </button>
                <button
                  onclick="toggleProactiveEngine()"
                  id="proactive-toggle-btn"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/55 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                >
                  Pause
                </button>
              </div>
            </div>

            <!-- 3 Daily Check-In Slots -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5" id="proactive-slots-grid">
            </div>

            <!-- Recent Proactive Messages Sent -->
            <div id="proactive-logs-list" class="space-y-2">
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>

  <!-- MODAL: CREATE / EDIT NUDGE -->
  <div id="nudge-modal" onclick="if(event.target===this) closeNudgeModal()" class="hidden fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
    <div class="bg-white/95 backdrop-blur-2xl border border-white/80 ring-1 ring-zinc-900/10 shadow-2xl rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
      <div class="flex items-center justify-between border-b border-zinc-200/80 pb-3">
        <h2 id="nudge-modal-title" class="text-base sm:text-lg font-bold text-zinc-900">New Nudge</h2>
        <button type="button" onclick="closeNudgeModal()" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-zinc-50/80 hover:bg-zinc-100/90 backdrop-blur-xl border border-zinc-200/80 ring-1 ring-inset ring-white/85 text-zinc-600 hover:text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.06)] transition-all cursor-pointer" aria-label="Close">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M6 6l12 12M6 18L18 6"/>
          </svg>
        </button>
      </div>
      <form onsubmit="handleSaveNudgeModal(event)" class="space-y-4">
        <input type="hidden" id="nudge-form-id" />
        <input type="hidden" id="nudge-form-type" value="recurring" />

        <!-- Mode Switcher: Daily/Weekly vs Nudge Schedule -->
        <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100/80 backdrop-blur-md border border-zinc-200/60">
          <button
            type="button"
            id="nudge-mode-tab-recurring"
            onclick="setNudgeModalType('recurring')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/80 backdrop-blur-md text-zinc-900 shadow-sm transition-all cursor-pointer"
          >
            Daily / Weekly Nudge
          </button>
          <button
            type="button"
            id="nudge-mode-tab-onetime"
            onclick="setNudgeModalType('one_time')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer"
          >
            Nudge Schedule (Fixed Time)
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Task Title</label>
          <input type="text" id="nudge-form-title" required placeholder="e.g. Check Blinkit Milk Price &amp; Discounts" class="w-full px-3.5 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-zinc-400" />
        </div>
        <div>
          <label id="nudge-form-instruction-label" class="block text-xs font-semibold text-zinc-700 mb-1">Instructions for Windface</label>
          <textarea id="nudge-form-instruction" rows="3" required placeholder="Describe the task you want Windface to perform..." class="w-full px-3.5 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-zinc-400"></textarea>
        </div>

        <!-- RECURRING CADENCE FIELDS -->
        <div id="nudge-recurring-fields" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-zinc-700 mb-1">Frequency</label>
              <select id="nudge-form-frequency" onchange="handleNudgeFrequencyChange()" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-zinc-400">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="3x_daily">3× A Day</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
              <input type="text" id="nudge-form-category" value="Daily Routine" placeholder="e.g. Shopping, Travel" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-zinc-400" />
            </div>
          </div>

          <!-- Interactive Time Chooser Button + Analog Clock Dial + Quick Time Pills -->
          <div class="p-3 rounded-xl bg-zinc-50/90 border border-zinc-200/80 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label class="block text-xs font-semibold text-zinc-800">Time of Day (IST)</label>
                <p class="text-[11px] text-zinc-500">Set any exact time on the interactive clock dial</p>
              </div>
              <div class="relative flex items-center gap-1.5">
                <input type="hidden" id="nudge-form-recurring-clock" value="09:00" />
                <button
                  type="button"
                  onclick="toggleNudgeRecurringClockPanel()"
                  class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200/90 shadow-2xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <svg class="w-4 h-4 text-[#ff477e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  <span id="nudge-form-recurring-clock-label" class="font-mono font-bold">09:00 AM</span>
                  <svg class="w-3.5 h-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              </div>
            </div>

            <!-- Interactive Analog Dial Clock Panel for Recurring Nudge -->
            <div id="nudge-recurring-clock-panel" class="hidden p-4 rounded-2xl bg-white border border-zinc-200/90 shadow-md space-y-3 select-none">
              <div id="nudge-rec-analog-clock-mount"></div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <input type="text" id="nudge-form-times" value="09:00" oninput="handleRecurringTimesManualInput(this.value)" placeholder="09:00 or 09:00, 14:00, 20:00" class="flex-1 min-w-[140px] px-3 py-1.5 text-xs font-mono bg-white text-zinc-900 border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-400" />
              <button type="button" onclick="applyModalRecurringClockTime('08:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">08:00</button>
              <button type="button" onclick="applyModalRecurringClockTime('08:30')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">08:30</button>
              <button type="button" onclick="applyModalRecurringClockTime('09:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">09:00</button>
              <button type="button" onclick="applyModalRecurringClockTime('14:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">14:00</button>
              <button type="button" onclick="applyModalRecurringClockTime('20:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">20:00</button>
              <button type="button" onclick="applyModalRecurringClockTime('21:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">21:00</button>
            </div>
          </div>

          <div id="nudge-weekly-days-wrap" class="hidden p-3 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2">
            <label class="block text-xs font-semibold text-zinc-700">Days of the week</label>
            <div class="flex flex-wrap items-center gap-1.5" id="nudge-weekly-days-buttons">
              <button type="button" data-day="0" onclick="toggleNudgeWeeklyDay(0)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Sun</button>
              <button type="button" data-day="1" onclick="toggleNudgeWeeklyDay(1)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-300 bg-zinc-200/70 text-zinc-900 cursor-pointer">Mon</button>
              <button type="button" data-day="2" onclick="toggleNudgeWeeklyDay(2)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Tue</button>
              <button type="button" data-day="3" onclick="toggleNudgeWeeklyDay(3)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Wed</button>
              <button type="button" data-day="4" onclick="toggleNudgeWeeklyDay(4)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Thu</button>
              <button type="button" data-day="5" onclick="toggleNudgeWeeklyDay(5)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Fri</button>
              <button type="button" data-day="6" onclick="toggleNudgeWeeklyDay(6)" class="nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-600 cursor-pointer">Sat</button>
            </div>
          </div>
        </div>

        <!-- ONE-TIME FIXED NUDGE SCHEDULE FIELDS (INTERACTIVE DATE & ANALOG CLOCK CHOOSER) -->
        <div id="nudge-onetime-fields" class="hidden p-3.5 rounded-xl bg-zinc-50/90 border border-zinc-200/80 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <label class="block text-xs font-semibold text-zinc-800">Choose Schedule Date &amp; Time</label>
              <p class="text-[11px] text-zinc-500">Pick a date on the calendar and set any exact time on the clock dial</p>
            </div>
          </div>

          <input type="hidden" id="nudge-form-date-picker" />
          <input type="hidden" id="nudge-form-time-picker" value="21:00" />

          <!-- Interactive Choose Date & Choose Time Buttons -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="relative">
              <button
                type="button"
                onclick="toggleNudgeOneTimeDatePanel()"
                class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-100 text-zinc-800 hover:text-zinc-950 border border-zinc-200/90 shadow-2xs transition-all duration-150 active:scale-[0.99] cursor-pointer"
              >
                <span class="inline-flex items-center gap-2">
                  <svg class="w-4 h-4 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  <span id="nudge-form-date-btn-label" class="font-bold">Choose Date</span>
                </span>
                <span class="text-[11px] font-mono text-zinc-500">Calendar ▾</span>
              </button>
            </div>

            <div class="relative">
              <button
                type="button"
                onclick="toggleNudgeOneTimeTimePanel()"
                class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-zinc-100 text-zinc-800 hover:text-zinc-950 border border-zinc-200/90 shadow-2xs transition-all duration-150 active:scale-[0.99] cursor-pointer"
              >
                <span class="inline-flex items-center gap-2">
                  <svg class="w-4 h-4 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  <span id="nudge-form-time-btn-label" class="font-mono font-bold">09:00 PM</span>
                </span>
                <span class="text-[11px] font-mono text-zinc-500">Clock ▾</span>
              </button>
            </div>
          </div>

          <!-- Inline Interactive Calendar Panel for One-Time Date -->
          <div id="nudge-onetime-date-panel" class="hidden p-3.5 rounded-2xl bg-white border border-zinc-200/90 shadow-md space-y-2.5 select-none">
            <div class="flex items-center justify-between">
              <button type="button" onclick="shiftNudgeCalendarMonth(-1)" class="w-7 h-7 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs cursor-pointer">‹</button>
              <span id="nudge-calendar-month-label" class="text-xs font-bold text-zinc-900">November 2026</span>
              <button type="button" onclick="shiftNudgeCalendarMonth(1)" class="w-7 h-7 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs cursor-pointer">›</button>
            </div>
            <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-400">
              <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
            </div>
            <div id="nudge-calendar-days-grid" class="grid grid-cols-7 gap-1 text-center"></div>
            <div class="flex items-center justify-between pt-1.5 border-t border-zinc-100">
              <div class="flex items-center gap-1">
                <button type="button" onclick="selectRelativeNudgeDate(0)" class="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">Today</button>
                <button type="button" onclick="selectRelativeNudgeDate(1)" class="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">Tomorrow</button>
                <button type="button" onclick="selectRelativeNudgeDate(7)" class="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer">+7 Days</button>
              </div>
              <button type="button" onclick="toggleNudgeOneTimeDatePanel(false)" class="px-3 py-1 rounded-lg text-xs font-semibold bg-[#ff477e] text-white hover:bg-[#e6396d] cursor-pointer">Done</button>
            </div>
          </div>

          <!-- Inline Interactive Analog Clock Panel for One-Time Time -->
          <div id="nudge-onetime-time-panel" class="hidden p-4 rounded-2xl bg-white border border-zinc-200/90 shadow-md space-y-3 select-none">
            <div id="nudge-one-analog-clock-mount"></div>
          </div>

          <!-- Quick Preset Date/Time Buttons -->
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-medium text-zinc-500">Quick pick:</span>
            <button type="button" onclick="applyModalQuickSchedulePreset('2 November at 9pm', '2026-11-02', '21:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">2 Nov · 9:00 PM</button>
            <button type="button" onclick="applyModalQuickSchedulePreset('15 November at 10am', '2026-11-15', '10:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">15 Nov · 10:00 AM</button>
            <button type="button" onclick="applyModalQuickSchedulePreset('5 December at 8pm', '2026-12-05', '20:00')" class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-white/75 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer">5 Dec · 8:00 PM</button>
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-zinc-600 mb-1">Scheduled Date &amp; Time Summary (or type naturally)</label>
            <input
              type="text"
              id="nudge-form-natural-schedule"
              placeholder="e.g. 2 November at 9pm"
              class="w-full px-3.5 py-2 text-xs sm:text-sm font-mono bg-white text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-zinc-400"
            />
            <input type="hidden" id="nudge-form-scheduled-at" />
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
          <button type="button" onclick="closeNudgeModal()" class="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-white/70 hover:bg-zinc-100 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/85 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.06)] transition-all duration-150 active:scale-[0.98] cursor-pointer">Cancel</button>
          <button type="submit" id="nudge-form-save-btn" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-50/90 hover:bg-zinc-100 active:bg-zinc-200/80 backdrop-blur-xl text-zinc-800 hover:text-zinc-950 border border-zinc-200/90 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(24,24,27,0.07)] transition-all duration-150 active:scale-[0.98] cursor-pointer">Save Nudge</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Mobile & Tablet Sidebar Backdrop Overlay -->
  <div id="mobile-sidebar-backdrop" onclick="closeMobileSidebar()" class="hidden fixed inset-0 z-40 bg-zinc-900/25 backdrop-blur-xs lg:hidden"></div>

  <!-- MODAL: VAULT CARD FULL DETAILS INSPECTOR (OPENED WHEN CLICKING A VAULT CARD) -->
  <div id="vault-detail-modal" onclick="if(event.target===this) closeVaultDetailModal()" class="hidden fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
    <div id="vault-detail-modal-body" class="bg-white border border-zinc-200/90 shadow-2xl rounded-3xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-8 space-y-6">
    </div>
  </div>

  <!-- MODAL: CREATE / EDIT VAULT CARD -->
  <div id="vault-modal" onclick="if(event.target===this) closeVaultModal()" class="hidden fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
    <div class="bg-white/95 backdrop-blur-xl border border-zinc-200 shadow-2xl rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-4">
      <div class="flex items-center justify-between border-b border-zinc-200/80 pb-3">
        <h2 id="vault-modal-title" class="text-base sm:text-lg font-bold text-zinc-900">Create Vault Card</h2>
        <button onclick="closeVaultModal()" class="glass-btn px-2.5 py-1 rounded-lg text-xs font-semibold text-zinc-600 hover:text-zinc-900">Close</button>
      </div>
      <form onsubmit="handleSaveVaultDoc(event)" class="space-y-3.5">
        <input type="hidden" id="vault-doc-id" />
        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Card Heading (Front Page Title)</label>
          <input type="text" id="vault-doc-title" required placeholder="e.g. Primary Home Delivery Address or Aadhaar Card" class="w-full px-3.5 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Front-Page Description</label>
          <textarea id="vault-doc-description" rows="2" required placeholder="Short summary shown on the front of the card..." class="w-full px-3.5 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]"></textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
            <select id="vault-doc-category" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]">
              <option value="government_id">Government ID</option>
              <option value="address">Address</option>
              <option value="personal_info">Personal Info</option>
              <option value="official_record">Official Record</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Record Type Label</label>
            <input type="text" id="vault-doc-type" required placeholder="e.g. Residential Address, Aadhaar Card, PAN" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Holder / Person Name (Optional)</label>
            <input type="text" id="vault-doc-holder" placeholder="Full Name" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Primary ID / PIN / Reference (Optional)</label>
            <input type="text" id="vault-doc-number" placeholder="e.g. 4829 7310 9482 or PIN 844101" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-[#ff477e]" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Issued By / Source (Optional)</label>
            <input type="text" id="vault-doc-issuer" placeholder="e.g. UIDAI / Verified Address" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-zinc-700 mb-1">Valid Until / Status</label>
            <input type="text" id="vault-doc-valid" placeholder="e.g. Lifetime or Active" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-[#ff477e]" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Structured Details (One "Key: Value" per line)</label>
          <textarea id="vault-doc-fields" rows="4" placeholder="Flat / House: 42 Station Road&#10;City: Hajipur&#10;State: Bihar&#10;PIN Code: 844101&#10;Phone: +91 9876543210" class="w-full px-3 py-2 text-xs font-mono bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]"></textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Additional Notes / Autofill Instructions (Optional)</label>
          <textarea id="vault-doc-notes" rows="2" placeholder="Optional notes or autofill guidance..." class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]"></textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-zinc-700 mb-1">Agent Autofill Permission</label>
          <select id="vault-doc-permission" class="w-full px-3 py-2 text-sm bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#ff477e]">
            <option value="allowed">Allow Agent Autofill Automatically</option>
            <option value="ask_first">Ask Confirmation Before Using</option>
            <option value="blocked">Blocked (Never Share with Agent)</option>
          </select>
        </div>
        <div class="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/80">
          <button type="button" onclick="closeVaultModal()" class="glass-btn px-4 py-2 text-xs font-semibold rounded-xl text-zinc-700">
            Cancel
          </button>
          <button type="submit" class="glass-btn-primary px-5 py-2 text-xs font-semibold text-white rounded-xl">
            Save Card to Database Vault
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: COMPOSIO OFFICIAL AUTH CONNECTION -->
  <div id="oauth-modal" onclick="if(event.target===this) closeOAuthModal()" class="hidden fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
    <div id="oauth-modal-body" class="bg-white border border-zinc-200 shadow-2xl rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-7 space-y-4 sm:space-y-5 transition-all">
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
                class="w-full px-3 py-2 text-xs font-mono bg-zinc-50 text-zinc-900 border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-[#ff477e]"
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
            <svg class="w-4 h-4 text-[#ff477e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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

  <!-- FULLSCREEN IMAGE LIGHTBOX MODAL -->
  <div
    id="image-viewer-modal"
    class="fixed inset-0 z-[70] hidden bg-zinc-950/90 backdrop-blur-md flex flex-col select-none"
    onclick="handleImageViewerBackdropClick(event)"
  >
    <div class="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-zinc-950/60 shrink-0" onclick="event.stopPropagation()">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-2 h-2 rounded-full bg-[#ff477e] shrink-0"></span>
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
    let vaultDocuments = [];
    let currentVaultFilter = 'all';
    let unmaskedVaultIds = new Set();
    let websiteLogins = [];
    let oauthIntegrations = [];
    let supabaseContext = { activeChatId: 0, users: [], messages: [] };
    let richEvents = [];
    let isTaskRunning = false;
    let lastRenderedChatSignature = '';
    var agentNudgesList = [];

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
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

    function switchTab(tab) {
      currentTab = tab;
      closeMobileSidebar();
      const tabs = ['chat', 'control', 'vault', 'integrations', 'memory', 'nudges'];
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
                ? 'w-full h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer'
                : 'w-full h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer';
          } else {
            sideBtn.className =
              t === tab
                ? 'w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-nav-active transition-colors whitespace-nowrap cursor-pointer'
                : 'w-full h-[40px] flex items-center justify-start gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium glass-nav-inactive transition-colors whitespace-nowrap cursor-pointer';
          }
        }
      }
      if (tab === 'control') loadWebsiteLogins(true);
      if (tab === 'vault') loadVaultDocuments();
      if (tab === 'integrations') {
        loadIntegrations(false, true);
        loadIntegrations(true, true);
      }
      if (tab === 'memory') loadMemoryContext();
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
      const lines = String(raw).split('\\n');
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
        if (currentList) {
          blocks.push({ type: 'ul', items: currentList });
          currentList = null;
        }
      }

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          flushParagraph();
          flushList();
          continue;
        }
        const listMatch = line.match(/^[-*•]\\s+(.*)/);
        if (listMatch) {
          flushParagraph();
          if (!currentList) currentList = [];
          currentList.push(listMatch[1]);
          continue;
        }
        const numListMatch = line.match(/^(\\d+)\\.\\s+(.*)/);
        if (numListMatch) {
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

        // 3. Restore link placeholders into sleek, interactive payment buttons or clean hyperlinks
        if (linkReplacements.length > 0) {
          s = s.replace(/___MD_LINK_TOKEN_(\\d+)___/g, function (_, idxStr) {
            const entry = linkReplacements[Number(idxStr)];
            if (!entry) return '';
            const rawUrl = entry.url;
            const safeUrl = escapeHtml(rawUrl);
            const safeLabel = escapeHtml(entry.label);
            const lowerUrl = rawUrl.toLowerCase();
            const lowerLabel = entry.label.toLowerCase();
            const isPayment =
              lowerUrl.includes('/pay?') ||
              lowerUrl.includes('upi:') ||
              lowerUrl.includes('app=') ||
              lowerLabel.includes('pay') ||
              lowerLabel.includes('upi');

            if (isPayment) {
              if (lowerUrl.includes('gpay') || lowerLabel.includes('google pay')) {
                return (
                  '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto min-w-[210px] inline-flex items-center justify-between gap-3 px-3.5 py-2 my-0.5 rounded-2xl bg-white/90 hover:bg-white backdrop-blur-md border border-zinc-200/90 hover:border-pink-300 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 group text-zinc-900 no-underline cursor-pointer select-none">' +
                  '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<div class="w-8 h-8 rounded-xl bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">' +
                  '<svg viewBox="0 0 24 24" class="w-4.5 h-4.5"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>' +
                  '</div>' +
                  '<div class="flex flex-col min-w-0 text-left">' +
                  '<span class="text-xs font-bold text-zinc-900 group-hover:text-black leading-tight truncate">' + safeLabel + '</span>' +
                  '<span class="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-600 leading-tight">Google Pay UPI</span>' +
                  '</div>' +
                  '</div>' +
                  '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ff477e] group-hover:translate-x-0.5 transition-transform shrink-0">Pay <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></span>' +
                  '</a>'
                );
              }
              if (lowerUrl.includes('phonepe') || lowerLabel.includes('phonepe')) {
                return (
                  '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto min-w-[210px] inline-flex items-center justify-between gap-3 px-3.5 py-2 my-0.5 rounded-2xl bg-white/90 hover:bg-white backdrop-blur-md border border-zinc-200/90 hover:border-pink-300 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 group text-zinc-900 no-underline cursor-pointer select-none">' +
                  '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<div class="w-8 h-8 rounded-xl bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">' +
                  '<svg viewBox="0 0 24 24" class="w-5 h-5 shrink-0" fill="#5f259f"><path d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"/></svg>' +
                  '</div>' +
                  '<div class="flex flex-col min-w-0 text-left">' +
                  '<span class="text-xs font-bold text-zinc-900 group-hover:text-black leading-tight truncate">' + safeLabel + '</span>' +
                  '<span class="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-600 leading-tight">PhonePe UPI</span>' +
                  '</div>' +
                  '</div>' +
                  '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ff477e] group-hover:translate-x-0.5 transition-transform shrink-0">Pay <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></span>' +
                  '</a>'
                );
              }
              if (lowerUrl.includes('paytm') || lowerLabel.includes('paytm')) {
                return (
                  '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto min-w-[210px] inline-flex items-center justify-between gap-3 px-3.5 py-2 my-0.5 rounded-2xl bg-white/90 hover:bg-white backdrop-blur-md border border-zinc-200/90 hover:border-pink-300 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 group text-zinc-900 no-underline cursor-pointer select-none">' +
                  '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<div class="w-8 h-8 rounded-xl bg-[#002970] shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">' +
                  '<svg viewBox="0 0 32 32" class="w-5.5 h-5.5"><text x="3" y="19" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="10" fill="#FFFFFF">Pay</text><text x="19" y="19" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="10" fill="#00BAF2">tm</text></svg>' +
                  '</div>' +
                  '<div class="flex flex-col min-w-0 text-left">' +
                  '<span class="text-xs font-bold text-zinc-900 group-hover:text-black leading-tight truncate">' + safeLabel + '</span>' +
                  '<span class="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-600 leading-tight">Paytm UPI &amp; Wallet</span>' +
                  '</div>' +
                  '</div>' +
                  '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ff477e] group-hover:translate-x-0.5 transition-transform shrink-0">Pay <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></span>' +
                  '</a>'
                );
              }
              return (
                '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto min-w-[210px] inline-flex items-center justify-between gap-3 px-3.5 py-2 my-0.5 rounded-2xl bg-white/90 hover:bg-white backdrop-blur-md border border-zinc-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 group text-zinc-900 no-underline cursor-pointer select-none">' +
                '<div class="flex items-center gap-2.5 min-w-0">' +
                '<div class="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">' +
                '<svg viewBox="0 0 32 32" class="w-4.5 h-4.5" fill="none"><path d="M15 7l7 9-7 9" stroke="#009746" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 7l7 9-7 9" stroke="#F47920" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '</div>' +
                '<div class="flex flex-col min-w-0 text-left">' +
                '<span class="text-xs font-bold text-zinc-900 group-hover:text-black leading-tight truncate">' + safeLabel + '</span>' +
                '<span class="text-[10px] font-medium text-emerald-600 leading-tight">Any UPI / BHIM App</span>' +
                '</div>' +
                '</div>' +
                '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 group-hover:text-[#ff477e] group-hover:translate-x-0.5 transition-transform shrink-0">Open <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></span>' +
                '</a>'
              );
            }

            return (
              '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#ff477e] hover:text-[#e6396d] underline decoration-[#ff477e]/30 hover:decoration-[#ff477e] transition-colors break-words">' +
              '<span>' + safeLabel + '</span>' +
              '<svg class="w-3 h-3 text-[#ff477e]/70 shrink-0 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
              '</a>'
            );
          });
        }

        // 4. Auto-linkify any standalone bare URLs so raw long URLs never spill into text unformatted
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
            '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-medium text-[#ff477e] hover:text-[#e6396d] underline decoration-[#ff477e]/30 hover:decoration-[#ff477e] transition-colors break-words">' +
            '<span>' + escapeHtml(displayUrl) + '</span>' +
            '<svg class="w-3 h-3 text-[#ff477e]/70 shrink-0 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
            '</a>'
          );
        });

        return s;
      }

      return blocks
        .map((b) => {
          if (b.type === 'ul') {
            const hasButtonLinks = b.items.some((it) =>
              /\\[([^\\]]+)\\]\\(((?:https?:\\/\\/|upi:)[^\\s)]+)\\)/.test(it)
            );
            return (
              '<ul class="' +
              (hasButtonLinks ? 'pl-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-2.5 max-w-xl' : 'space-y-1.5 my-2 pl-4 list-disc marker:text-[#ff477e]') +
              ' text-zinc-900">' +
              b.items
                .map((it) => {
                  const isBtn = /^\s*\\[([^\\]]+)\\]\\(((?:https?:\\/\\/|upi:)[^\\s)]+)\\)\s*$/.test(it);
                  return (
                    '<li class="' +
                    (isBtn
                      ? 'list-none m-0 p-0 flex min-w-0'
                      : 'leading-relaxed break-words') +
                    '">' +
                    inlineFormat(it) +
                    '</li>'
                  );
                })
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
              <form onsubmit="submitInlineRenameThread(event, \${Number(t.chatId)})" class="w-full h-[40px] px-2 rounded-xl bg-white border border-zinc-300 flex items-center gap-1.5 shadow-2xs">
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
              class="group relative w-full h-[40px] px-2.5 flex items-center justify-between gap-2 rounded-xl cursor-pointer transition-colors duration-140 select-none \${
                isMenuOpen
                  ? 'z-30 bg-zinc-200/90 text-zinc-950 font-semibold'
                  : isCurrent
                  ? 'z-10 bg-zinc-200 text-zinc-950 font-semibold'
                  : 'z-0 bg-transparent hover:bg-zinc-100 active:bg-zinc-200 text-zinc-600 hover:text-zinc-900 font-medium'
              }"
            >
              <div class="flex items-center gap-2 min-w-0 flex-1">
                \${
                  isRunningThread
                    ? '<span class="w-2 h-2 rounded-full bg-[#ff477e] animate-pulse shrink-0" title="Task running"></span>'
                    : t.pinned
                    ? '<svg class="w-3 h-3 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"/></svg>'
                    : ''
                }
                <span class="text-xs truncate leading-normal min-w-0 flex-1">
                  \${escapeHtml(naturalTitle)}
                </span>
              </div>

              <!-- 3-Dots Menu Trigger & Popover -->
              <div class="relative shrink-0 flex items-center">
                <button
                  type="button"
                  onclick="toggleThreadMenu(\${Number(t.chatId)}, event)"
                  title="More actions"
                  class="w-6 h-6 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/80 transition-colors cursor-pointer \${
                    isMenuOpen ? 'opacity-100 bg-zinc-300/70 text-zinc-900' : isCurrent ? 'opacity-70 group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="1"/>
                    <circle cx="12" cy="5" r="1"/>
                    <circle cx="12" cy="19" r="1"/>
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
            (Array.isArray(memSnap.richEvents) && memSnap.richEvents.length > 0) ||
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
              (Array.isArray(parsed.richEvents) && parsed.richEvents.length > 0) ||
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

    function renderChatSwitchLoadingSpiral() {
      const container = document.getElementById('chat-messages-container');
      if (!container) return;

      lastRenderedChatSignature = '';
      lastPatchedChatHtml = '';
      lastPatchedChatId = 0;

      container.innerHTML = \`
        <div id="chat-loading-spiral-wrapper" class="flex-1 min-h-[55vh] flex items-center justify-center p-6 select-none">
          <div class="w-9 h-9 rounded-full border-[3px] border-pink-200 border-t-[#ff477e] animate-spin"></div>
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

    async function startNewChatSession() {
      switchTab('chat');
      activeThreadMenuId = null;
      chatSwitchEpoch++;
      abortInFlightChatPoll();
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
        return 'bg-pink-50 text-[#ff477e] border-pink-200/90';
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
                      <span class="text-[11px] font-semibold text-[#ff477e] shrink-0">View Fullscreen ↗</span>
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
          userFile: null,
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
        let userFile = null;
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
          } else if (item.type === 'user_file' && (item.dataUrl || item.url || item.fileName || item.name)) {
            const rawName = String(item.fileName || item.name || 'attached-file');
            const ext = rawName.split('.').pop()?.toLowerCase() || '';
            let fType = String(item.fileType || '').toLowerCase();
            if (!fType) {
              if (ext === 'pdf') fType = 'pdf';
              else if (/^(?:mp3|wav|ogg|m4a|aac|flac|opus|wma)$/.test(ext)) fType = 'audio';
              else if (/^(?:mp4|webm|mov|mkv|avi|m4v)$/.test(ext)) fType = 'video';
              else if (/^(?:zip|tar|gz|rar|7z)$/.test(ext)) fType = 'archive';
              else if (/^(?:csv|xls|xlsx|tsv)$/.test(ext)) fType = 'sheet';
              else if (/^(?:doc|docx|txt|md|rtf|json|xml|yaml|yml|py|js|ts|html|css|sh|sql)$/.test(ext)) fType = 'doc';
              else fType = 'file';
            }
            const safeFallbackName =
              rawName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^_+/, '') || 'attached-file';
            const resolvedUrl = String(
              item.dataUrl ||
                item.url ||
                (typeof localAttachmentObjectUrls !== 'undefined' ? localAttachmentObjectUrls.get(rawName) || '' : '') ||
                '/api/uploads/' + encodeURIComponent(safeFallbackName)
            );
            userFile = {
              url: resolvedUrl,
              name: rawName,
              size: String(item.fileSize || item.size || ''),
              fileType: fType,
              mimeType: String(item.mimeType || ''),
            };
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
              resText.includes('Vault Auto-Lookup') || resText.includes('Skipped stale action');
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
          return { text: finishSummary, steps, richSteps, imageUrl, imageName, userFile, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
        }
        if (richSteps.length > 0) {
          return { text: '', steps, richSteps, imageUrl, imageName, userFile, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
        }
        return { text: combinedText, steps: [], richSteps: [], imageUrl, imageName, userFile, assistantImages, assistantFiles, assistantUpiCards, hasScreenshotTool, hasFinishTool, askUserPrompt };
      }

      return { text: '', steps: [], richSteps: [], imageUrl: '', imageName: '', userFile: null, assistantImages: [], assistantFiles: [], assistantUpiCards: [], hasScreenshotTool: false, hasFinishTool: false, askUserPrompt: null };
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
        const res = await fetch('/api/dashboard/chat/screenshot' + (targetChatId > 0 ? '?chatId=' + encodeURIComponent(targetChatId) : ''));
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
        };
        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
          <div class="w-full rounded-2xl bg-white/95 backdrop-blur-2xl border border-zinc-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] px-4 py-2.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-2 h-2 rounded-full bg-zinc-400 shrink-0"></span>
              <span class="text-xs font-medium text-zinc-700 truncate">\${escapeHtml(questionText)}</span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onclick="toggleMinimizeAskModal()"
                class="px-3 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200/90 text-zinc-700 border border-zinc-200/80 text-xs font-medium transition-colors cursor-pointer"
              >
                Reply
              </button>
              <button
                type="button"
                onclick="dismissAskModal()"
                title="Close"
                class="w-7 h-7 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 flex items-center justify-center cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M6 18L18 6"/></svg>
              </button>
            </div>
          </div>
        \`;
        return;
      }

      if (messagesContainer) {
        messagesContainer.style.paddingBottom = options.length > 2 ? '24rem' : '19rem';
      }

      const composed = getComposedAskModalAnswer();

      dock.innerHTML = \`
        <div class="w-full rounded-[28px] bg-white/95 backdrop-blur-2xl border border-zinc-200/80 shadow-[0_12px_40px_rgb(0,0,0,0.08)] p-4 sm:p-5 space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <!-- Question Header -->
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <div class="text-sm sm:text-[15px] font-semibold text-zinc-800 leading-snug break-words">
                \${escapeHtml(questionText)}
              </div>
              \${
                allowMultiple
                  ? \`<p class="text-xs text-zinc-400">You can pick more than one option</p>\`
                  : ''
              }
            </div>
            <div class="flex items-center gap-1 shrink-0">
              \${
                activeAskModalImageUrl
                  ? \`<button
                      type="button"
                      onclick="openImageLightbox('\${escapeHtml(activeAskModalImageUrl)}', '\${escapeHtml(contextTitle)}')"
                      class="px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
          <div class="space-y-2 max-h-[230px] overflow-y-auto pr-0.5">
            \${options
              .map((opt, oIdx) => {
                const optStr = String(opt || '').trim();
                const isSelected = activeAskModalSelectedOptions.includes(optStr);
                return \`
                  <button
                    type="button"
                    onclick="selectAskModalOption(\${oIdx})"
                    ondblclick="selectAndSubmitAskModalOption(\${oIdx})"
                    class="w-full group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer \${
                      isSelected
                        ? 'bg-zinc-100/90 border-zinc-300 text-zinc-900 shadow-2xs'
                        : 'bg-zinc-50/50 hover:bg-zinc-100/60 border-zinc-200/70 hover:border-zinc-200 text-zinc-700'
                    }"
                  >
                    <span class="w-5 h-5 \${
                      allowMultiple ? 'rounded-md' : 'rounded-full'
                    } border flex items-center justify-center shrink-0 transition-all \${
                      isSelected
                        ? 'bg-zinc-200/90 border-zinc-400/80 text-zinc-800'
                        : 'bg-white border-zinc-200 group-hover:border-zinc-300 text-zinc-400'
                    }">
                      \${
                        isSelected
                          ? \`<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>\`
                          : \`<span class="text-[11px] font-medium tabular-nums">\${oIdx + 1}</span>\`
                      }
                    </span>
                    <span class="text-xs sm:text-sm \${
                      isSelected ? 'font-semibold text-zinc-900' : 'font-medium text-zinc-700'
                    } break-words min-w-0">\${escapeHtml(optStr)}</span>
                  </button>
                \`;
              })
              .join('')}

            <!-- Write-in Custom Answer Row -->
            <div
              onclick="activateAskModalCustomRow()"
              class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border transition-all cursor-text \${
                activeAskModalCustomSelected
                  ? 'bg-zinc-100/70 border-zinc-300 shadow-2xs'
                  : 'bg-zinc-50/50 hover:bg-zinc-100/60 border-zinc-200/70 hover:border-zinc-200'
              }"
            >
              <span class="w-5 h-5 \${
                allowMultiple ? 'rounded-md' : 'rounded-full'
              } border flex items-center justify-center shrink-0 transition-all \${
                activeAskModalCustomSelected
                  ? 'bg-zinc-200/90 border-zinc-400/80 text-zinc-800'
                  : 'bg-white border-zinc-200 text-zinc-400'
              }">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </span>
              <input
                type="text"
                id="ask-modal-custom-input"
                value="\${escapeHtml(activeAskModalCustomText)}"
                onfocus="handleAskModalCustomFocus()"
                oninput="handleAskModalCustomInput(this)"
                onkeydown="handleAskModalCustomKeydown(event)"
                placeholder="\${escapeHtml(customPlaceholder)}"
                autocomplete="off"
                class="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none"
              />
              \${
                activeAskModalCustomText
                  ? \`<button
                      type="button"
                      onclick="clearAskModalCustomText(event)"
                      title="Clear"
                      class="w-5 h-5 rounded-full hover:bg-zinc-200/70 text-zinc-400 hover:text-zinc-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M6 18L18 6"/></svg>
                    </button>\`
                  : ''
              }
            </div>
          </div>

          <!-- Action Buttons Row -->
          <div class="flex items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              onclick="dismissAskModal()"
              class="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              Skip
            </button>
            <button
              type="button"
              id="ask-modal-submit-btn"
              onclick="submitAskModalResponse(event)"
              \${!composed ? 'disabled' : ''}
              class="px-4 py-1.5 rounded-full bg-zinc-200/90 hover:bg-zinc-300/90 disabled:bg-zinc-100 disabled:text-zinc-300 text-zinc-800 border border-zinc-300/60 disabled:border-transparent text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>Continue</span>
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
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

    var isChatSendInFlight = false;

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
          const optFileName = String(
            (optimisticUserPrompt.userFile && optimisticUserPrompt.userFile.name) ||
              optimisticUserPrompt.imageName ||
              ''
          ).trim();
          const optImgFp = getImageFingerprint(optimisticUserPrompt.imageUrl);
          const optCreatedMs = optimisticUserPrompt.created_at
            ? new Date(optimisticUserPrompt.created_at).getTime()
            : Date.now();
          const recentMessagesSlice = messages.slice(-8);
          const inMessages = recentMessagesSlice.some((m) => {
            if (!m || m.role !== 'user') return false;
            const mTime = m.created_at ? new Date(m.created_at).getTime() : 0;
            if (mTime > 0 && optCreatedMs > 0 && mTime < optCreatedMs - 15000) {
              return false;
            }
            const parsedM = parseMessageForChat(m.content);
            if (optimisticUserPrompt.userFile && optFileName) {
              return Boolean(
                parsedM.userFile &&
                  String(parsedM.userFile.name || '').trim() === optFileName
              );
            }
            if (optImgFp && getImageFingerprint(parsedM.imageUrl) === optImgFp) return true;
            if (optTxt && String(parsedM.text || '').trim() === optTxt) return true;
            return false;
          });
          const inQueued = latestQueuedTasks.some((q) => String(q || '').trim() === optTxt);
          const ageMs = Date.now() - optCreatedMs;
          const sendStillInFlight = typeof isChatSendInFlight !== 'undefined' && isChatSendInFlight;
          if (
            inMessages ||
            (!optimisticUserPrompt.userFile && inQueued) ||
            (!sendStillInFlight && ageMs > 8000 && !data.isRunning && !pendingUserMessage)
          ) {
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
            : 'Ask Windface a task, or attach/paste an image or ID document to save to Vault...';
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
          loadVaultDocuments(false);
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
      if (activePending && (activePending.text || activePending.imageUrl || activePending.imageDataUrl || activePending.userFile)) {
        const pendingTxt = String(activePending.text || '').trim();
        const pendingImgUrl = String(activePending.imageUrl || activePending.imageDataUrl || '');
        const pendingFileType = String(activePending.fileType || (activePending.userFile && activePending.userFile.fileType) || '');
        const isPendingNonImageFile = Boolean(pendingFileType && pendingFileType !== 'image') || Boolean(activePending.userFile);
        const pendingFileName = String(
          (activePending.userFile && activePending.userFile.name) || activePending.imageName || ''
        ).trim();
        const pendingCreatedMs = activePending.created_at
          ? new Date(activePending.created_at).getTime()
          : Date.now();
        const pendingImgFp = getImageFingerprint(pendingImgUrl || (activePending.userFile && activePending.userFile.url) || '');
        const recentRawSlice = rawList.slice(-8);
        const alreadyInRaw = recentRawSlice.some((r) => {
          if (!r || r.role !== 'user') return false;
          const rTime = r.created_at ? new Date(r.created_at).getTime() : 0;
          if (rTime > 0 && pendingCreatedMs > 0 && rTime < pendingCreatedMs - 15000) {
            return false;
          }
          const parsedR = parseMessageForChat(r.content, toolResultByCallId);
          if (isPendingNonImageFile && pendingFileName) {
            return Boolean(
              parsedR.userFile &&
                String(parsedR.userFile.name || '').trim() === pendingFileName
            );
          }
          if (pendingImgFp && getImageFingerprint(parsedR.imageUrl || (parsedR.userFile && parsedR.userFile.url) || '') === pendingImgFp) return true;
          if (pendingTxt && String(parsedR.text || '').trim() === pendingTxt) return true;
          return false;
        });
        if (!alreadyInRaw) {
          const pendingContent = [];
          if (activePending.text) {
            pendingContent.push({ type: 'text', text: activePending.text });
          }
          if (activePending.userFile) {
            pendingContent.push({
              type: 'user_file',
              dataUrl: activePending.userFile.url,
              fileName: activePending.userFile.name || 'Attached File',
              fileType: activePending.userFile.fileType || 'file',
              fileSize: activePending.userFile.size || '',
              mimeType: activePending.userFile.mimeType || '',
            });
          } else if (pendingImgUrl && isPendingNonImageFile) {
            pendingContent.push({
              type: 'user_file',
              dataUrl: pendingImgUrl,
              fileName: activePending.imageName || 'Attached File',
              fileType: pendingFileType || 'file',
              fileSize: activePending.fileSize || '',
              mimeType: activePending.mimeType || '',
            });
          } else if (pendingImgUrl) {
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
                !cleanReply.startsWith('[Vault Auto-Lookup') &&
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
          if (!parsedUser.text && !parsedUser.imageUrl && !parsedUser.userFile) continue;
          const cleanUserTxt = String(parsedUser.text || '').trim();
          const userImgFp = getImageFingerprint(parsedUser.imageUrl || (parsedUser.userFile && parsedUser.userFile.url) || '');

          // Flush any accumulated assistant turn before starting the new user turn
          finalizeUnifiedAssistantTurn(currentAssistantTurn, conversationTurns, true);
          currentAssistantTurn = null;

          const prevTurn = conversationTurns[conversationTurns.length - 1];
          if (
            prevTurn &&
            prevTurn.type === 'user' &&
            String(prevTurn.text || '').trim() === cleanUserTxt &&
            getImageFingerprint(prevTurn.imageUrl || (prevTurn.userFile && prevTurn.userFile.url) || '') === userImgFp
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
            userFile: parsedUser.userFile || null,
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
        events.length === 0 &&
        liveStepLogs.length === 0 &&
        !isRunning &&
        !optimisticUserPrompt
      ) {
        const emptyBlock = {
          key: 'empty-chat-placeholder',
          html: \`
            <div class="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
              <div class="text-sm font-medium text-zinc-500">No messages yet. Start a task below!</div>
            </div>
          \`,
        };
        emptyBlock.sig = fastStringHash(emptyBlock.html);
        patchChatContainerDom(container, [emptyBlock], activeChatId);
        return;
      }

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
                  ? 'border-[#ff477e] ring-2 ring-[#ff477e]/15'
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
                <span class="text-[11px] font-semibold text-[#ff477e] group-hover:underline">View</span>
                <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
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
                          <span class="w-2.5 h-2.5 rounded-full \${sIdx === stepsList.length - 1 ? 'bg-zinc-700' : 'bg-zinc-400'} ring-4 ring-[#F4F4F5] shrink-0 mt-1 -ml-[19px] z-10"></span>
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
                    <span class="font-semibold text-[#ff477e] group-hover:underline shrink-0 inline-flex items-center gap-1">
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
        if (!fObj || (!fObj.url && !fObj.name)) return '';
        const rawName = String(fObj.name || 'document.dat');
        const ext = rawName.split('.').pop()?.toUpperCase() || 'FILE';
        const fileType = String(fObj.fileType || '').toLowerCase();
        const resolvedUrl =
          fObj.url ||
          (typeof localAttachmentObjectUrls !== 'undefined' ? localAttachmentObjectUrls.get(rawName) || '' : '');
        const safeUrl = escapeHtml(resolvedUrl);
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
                \${
                  safeUrl
                    ? \`<div class="flex items-center gap-1.5 shrink-0">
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
                      </div>\`
                    : \`<span class="px-2.5 py-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 rounded-lg shrink-0">Staged in VM</span>\`
                }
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
                \${
                  safeUrl
                    ? \`<a
                        href="\${safeUrl}"
                        download="\${safeName}"
                        class="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors shrink-0"
                      >
                        Download
                      </a>\`
                    : \`<span class="px-2.5 py-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 rounded-lg shrink-0">Staged in VM</span>\`
                }
              </div>
              \${safeUrl ? \`<audio controls preload="metadata" class="w-full h-8 mt-1 rounded-lg" src="\${safeUrl}"></audio>\` : ''}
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
                \${
                  safeUrl
                    ? \`<a
                        href="\${safeUrl}"
                        download="\${safeName}"
                        class="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors shrink-0"
                      >
                        Download
                      </a>\`
                    : \`<span class="px-2.5 py-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 rounded-lg shrink-0">Staged in VM</span>\`
                }
              </div>
              \${safeUrl ? \`<video controls playsinline preload="metadata" class="w-full max-h-64 rounded-xl bg-black object-contain mt-1" src="\${safeUrl}"></video>\` : ''}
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
            \${
              safeUrl
                ? \`<a
                    href="\${safeUrl}"
                    download="\${safeName}"
                    title="Download file"
                    class="px-3 py-1 text-xs font-semibold text-zinc-800 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Download
                  </a>\`
                : \`<span class="px-2.5 py-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 rounded-lg shrink-0">Staged in VM</span>\`
            }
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
              <span class="text-xs font-bold text-[#ff477e] tabular-nums">\${ev.amount ? '₹' + escapeHtml(ev.amount) : 'UPI'}</span>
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
                class="text-xs font-medium text-[#ff477e]/70 hover:text-[#ff477e] transition-colors cursor-pointer"
              >
                Reply
              </button>
            </div>
          \`;
        }

        if (isAnswered) {
          return \`
            <div class="pt-1 flex items-center gap-2 flex-wrap">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff477e]/10 text-[#ff477e] border border-[#ff477e]/25 text-xs font-medium">
                <svg class="w-3.5 h-3.5 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span class="truncate max-w-xs sm:max-w-md">\${escapeHtml(cleanUserAnswer || 'Answered')}</span>
              </span>
              <button
                type="button"
                onclick='reopenAskModalForKey(\${JSON.stringify(cardId)})'
                class="text-xs font-medium text-[#ff477e]/70 hover:text-[#ff477e] transition-colors cursor-pointer"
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
                  ? 'bg-[#ff477e]/10 text-[#ff477e] border border-[#ff477e]/30'
                  : 'bg-[#ff477e] hover:bg-[#e6396d] text-white border border-[#ff477e] shadow-2xs'
              } text-xs font-semibold transition-all cursor-pointer"
            >
              <span class="w-1.5 h-1.5 rounded-full \${isCurrentlyOpen ? 'bg-[#ff477e]' : 'bg-white'} animate-pulse"></span>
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
              <div class="max-w-[78%] sm:max-w-md px-4 py-2.5 rounded-2xl rounded-tr-xs bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs space-y-2 relative">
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
                          <span class="text-[#ff477e] font-semibold shrink-0">Fullscreen ↗</span>
                        </div>
                      </div>\`
                    : ''
                }
                \${turn.userFile ? \`<div class="w-full text-left">\${renderSingleFileCard(turn.userFile)}</div>\` : ''}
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
                <span class="w-2 h-2 rounded-full bg-[#ff477e] animate-pulse shrink-0"></span>
                <span class="truncate max-w-[260px] sm:max-w-md font-semibold text-zinc-900">\${escapeHtml(currentActiveStep)}</span>
                <span class="text-zinc-400 text-xs tabular-nums shrink-0">(\${combinedLiveSteps.length})</span>
              </div>
              <span class="text-[11px] font-semibold text-[#ff477e] shrink-0">View →</span>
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
                  <span class="font-semibold text-[#ff477e] group-hover:underline shrink-0">Click for Fullscreen ↗</span>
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
    const localAttachmentObjectUrls = new Map();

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

    function formatHumanFileSize(bytes) {
      const b = Number(bytes || 0);
      if (!b || b <= 0) return '';
      if (b < 1024) return b + ' B';
      if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
      return (b / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function detectClientAttachmentCategory(file) {
      const name = String(file?.name || '').toLowerCase();
      const ext = name.includes('.') ? name.split('.').pop() || '' : '';
      const mime = String(file?.type || '').toLowerCase();
      if (mime.startsWith('image/') || /^(png|jpg|jpeg|webp|gif|bmp|svg|avif)$/.test(ext)) {
        return { fileType: 'image', ext: ext || 'img', mimeType: mime || 'image/jpeg' };
      }
      if (mime.startsWith('audio/') || /^(mp3|wav|ogg|m4a|aac|flac|opus|wma|amr)$/.test(ext)) {
        return {
          fileType: 'audio',
          ext: ext || 'mp3',
          mimeType: mime || (ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg'),
        };
      }
      if (mime.startsWith('video/') || /^(mp4|webm|mov|mkv|avi|m4v)$/.test(ext)) {
        return {
          fileType: 'video',
          ext: ext || 'mp4',
          mimeType: mime || (ext === 'mov' ? 'video/quicktime' : 'video/mp4'),
        };
      }
      if (mime === 'application/pdf' || ext === 'pdf') {
        return { fileType: 'pdf', ext: 'pdf', mimeType: 'application/pdf' };
      }
      if (mime.includes('csv') || mime.includes('spreadsheet') || mime.includes('excel') || /^(csv|xls|xlsx|tsv)$/.test(ext)) {
        return { fileType: 'sheet', ext: ext || 'csv', mimeType: mime || 'text/csv' };
      }
      if (mime.includes('zip') || mime.includes('tar') || mime.includes('compressed') || /^(zip|tar|gz|tgz|rar|7z)$/.test(ext)) {
        return { fileType: 'archive', ext: ext || 'zip', mimeType: mime || 'application/zip' };
      }
      if (
        mime.startsWith('text/') ||
        mime.includes('json') ||
        mime.includes('word') ||
        mime.includes('document') ||
        /^(txt|md|json|doc|docx|rtf|xml|yaml|yml|html|css|js|ts|tsx|jsx|py|sh|sql|log|ini|conf)$/.test(ext)
      ) {
        return { fileType: 'doc', ext: ext || 'doc', mimeType: mime || 'text/plain' };
      }
      return { fileType: 'file', ext: ext || 'file', mimeType: mime || 'application/octet-stream' };
    }

    function readGenericFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
    }

    function readTextPreviewIfApplicable(file, fileType, mimeType) {
      return new Promise((resolve) => {
        const name = String(file?.name || '').toLowerCase();
        const isTextLike =
          (fileType === 'doc' || fileType === 'sheet') &&
          (mimeType.startsWith('text/') ||
            mimeType.includes('json') ||
            mimeType.includes('xml') ||
            mimeType.includes('csv') ||
            /\.(txt|md|csv|tsv|json|xml|yaml|yml|html|css|js|ts|tsx|jsx|py|sh|sql|log|ini|conf)$/i.test(name));
        if (!isTextLike || file.size > 5 * 1024 * 1024) {
          resolve('');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const txt = typeof reader.result === 'string' ? reader.result.slice(0, 24000) : '';
          resolve(txt);
        };
        reader.onerror = () => resolve('');
        reader.readAsText(file);
      });
    }

    function extractVideoPreviewFrameDataUrl(file) {
      return new Promise((resolve) => {
        try {
          const url = URL.createObjectURL(file);
          const video = document.createElement('video');
          let settled = false;
          const finish = (dataUrl) => {
            if (settled) return;
            settled = true;
            try {
              URL.revokeObjectURL(url);
            } catch {}
            resolve(dataUrl || '');
          };
          const timer = setTimeout(() => finish(''), 4000);
          video.preload = 'metadata';
          video.muted = true;
          video.playsInline = true;
          video.onloadeddata = () => {
            try {
              video.currentTime = Math.min(0.5, (video.duration || 1) * 0.25);
            } catch {
              clearTimeout(timer);
              finish('');
            }
          };
          video.onseeked = () => {
            try {
              clearTimeout(timer);
              const w = Math.min(video.videoWidth || 640, 800);
              const h = Math.round(((video.videoHeight || 360) * w) / (video.videoWidth || 640));
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(video, 0, 0, w, h);
                finish(canvas.toDataURL('image/jpeg', 0.78));
                return;
              }
            } catch {}
            finish('');
          };
          video.onerror = () => {
            clearTimeout(timer);
            finish('');
          };
          video.src = url;
        } catch {
          resolve('');
        }
      });
    }

    async function attachChatAnyFile(file) {
      if (!file) return;
      const maxBytes = 100 * 1024 * 1024; // 100 MB limit
      if (file.size > maxBytes) {
        showToast('File is too large (' + formatHumanFileSize(file.size) + '). Please attach files under 100 MB.');
        return;
      }
      const { fileType, ext, mimeType } = detectClientAttachmentCategory(file);
      const humanSize = formatHumanFileSize(file.size);

      try {
        let blobObjectUrl = '';
        try {
          blobObjectUrl = URL.createObjectURL(file);
          if (file.name) {
            localAttachmentObjectUrls.set(file.name, blobObjectUrl);
          }
        } catch {}

        let attachmentObj = null;
        if (fileType === 'image') {
          const processed = await compressImageFileToDataUrl(file);
          attachmentObj = {
            dataUrl: processed.dataUrl,
            blobUrl: blobObjectUrl || processed.dataUrl,
            mimeType: processed.mimeType || 'image/jpeg',
            name: processed.name || file.name || 'shared-image.jpg',
            fileType: 'image',
            size: humanSize,
            ext: ext.toUpperCase(),
          };
        } else {
          const [rawDataUrl, textPreview, previewImageDataUrl] = await Promise.all([
            readGenericFileAsDataUrl(file),
            readTextPreviewIfApplicable(file, fileType, mimeType),
            fileType === 'video' ? extractVideoPreviewFrameDataUrl(file) : Promise.resolve(''),
          ]);
          const safeFileName = file.name || 'attached-file.' + ext;
          if (blobObjectUrl) {
            localAttachmentObjectUrls.set(safeFileName, blobObjectUrl);
          }
          attachmentObj = {
            dataUrl: rawDataUrl,
            blobUrl: blobObjectUrl || rawDataUrl,
            mimeType,
            name: safeFileName,
            fileType,
            size: humanSize,
            ext: ext.toUpperCase().slice(0, 5),
            textPreview: textPreview || undefined,
            previewImageDataUrl: previewImageDataUrl || undefined,
          };
        }

        pendingChatImageAttachment = attachmentObj;

        const bar = document.getElementById('chat-image-preview-bar');
        const thumb = document.getElementById('chat-image-preview-thumb');
        const badge = document.getElementById('chat-file-preview-badge');
        const extEl = document.getElementById('chat-file-preview-ext');
        const nameEl = document.getElementById('chat-image-preview-name');
        const sizeEl = document.getElementById('chat-file-preview-size');
        const subEl = document.getElementById('chat-image-preview-sub');
        const audioWrap = document.getElementById('chat-audio-preview-wrap');
        const audioPlayer = document.getElementById('chat-audio-preview-player');

        if (nameEl) nameEl.textContent = attachmentObj.name;
        if (sizeEl) {
          if (attachmentObj.size) {
            sizeEl.textContent = attachmentObj.size;
            sizeEl.classList.remove('hidden');
          } else {
            sizeEl.classList.add('hidden');
          }
        }

        if (attachmentObj.fileType === 'image') {
          if (thumb) {
            thumb.src = attachmentObj.dataUrl;
            thumb.classList.remove('hidden');
          }
          if (badge) badge.classList.add('hidden');
          if (audioWrap) audioWrap.classList.add('hidden');
          if (subEl) subEl.textContent = 'Windface will read this image & auto-save any ID or document details to Vault';
        } else if (attachmentObj.fileType === 'video' && attachmentObj.previewImageDataUrl) {
          if (thumb) {
            thumb.src = attachmentObj.previewImageDataUrl;
            thumb.classList.remove('hidden');
          }
          if (badge) badge.classList.add('hidden');
          if (audioWrap) audioWrap.classList.add('hidden');
          if (subEl) subEl.textContent = 'Video attached · Windface will inspect & stage it in /home/user/uploads/';
        } else {
          if (thumb) {
            thumb.src = '';
            thumb.classList.add('hidden');
          }
          if (badge) {
            badge.classList.remove('hidden');
            badge.className =
              'w-11 h-11 rounded-xl border shrink-0 flex flex-col items-center justify-center font-bold text-[10px] tracking-wider uppercase select-none ' +
              (attachmentObj.fileType === 'audio'
                ? 'bg-pink-50 text-[#ff477e] border-pink-200'
                : attachmentObj.fileType === 'video'
                ? 'bg-purple-50 text-purple-600 border-purple-200'
                : attachmentObj.fileType === 'pdf'
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : attachmentObj.fileType === 'sheet'
                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                : 'bg-zinc-900 text-white border-zinc-800');
          }
          if (extEl) extEl.textContent = attachmentObj.ext || 'FILE';
          if (attachmentObj.fileType === 'audio') {
            if (audioWrap && audioPlayer) {
              audioPlayer.src = attachmentObj.blobUrl || attachmentObj.dataUrl;
              audioWrap.classList.remove('hidden');
            }
            if (subEl) subEl.textContent = 'Audio attached · Ready to send & stage in /home/user/uploads/';
          } else {
            if (audioWrap) audioWrap.classList.add('hidden');
            if (subEl) {
              subEl.textContent =
                attachmentObj.fileType === 'pdf'
                  ? 'PDF document attached · Ready to inspect & stage in /home/user/uploads/'
                  : 'File attached · Ready to inspect & stage in /home/user/uploads/';
            }
          }
        }

        if (bar) bar.classList.remove('hidden');
        const chatInput = document.getElementById('chat-input');
        if (chatInput) chatInput.focus();
      } catch (err) {
        showToast('Failed to load file attachment.');
      }
    }

    async function attachChatImageFile(file) {
      return attachChatAnyFile(file);
    }

    function handleChatImageSelected(event) {
      const file = event?.target?.files?.[0];
      if (file) {
        attachChatAnyFile(file);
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
          ? 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-pink-100 text-[#ff477e] uppercase tracking-wider'
          : 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-500 uppercase tracking-wider';
      }
      if (track) {
        track.className = active
          ? 'w-8 h-4.5 rounded-full bg-[#ff477e] flex items-center p-0.5 transition-colors shrink-0'
          : 'w-8 h-4.5 rounded-full bg-zinc-200 flex items-center p-0.5 transition-colors shrink-0';
      }
      if (thumb) {
        thumb.className = active
          ? 'w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-3.5'
          : 'w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 translate-x-0';
      }
      if (iconWrap) {
        iconWrap.className = active
          ? 'w-7 h-7 rounded-lg bg-pink-50 text-[#ff477e] border border-pink-200/80 flex items-center justify-center shrink-0 transition-colors'
          : 'w-7 h-7 rounded-lg bg-zinc-100 text-zinc-500 border border-zinc-200/60 flex items-center justify-center shrink-0 transition-colors';
      }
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
          voiceBtn.className = 'w-8 h-8 rounded-full bg-red-500 hover:bg-red-600 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-md shrink-0 select-none animate-pulse';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-white pointer-events-none';
        } else if (active) {
          voiceBtn.className = 'w-8 h-8 rounded-full bg-pink-100 hover:bg-pink-200 active:scale-95 text-[#ff477e] flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0 select-none border border-pink-200/80';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-[#ff477e] pointer-events-none';
        } else {
          voiceBtn.className = 'w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-700 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0 select-none';
          if (voiceIcon) voiceIcon.className = 'w-4 h-4 text-zinc-600 transition-colors pointer-events-none';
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
      attachChatAnyFile(file);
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
      const audioWrap = document.getElementById('chat-audio-preview-wrap');
      if (audioWrap) audioWrap.classList.add('hidden');
      const audioPlayer = document.getElementById('chat-audio-preview-player');
      if (audioPlayer) {
        try {
          audioPlayer.pause();
          audioPlayer.removeAttribute('src');
        } catch {}
      }
    }

    document.addEventListener('paste', (e) => {
      const chatView = document.getElementById('view-chat');
      if (!chatView || chatView.classList.contains('hidden')) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            attachChatAnyFile(file);
            showToast('Attached ' + (file.name || 'file') + ' from clipboard.');
            break;
          }
        }
      }
    });

    document.addEventListener('dragover', (e) => {
      const chatView = document.getElementById('view-chat');
      if (!chatView || chatView.classList.contains('hidden')) return;
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
      }
    });

    document.addEventListener('drop', (e) => {
      const chatView = document.getElementById('view-chat');
      if (!chatView || chatView.classList.contains('hidden')) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        e.preventDefault();
        attachChatAnyFile(file);
        showToast('Attached ' + file.name);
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
        btn.className = 'w-8 h-8 rounded-full bg-zinc-900 hover:bg-black active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0';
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
        btn.className = 'w-8 h-8 rounded-full bg-zinc-900 hover:bg-black active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0';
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

      const isAttachedImage = !attachedImage || !attachedImage.fileType || attachedImage.fileType === 'image';
      const displayPromptText =
        text ||
        (attachedImage
          ? isAttachedImage
            ? 'Please inspect this image I shared. Read all visible details, and if it is a document, ID card, address proof, or official record, save the details to my Vault.'
            : attachedImage.fileType === 'audio'
            ? 'I attached an audio file (' + (attachedImage.name || 'audio.mp3') + '). Please inspect or process this audio file and help me with it.'
            : attachedImage.fileType === 'video'
            ? 'I attached a video file (' + (attachedImage.name || 'video.mp4') + '). Please inspect or process this video file and help me with it.'
            : 'I attached a file (' + (attachedImage.name || 'attached-file') + '). Please inspect its contents and help me with it.'
          : '');

      const isBotSystemCommand = /^[/](?:stop|reset)\\b/i.test(text);
      if (!isBotSystemCommand) {
        optimisticUserPrompt = {
          text: displayPromptText,
          imageUrl: attachedImage && isAttachedImage ? attachedImage.dataUrl : '',
          imageName: attachedImage ? attachedImage.name : '',
          userFile:
            attachedImage && !isAttachedImage
              ? {
                  url: attachedImage.blobUrl || attachedImage.dataUrl,
                  name: attachedImage.name || 'Attached File',
                  size: attachedImage.size || '',
                  fileType: attachedImage.fileType || 'file',
                  mimeType: attachedImage.mimeType || '',
                }
              : null,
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

      window.isChatSendInFlight = true;
      isChatSendInFlight = true;
      try {
        const payload = {
          text,
          chatId: activeChatId > 0 ? activeChatId : undefined,
          nudgeMode: isNudgeSubmission,
          stealthMode: isStealthModeEnabled(),
        };
        if (attachedImage) {
          payload.imageDataUrl = attachedImage.dataUrl;
          payload.imageMimeType = attachedImage.mimeType;
          payload.imageName = attachedImage.name;
          payload.fileType = attachedImage.fileType || 'image';
          payload.fileSize = attachedImage.size || '';
          if (attachedImage.textPreview) {
            payload.textPreview = attachedImage.textPreview;
          }
          if (attachedImage.previewImageDataUrl) {
            payload.previewImageDataUrl = attachedImage.previewImageDataUrl;
          }
        }
        const res = await fetch('/api/dashboard/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || 'Upload failed (' + res.status + ')');
        }
        const data = await res.json();
        if (data.chatId) {
          activeChatId = Number(data.chatId);
        }
        if (data.fileUrl && attachedImage && attachedImage.name) {
          localAttachmentObjectUrls.set(attachedImage.name, data.fileUrl);
          if (optimisticUserPrompt && optimisticUserPrompt.userFile) {
            optimisticUserPrompt.userFile.url = data.fileUrl;
          }
        }
        if (isNudgeSubmission) {
          showToast('Saved to Nudges & running daily repetitive task!');
          loadNudgesData(false);
        } else if (data.message && isBotSystemCommand) {
          showToast(data.message);
        }
        isChatSendInFlight = false;
        window.isChatSendInFlight = false;
        await pollChatState(activeChatId, false);
        if (attachedImage) {
          setTimeout(() => loadVaultDocuments(false), 3500);
        }
      } catch (err) {
        isChatSendInFlight = false;
        window.isChatSendInFlight = false;
        optimisticUserPrompt = null;
        showToast(err && err.message ? err.message : 'Failed to send message.');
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

    async function loadWebsiteLogins(forceInspect, showFeedback = false) {
      if (Object.keys(revokingDomainStates).length > 0 && !showFeedback) {
        return;
      }
      const myGeneration = loginStateGeneration;
      const iconEl = document.getElementById('icon-refresh-logins');
      const textEl = document.getElementById('text-refresh-logins');
      const syncStatusEl = document.getElementById('control-sync-status');

      if (showFeedback) {
        if (iconEl) iconEl.classList.add('animate-spin');
        if (textEl) textEl.textContent = 'Syncing...';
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
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          syncStatusEl.textContent = 'Synced ' + timeStr;
        }
        if (showFeedback) {
          const activeCount = websiteLogins.filter((l) => l.loginStatus === 'logged_in').length;
          showToast('Synced browser sessions (' + activeCount + ' active website login' + (activeCount === 1 ? '' : 's') + ').');
        }
      } catch (err) {
        console.warn('Error loading logins:', err);
      } finally {
        if (forceInspect) isSyncingLogins = false;
        if (showFeedback) {
          if (iconEl) iconEl.classList.remove('animate-spin');
          if (textEl) textEl.textContent = 'Refresh Logins';
        }
      }
    }

    const unmaskedLoginPasswords = new Set();

    function toggleRevealLoginPassword(domain) {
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

    function openWebsiteLoginModal(domain) {
      const modal = document.getElementById('website-login-modal');
      const titleEl = document.getElementById('website-login-modal-title');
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

      if (passwordInput) passwordInput.type = 'password';
      if (toggleBtn) toggleBtn.textContent = 'Show';

      if (existing) {
        if (titleEl) titleEl.textContent = 'Edit Website Login — ' + (existing.siteName || existing.domain);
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
        if (titleEl) titleEl.textContent = 'Add Website Login Credentials';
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
        showToast('4–8 digit numeric OTP codes are not allowed in the password field. Switch to OTP Login if this site uses OTPs.');
        return;
      }

      const saveBtn = document.getElementById('wl-save-btn');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
      }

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
        renderWebsiteLogins();
        closeWebsiteLoginModal();
        showToast(data.message || 'Saved website credentials to Supabase');
      } catch (err) {
        showToast(err.message || 'Could not save website credentials');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save to Supabase';
        }
      }
    }

    function renderWebsiteLogins() {
      const tbody = document.getElementById('logins-table-body');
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

      if (!tbody) return;
      if (websiteLogins.length === 0) {
        tbody.innerHTML = \`
          <tr>
            <td colspan="6" class="py-10 text-center text-sm text-zinc-500">
              No website logins or saved auto-login credentials yet. Log in via Windface or click <strong>Add Website Login</strong> above.
            </td>
          </tr>
        \`;
        return;
      }

      tbody.innerHTML = websiteLogins
        .map((item) => {
          const revokingState = revokingDomainStates[item.domain];
          const recentRevoke = recentlyRevokedDomains[item.domain];
          const isJustRevoked = Boolean(recentRevoke && Date.now() - recentRevoke.at < 20000);
          const isLoggedIn = item.loginStatus === 'logged_in' && !revokingState;
          const isLoggedOutWithSavedCreds = item.loginStatus === 'logged_out' && !revokingState;
          const hasStoredDetails = Boolean(item.username || item.email || item.phone || item.hasPassword || item.password);

          let statusCellHtml = '';
          if (revokingState) {
            statusCellHtml = \`
              <div class="inline-flex items-center gap-1.5 text-amber-600 font-semibold">
                <svg class="w-3.5 h-3.5 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="2.5"></circle>
                  <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"></path>
                </svg>
                <span>\${escapeHtml(revokingState.stageText)}</span>
              </div>
            \`;
          } else if (isLoggedIn) {
            statusCellHtml = \`
              <div class="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Active Login Session</span>
              </div>
              \${
                item.hasPassword
                  ? '<div class="text-[11px] text-emerald-700 font-medium mt-0.5">Auto-Login Password Saved in Supabase</div>'
                  : hasStoredDetails
                  ? '<div class="text-[11px] text-zinc-500 font-medium mt-0.5">OTP Pre-Fill Identifier Saved (No OTP Stored)</div>'
                  : ''
              }
            \`;
          } else if (isLoggedOutWithSavedCreds) {
            statusCellHtml = \`
              <div class="inline-flex items-center gap-1.5 text-indigo-600 font-semibold">
                <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
                <span>Session Expired · Auto-Login Ready</span>
              </div>
              <div class="text-[11px] text-zinc-500 mt-0.5">
                \${item.hasPassword ? 'Agent will auto-fill saved password on next visit' : 'Agent will pre-fill identifier before asking OTP'}
              </div>
            \`;
          } else if (isJustRevoked) {
            statusCellHtml = \`
              <div class="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.42 0l-3.25-3.25a1 1 0 011.42-1.42l2.54 2.54 6.54-6.54a1 1 0 011.42 0z" clip-rule="evenodd" />
                </svg>
                <span>Revoked · Session &amp; Supabase Wiped</span>
              </div>
            \`;
          } else {
            statusCellHtml = \`<span class="text-zinc-400 font-semibold">Revoked · Logged Out</span>\`;
          }

          let accountDetailsHtml = '';
          if (revokingState) {
            accountDetailsHtml = \`
              <div class="font-semibold text-amber-700 tabular-nums">\${escapeHtml(revokingState.detailText)}</div>
              <div class="text-[11px] text-zinc-400 mt-0.5">Wiping browser cookies &amp; stored Supabase credentials...</div>
            \`;
          } else if (!isLoggedIn && !isLoggedOutWithSavedCreds && isJustRevoked) {
            accountDetailsHtml = \`
              <div class="font-semibold text-zinc-900 tabular-nums">Logged out · Cookies &amp; saved credentials deleted</div>
              <div class="text-[11px] text-emerald-600 mt-0.5">Verified clean at \${new Date(recentRevoke.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
            \`;
          } else {
            const credBadges = [];
            if (item.username) {
              credBadges.push(\`
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-800 text-[11px] font-medium border border-zinc-200/80">
                  <span class="text-zinc-500">User/ID:</span>
                  <span class="font-semibold tabular-nums">\${escapeHtml(item.username)}</span>
                </span>
              \`);
            }
            if (item.email) {
              credBadges.push(\`
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-800 text-[11px] font-medium border border-zinc-200/80">
                  <span class="text-zinc-500">Email:</span>
                  <span class="font-semibold tabular-nums">\${escapeHtml(item.email)}</span>
                </span>
              \`);
            }
            if (item.phone) {
              credBadges.push(\`
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-800 text-[11px] font-medium border border-zinc-200/80">
                  <span class="text-zinc-500">Phone:</span>
                  <span class="font-semibold tabular-nums">\${escapeHtml(item.phone)}</span>
                </span>
              \`);
            }
            if (item.hasPassword && item.password) {
              const isRevealed = unmaskedLoginPasswords.has(item.domain);
              const maskedPass = '••••••••' + (item.password.length > 2 ? item.password.slice(-2) : '');
              credBadges.push(\`
                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-50/90 text-zinc-900 text-[11px] font-medium border border-rose-200/80">
                  <span class="text-rose-600 font-semibold">Password:</span>
                  <span class="font-mono font-semibold tabular-nums">\${isRevealed ? escapeHtml(item.password) : escapeHtml(maskedPass)}</span>
                  <button type="button" onclick="toggleRevealLoginPassword('\${escapeHtml(item.domain)}')" class="text-[10px] font-bold text-[#ff477e] hover:underline ml-0.5 cursor-pointer">
                    \${isRevealed ? 'Hide' : 'Show'}
                  </button>
                </span>
              \`);
            } else if (item.authMethod === 'otp_only' && hasStoredDetails) {
              credBadges.push(\`
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200/80">
                  OTP Login (OTPs Never Stored)
                </span>
              \`);
            }

            accountDetailsHtml = \`
              <div class="font-semibold text-zinc-900 tabular-nums">\${escapeHtml(item.accountHint)}</div>
              \${
                credBadges.length > 0
                  ? \`<div class="flex flex-wrap items-center gap-1.5 mt-1.5">\${credBadges.join('')}</div>\`
                  : ''
              }
              \${
                item.notes
                  ? \`<div class="text-[11px] text-zinc-500 mt-1">Note: \${escapeHtml(item.notes)}</div>\`
                  : ''
              }
              \${
                item.authCookies && item.authCookies.length > 0
                  ? \`<div class="text-[11px] text-zinc-400 mt-0.5 tabular-nums">Auth keys: \${escapeHtml(item.authCookies.join(', '))}</div>\`
                  : ''
              }
            \`;
          }

          let actionCellHtml = '';
          if (revokingState) {
            actionCellHtml = \`
              <button disabled class="px-3.5 py-1.5 text-xs font-semibold glass-btn text-zinc-600 rounded-xl whitespace-nowrap inline-flex items-center gap-1.5 opacity-80 cursor-wait">
                <svg class="w-3.5 h-3.5 animate-spin text-[#ff477e]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="2.5"></circle>
                  <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"></path>
                </svg>
                Revoking...
              </button>
            \`;
          } else if (isLoggedIn || isLoggedOutWithSavedCreds) {
            actionCellHtml = \`
              <div class="inline-flex items-center justify-end gap-2">
                <button type="button" onclick="openWebsiteLoginModal('\${escapeHtml(item.domain)}')" class="glass-btn px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl whitespace-nowrap cursor-pointer">
                  \${hasStoredDetails ? 'View / Edit' : 'Save Login'}
                </button>
                <button type="button" onclick="revokeLoginAccess('\${escapeHtml(item.domain)}')" class="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 border border-red-700/80 rounded-xl shadow-xs hover:shadow-sm whitespace-nowrap cursor-pointer transition-all">
                  Revoke Access
                </button>
              </div>
            \`;
          } else {
            actionCellHtml = \`
              <div class="inline-flex items-center justify-end gap-2">
                <button type="button" onclick="openWebsiteLoginModal('\${escapeHtml(item.domain)}')" class="glass-btn px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:text-zinc-900 rounded-lg whitespace-nowrap cursor-pointer">
                  Re-Add Login
                </button>
                <button type="button" onclick="dismissRevokedLogin('\${escapeHtml(item.domain)}')" class="glass-btn px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:text-zinc-900 rounded-lg whitespace-nowrap cursor-pointer">
                  Dismiss
                </button>
              </div>
            \`;
          }

          return \`
            <tr class="hover:bg-zinc-50/80 transition-colors">
              <td class="py-3.5 px-4 font-semibold text-zinc-900 align-top">
                \${escapeHtml(item.siteName)}
                <div class="text-xs font-normal text-zinc-500">\${escapeHtml(item.category)}</div>
              </td>
              <td class="py-3.5 px-4 tabular-nums text-xs text-zinc-700 align-top">\${escapeHtml(item.domain)}</td>
              <td class="py-3.5 px-4 text-xs align-top">
                \${statusCellHtml}
              </td>
              <td class="py-3.5 px-4 text-xs text-zinc-700 align-top">
                \${accountDetailsHtml}
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums text-xs font-medium text-zinc-700 align-top">
                \${revokingState ? 'Clearing...' : isLoggedIn ? \`\${item.cookieCount} cookies \${item.hasLocalStorage ? '· LocalStorage' : ''}\` : '0 cookies · Session Idle'}
              </td>
              <td class="py-3.5 px-4 text-right align-top">
                \${actionCellHtml}
              </td>
            </tr>
          \`;
        })
        .join('');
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
            : 'Deleting saved Supabase credentials & session tokens for ' + domain + '...',
      };
      renderWebsiteLogins();

      const stageTimer = setTimeout(() => {
        if (revokingDomainStates[domain]) {
          revokingDomainStates[domain] = {
            stageText: 'Wiping Browser & Supabase...',
            detailText: 'Clearing LocalStorage, IndexedDB & saved auto-login record...',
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
            existingItem.accountHint = 'Logged out · Session & saved credentials revoked';
          }
          renderWebsiteLogins();
          if (syncStatusEl) {
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            syncStatusEl.textContent = 'Synced ' + timeStr;
          }
          showToast(data.message || 'Revoked access & wiped saved credentials for ' + domain);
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

    // 3. VAULT (AGENT-DRIVEN CARDS STORED IN SUPABASE)
    let activeVaultDetailId = null;

    const VAULT_CATEGORY_LABELS = {
      government_id: 'Government ID',
      address: 'Address',
      personal_info: 'Personal Info',
      financial: 'Financial & Tax',
      official_record: 'Official Record',
      important: 'Important Record',
    };

    async function loadVaultDocuments(syncRemote = false) {
      try {
        const res = await fetch('/api/dashboard/vault' + (syncRemote ? '?sync=true' : ''));
        if (!res.ok) return;
        const data = await res.json();
        vaultDocuments = Array.isArray(data.vault) ? data.vault : [];
        const badgeEl = document.getElementById('badge-vault-count');
        if (badgeEl) badgeEl.textContent = String(vaultDocuments.length);
        renderVaultDocuments();
        if (activeVaultDetailId) {
          const stillExists = vaultDocuments.find((d) => d.id === activeVaultDetailId);
          if (stillExists) {
            renderVaultDetailModalContent(stillExists);
          } else {
            closeVaultDetailModal();
          }
        }
        if (syncRemote) {
          showToast('Synced Vault cards with Database (' + vaultDocuments.length + ' stored).');
        }
      } catch (err) {
        console.warn('Error loading vault:', err);
      }
    }

    function setVaultFilter(category) {
      currentVaultFilter = category;
      const cats = ['all', 'government_id', 'address', 'personal_info', 'official_record'];
      for (const c of cats) {
        const btn = document.getElementById('vault-filter-' + c);
        if (btn) {
          btn.className =
            c === category
              ? 'h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl bg-white text-zinc-950 shadow-xs border border-zinc-200/90 whitespace-nowrap transition-all cursor-pointer'
              : 'h-9 px-4 sm:px-5 flex items-center justify-center text-xs sm:text-sm font-medium rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-white/70 active:bg-white/90 whitespace-nowrap transition-all cursor-pointer';
        }
      }
      renderVaultDocuments();
    }

    function maskIdentifier(val, id) {
      if (unmaskedVaultIds.has(id)) return val;
      const str = String(val || '');
      if (str.length <= 4) return str;
      return '•••• •••• ' + str.slice(-4);
    }

    function toggleRevealVaultDoc(id, ev) {
      if (ev) ev.stopPropagation();
      if (unmaskedVaultIds.has(id)) unmaskedVaultIds.delete(id);
      else unmaskedVaultIds.add(id);
      renderVaultDocuments();
      if (activeVaultDetailId === id) {
        const doc = vaultDocuments.find((d) => d.id === id);
        if (doc) renderVaultDetailModalContent(doc);
      }
    }

    function copyVaultFieldValue(val, label, ev) {
      if (ev) ev.stopPropagation();
      try {
        navigator.clipboard.writeText(String(val || ''));
        showToast('Copied ' + (label || 'value') + ' to clipboard.');
      } catch {
        showToast('Could not copy to clipboard.');
      }
    }

    function countVaultCardDetails(doc) {
      let count = 0;
      if (doc.holderName) count++;
      if (doc.identifierNumber) count++;
      if (doc.issuedBy) count++;
      if (doc.fields && typeof doc.fields === 'object') {
        count += Object.keys(doc.fields).length;
      }
      return Math.max(1, count);
    }

    function getVaultCategoryIconSvg(category) {
      if (category === 'government_id') {
        return '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>';
      }
      if (category === 'address') {
        return '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
      }
      if (category === 'personal_info') {
        return '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
      }
      return '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>';
    }

    function renderVaultDocuments() {
      const grid = document.getElementById('vault-cards-grid');
      if (!grid) return;

      const filtered =
        currentVaultFilter === 'all'
          ? vaultDocuments
          : vaultDocuments.filter((d) => d.category === currentVaultFilter);

      if (filtered.length === 0) {
        grid.innerHTML = \`
          <div class="col-span-full p-8 sm:p-10 rounded-2xl glass-card text-center max-w-2xl mx-auto space-y-3">
            <div class="w-11 h-11 rounded-2xl bg-[#ff477e]/10 border border-[#ff477e]/25 text-[#ff477e] flex items-center justify-center mx-auto">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <rect x="4" y="6" width="16" height="14" rx="3" stroke="currentColor" stroke-width="1.8"/>
                <path d="M8 6V5C8 3.89543 8.89543 3 10 3H14C15.1046 3 16 3.89543 16 5V6" stroke="currentColor" stroke-width="1.8"/>
                <circle cx="12" cy="13" r="2" stroke="currentColor" stroke-width="1.8"/>
              </svg>
            </div>
            <div class="text-base font-bold text-zinc-900">
              \${currentVaultFilter === 'all' ? 'Your Vault is empty' : 'No Vault cards in this category'}
            </div>
            <p class="text-xs sm:text-sm text-zinc-500 leading-relaxed max-w-lg mx-auto">
              Whenever you share official or important personal details in Chat — such as a government ID (Aadhaar, PAN, Passport, Driving Licence), delivery address, or billing profile — Windface automatically creates a card here and stores it in Database.
            </p>
            <div class="pt-1 flex items-center justify-center gap-2.5">
              <button onclick="switchTab('chat')" class="px-4 py-2 text-xs font-semibold glass-btn text-zinc-800 rounded-xl">
                Tell Windface in Chat
              </button>
              <button onclick="openVaultModal()" class="px-4 py-2 text-xs font-semibold glass-btn-primary text-white rounded-xl">
                Create Vault Card
              </button>
            </div>
          </div>
        \`;
        return;
      }

      grid.innerHTML = filtered
        .map((doc) => {
          const heading = doc.heading || doc.title || 'Vault Card';
          const description =
            doc.description ||
            doc.notes ||
            (doc.docType + (doc.holderName ? ' · ' + doc.holderName : ''));
          const catLabel = VAULT_CATEGORY_LABELS[doc.category] || 'Personal Info';
          const perm = doc.agentPermission || 'allowed';
          const permLabel =
            perm === 'allowed'
              ? 'Auto-Fill Allowed'
              : perm === 'ask_first'
              ? 'Ask First'
              : 'Blocked';
          const detailsCount = countVaultCardDetails(doc);
          const dateLabel = doc.updatedAt
            ? new Date(doc.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })
            : 'Saved';
          const iconSvg = getVaultCategoryIconSvg(doc.category);
          const hasIdentifier = Boolean(doc.identifierNumber);

          return \`
            <div
              onclick="openVaultDetailModal('\${escapeHtml(doc.id)}')"
              role="button"
              tabindex="0"
              onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openVaultDetailModal('\${escapeHtml(doc.id)}');}"
              class="group relative p-5 sm:p-6 rounded-2xl bg-white border border-zinc-200/90 hover:border-zinc-300 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4 text-left"
            >
              <div class="space-y-3">
                <!-- Top Badge & Status Row -->
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0 text-zinc-600 group-hover:bg-zinc-200/80 transition-colors">
                      \${iconSvg}
                    </span>
                    <span class="text-xs font-semibold text-zinc-500 uppercase tracking-wider truncate">
                      \${escapeHtml(doc.docType || catLabel)}
                    </span>
                  </div>
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 \${
                    perm === 'allowed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                      : perm === 'ask_first'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                      : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                  }">
                    <span class="w-1.5 h-1.5 rounded-full \${
                      perm === 'allowed' ? 'bg-emerald-500' : perm === 'ask_first' ? 'bg-amber-500' : 'bg-zinc-400'
                    }"></span>
                    \${permLabel}
                  </span>
                </div>

                <!-- Title & Description -->
                <div>
                  <h3 class="text-base font-bold text-zinc-900 group-hover:text-black tracking-tight leading-snug">
                    \${escapeHtml(heading)}
                  </h3>
                  <p class="text-xs text-zinc-500 leading-relaxed line-clamp-2 mt-1">
                    \${escapeHtml(description)}
                  </p>
                </div>

                <!-- Structured Value Preview (if present) -->
                \${
                  hasIdentifier
                    ? \`
                      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50/80 border border-zinc-100/90 text-xs">
                        <span class="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Number / Ref</span>
                        <span class="font-mono font-semibold text-zinc-800 tabular-nums">
                          \${escapeHtml(maskIdentifier(doc.identifierNumber, doc.id))}
                        </span>
                      </div>
                    \`
                    : ''
                }
              </div>

              <!-- Footer Row -->
              <div class="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs">
                <span class="text-zinc-400 tabular-nums truncate">
                  \${detailsCount} \${detailsCount === 1 ? 'detail' : 'details'} · Updated \${escapeHtml(dateLabel)}
                </span>
                <span class="inline-flex items-center gap-1 font-semibold text-xs text-zinc-700 group-hover:text-zinc-950 transition-colors shrink-0">
                  <span>View Details</span>
                  <svg class="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </span>
              </div>
            </div>
          \`;
        })
        .join('');
    }

    function openVaultDetailModal(id) {
      const doc = vaultDocuments.find((d) => d.id === id);
      if (!doc) return;
      activeVaultDetailId = id;
      renderVaultDetailModalContent(doc);
      const modal = document.getElementById('vault-detail-modal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeVaultDetailModal() {
      activeVaultDetailId = null;
      const modal = document.getElementById('vault-detail-modal');
      if (modal) modal.classList.add('hidden');
    }

    function renderVaultDetailModalContent(doc) {
      const container = document.getElementById('vault-detail-modal-body');
      if (!container) return;

      const heading = doc.heading || doc.title || 'Vault Card';
      const description =
        doc.description ||
        doc.notes ||
        (doc.docType + (doc.holderName ? ' · ' + doc.holderName : ''));
      const catLabel = VAULT_CATEGORY_LABELS[doc.category] || 'Personal Info';
      const isRevealed = unmaskedVaultIds.has(doc.id);
      const perm = doc.agentPermission || 'allowed';
      const fieldsEntries = doc.fields ? Object.entries(doc.fields) : [];
      const hasPrimarySummary = Boolean(
        doc.holderName || doc.identifierNumber || doc.issuedBy || doc.validUntil
      );
      const updatedStr = doc.updatedAt
        ? new Date(doc.updatedAt).toLocaleString([], {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Synced';
      const iconSvg = getVaultCategoryIconSvg(doc.category);

      container.innerHTML = \`
        <!-- Header -->
        <div class="flex items-start justify-between gap-4 border-b border-zinc-100 pb-5">
          <div class="flex items-start gap-3.5 min-w-0">
            <span class="w-11 h-11 rounded-2xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center shrink-0 text-zinc-700 shadow-2xs">
              \${iconSvg}
            </span>
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                  \${escapeHtml(doc.docType || catLabel)}
                </span>
                <span class="text-zinc-300">·</span>
                <span class="text-xs text-zinc-500">
                  Stored in Database
                </span>
                <span class="text-zinc-300">·</span>
                <span class="text-xs text-zinc-400 tabular-nums">
                  \${escapeHtml(updatedStr)}
                </span>
              </div>
              <h2 class="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight break-words">
                \${escapeHtml(heading)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onclick="closeVaultDetailModal()"
            title="Close modal"
            class="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Overview / Summary -->
        <div class="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-1">
          <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Overview</div>
          <p class="text-xs sm:text-sm text-zinc-800 leading-relaxed break-words font-medium">
            \${escapeHtml(description)}
          </p>
        </div>

        \${
          doc.sourceImageDataUrl
            ? \`
          <div class="space-y-2">
            <div class="text-xs font-semibold text-zinc-700">Source Document Image</div>
            <div class="rounded-2xl overflow-hidden border border-zinc-200/80 bg-zinc-50 p-2 flex justify-center">
              <img src="\${escapeHtml(doc.sourceImageDataUrl)}" alt="\${escapeHtml(heading)}" class="max-h-64 w-auto object-contain rounded-xl shadow-2xs" />
            </div>
          </div>
        \`
            : ''
        }

        \${
          hasPrimarySummary
            ? \`
          <div class="space-y-2.5">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Primary Record Attributes</h3>
              \${
                doc.identifierNumber
                  ? \`<button onclick="toggleRevealVaultDoc('\${escapeHtml(doc.id)}', event)" class="px-3 py-1.5 text-xs font-semibold rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors cursor-pointer flex items-center gap-1.5">
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                      <span>\${isRevealed ? 'Hide Number' : 'Show Full Number'}</span>
                    </button>\`
                  : ''
              }
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              \${
                doc.holderName
                  ? \`<div class="p-3.5 rounded-2xl bg-white border border-zinc-200/90 flex items-center justify-between gap-2 shadow-2xs">
                      <div class="min-w-0">
                        <div class="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Holder / Person</div>
                        <div class="text-xs sm:text-sm font-bold text-zinc-900 truncate mt-0.5">\${escapeHtml(doc.holderName)}</div>
                      </div>
                      <button onclick="copyVaultFieldValue('\${escapeHtml(doc.holderName)}', 'Holder Name', event)" title="Copy name" class="w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors shrink-0 cursor-pointer">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      </button>
                    </div>\`
                  : ''
              }
              \${
                doc.identifierNumber
                  ? \`<div class="p-3.5 rounded-2xl bg-white border border-zinc-200/90 flex items-center justify-between gap-2 shadow-2xs">
                      <div class="min-w-0">
                        <div class="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Primary ID / Ref</div>
                        <div class="text-xs sm:text-sm font-bold text-zinc-900 font-mono tabular-nums truncate mt-0.5">\${escapeHtml(maskIdentifier(doc.identifierNumber, doc.id))}</div>
                      </div>
                      <button onclick="copyVaultFieldValue('\${escapeHtml(doc.identifierNumber)}', 'ID Number', event)" title="Copy number" class="w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors shrink-0 cursor-pointer">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      </button>
                    </div>\`
                  : ''
              }
              \${
                doc.issuedBy
                  ? \`<div class="p-3.5 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs">
                      <div class="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Issued By / Authority</div>
                      <div class="text-xs sm:text-sm font-semibold text-zinc-900 mt-0.5">\${escapeHtml(doc.issuedBy)}</div>
                    </div>\`
                  : ''
              }
              \${
                doc.validUntil
                  ? \`<div class="p-3.5 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs">
                      <div class="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Validity / Status</div>
                      <div class="text-xs sm:text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">\${escapeHtml(doc.validUntil)}</div>
                    </div>\`
                  : ''
              }
            </div>
          </div>
        \`
            : ''
        }

        <!-- Structured Card Details -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Structured Card Details</h3>
            <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 tabular-nums">
              \${fieldsEntries.length} \${fieldsEntries.length === 1 ? 'field' : 'fields'}
            </span>
          </div>
          \${
            fieldsEntries.length > 0
              ? \`
            <div class="rounded-2xl border border-zinc-200/90 bg-white divide-y divide-zinc-100 overflow-hidden shadow-2xs">
              \${fieldsEntries
                .map(
                  ([k, v]) => \`
                <div class="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-zinc-50/70 transition-colors">
                  <span class="text-xs font-medium text-zinc-500 shrink-0">\${escapeHtml(k)}</span>
                  <div class="flex items-center justify-between sm:justify-end gap-2.5 min-w-0">
                    <span class="text-xs font-semibold text-zinc-900 tabular-nums break-all text-right font-mono">\${escapeHtml(v)}</span>
                    <button
                      type="button"
                      onclick="copyVaultFieldValue('\${escapeHtml(v)}', '\${escapeHtml(k)}', event)"
                      title="Copy value"
                      class="w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors shrink-0 cursor-pointer"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                    </button>
                  </div>
                </div>
              \`
                )
                .join('')}
            </div>
          \`
              : \`
            <div class="p-4 rounded-2xl border border-zinc-200/80 bg-zinc-50 text-xs text-zinc-500 text-center">
              No additional key-value fields recorded for this card. Click "Edit Card" below to add structured fields.
            </div>
          \`
          }
        </div>

        \${
          doc.notes && doc.notes !== description
            ? \`
          <div class="space-y-1.5">
            <h3 class="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Notes &amp; Usage Guidance</h3>
            <div class="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-700 leading-relaxed whitespace-pre-wrap break-words">\${escapeHtml(doc.notes)}</div>
          </div>
        \`
            : ''
        }

        <!-- Footer: Agent Autofill Access & Edit / Delete Actions -->
        <div class="pt-5 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-2.5 flex-wrap">
            <span class="text-xs font-semibold text-zinc-700">Agent Autofill:</span>
            <div class="flex items-center gap-1 p-1 bg-zinc-100/90 border border-zinc-200/80 rounded-xl">
              <button
                type="button"
                onclick="changeVaultPermission('\${escapeHtml(doc.id)}', 'allowed')"
                class="px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer \${
                  perm === 'allowed' ? 'bg-emerald-600 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900 hover:bg-white'
                }"
              >
                Allow
              </button>
              <button
                type="button"
                onclick="changeVaultPermission('\${escapeHtml(doc.id)}', 'ask_first')"
                class="px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer \${
                  perm === 'ask_first' ? 'bg-amber-600 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900 hover:bg-white'
                }"
              >
                Ask First
              </button>
              <button
                type="button"
                onclick="changeVaultPermission('\${escapeHtml(doc.id)}', 'blocked')"
                class="px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer \${
                  perm === 'blocked' ? 'bg-zinc-800 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900 hover:bg-white'
                }"
              >
                Blocked
              </button>
            </div>
          </div>

          <div class="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onclick="openEditVaultModal('\${escapeHtml(doc.id)}')"
              class="px-4 py-2 text-xs font-semibold rounded-xl bg-zinc-900 hover:bg-black text-white shadow-2xs transition-colors cursor-pointer"
            >
              Edit Card
            </button>
            <button
              type="button"
              onclick="deleteVaultDoc('\${escapeHtml(doc.id)}')"
              class="px-4 py-2 text-xs font-semibold rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/80 transition-colors cursor-pointer"
            >
              Delete Card
            </button>
          </div>
        </div>
      \`;
    }

    async function changeVaultPermission(id, permission) {
      try {
        const res = await fetch('/api/dashboard/vault/permission', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, permission }),
        });
        const data = await res.json();
        if (data.vault) {
          vaultDocuments = data.vault;
          renderVaultDocuments();
          if (activeVaultDetailId === id) {
            const updated = vaultDocuments.find((d) => d.id === id);
            if (updated) renderVaultDetailModalContent(updated);
          }
          showToast('Updated Agent Autofill permission in Database Vault.');
        }
      } catch (err) {
        showToast('Failed to update permission.');
      }
    }

    async function deleteVaultDoc(id) {
      try {
        const res = await fetch('/api/dashboard/vault/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (data.vault) {
          vaultDocuments = data.vault;
          const badgeEl = document.getElementById('badge-vault-count');
          if (badgeEl) badgeEl.textContent = String(vaultDocuments.length);
          if (activeVaultDetailId === id) {
            closeVaultDetailModal();
          }
          renderVaultDocuments();
          showToast('Removed card from Vault.');
        }
      } catch (err) {
        showToast('Failed to delete card.');
      }
    }

    function openVaultModal() {
      document.getElementById('vault-modal-title').textContent = 'Create Vault Card';
      document.getElementById('vault-doc-id').value = '';
      document.getElementById('vault-doc-title').value = '';
      document.getElementById('vault-doc-description').value = '';
      document.getElementById('vault-doc-category').value = 'personal_info';
      document.getElementById('vault-doc-type').value = '';
      document.getElementById('vault-doc-holder').value = '';
      document.getElementById('vault-doc-number').value = '';
      document.getElementById('vault-doc-issuer').value = '';
      document.getElementById('vault-doc-valid').value = 'Active';
      document.getElementById('vault-doc-fields').value = '';
      document.getElementById('vault-doc-notes').value = '';
      document.getElementById('vault-doc-permission').value = 'allowed';
      const modal = document.getElementById('vault-modal');
      if (modal) modal.classList.remove('hidden');
    }

    function openEditVaultModal(id) {
      const doc = vaultDocuments.find((d) => d.id === id);
      if (!doc) return;
      closeVaultDetailModal();
      document.getElementById('vault-modal-title').textContent = 'Edit Vault Card';
      document.getElementById('vault-doc-id').value = doc.id;
      document.getElementById('vault-doc-title').value = doc.heading || doc.title || '';
      document.getElementById('vault-doc-description').value = doc.description || '';
      document.getElementById('vault-doc-category').value = doc.category || 'personal_info';
      document.getElementById('vault-doc-type').value = doc.docType || 'Official Record';
      document.getElementById('vault-doc-holder').value = doc.holderName || '';
      document.getElementById('vault-doc-number').value = doc.identifierNumber || '';
      document.getElementById('vault-doc-issuer').value = doc.issuedBy || '';
      document.getElementById('vault-doc-valid').value = doc.validUntil || 'Active';
      const fieldsLines = doc.fields
        ? Object.entries(doc.fields)
            .map(([k, v]) => k + ': ' + v)
            .join('\\n')
        : '';
      document.getElementById('vault-doc-fields').value = fieldsLines;
      document.getElementById('vault-doc-notes').value = doc.notes || '';
      document.getElementById('vault-doc-permission').value = doc.agentPermission || 'allowed';
      const modal = document.getElementById('vault-modal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeVaultModal() {
      const modal = document.getElementById('vault-modal');
      if (modal) modal.classList.add('hidden');
    }

    function parseVaultFieldsInput(rawText) {
      const trimmed = String(rawText || '').trim();
      if (!trimmed) return {};
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === 'object') return parsed;
        } catch {}
      }
      const out = {};
      const lines = trimmed.split(/\\r?\\n/);
      for (const line of lines) {
        const clean = line.trim();
        if (!clean) continue;
        const colonIdx = clean.indexOf(':');
        if (colonIdx > 0) {
          const k = clean.slice(0, colonIdx).trim();
          const v = clean.slice(colonIdx + 1).trim();
          if (k && v) out[k] = v;
        }
      }
      return out;
    }

    async function handleSaveVaultDoc(e) {
      e.preventDefault();
      const existingId = document.getElementById('vault-doc-id').value.trim();
      const heading = document.getElementById('vault-doc-title').value.trim();
      const description = document.getElementById('vault-doc-description').value.trim();
      const fields = parseVaultFieldsInput(document.getElementById('vault-doc-fields').value);
      const payload = {
        id: existingId || undefined,
        heading,
        title: heading,
        description,
        category: document.getElementById('vault-doc-category').value,
        docType: document.getElementById('vault-doc-type').value.trim() || 'Official Record',
        holderName: document.getElementById('vault-doc-holder').value.trim(),
        identifierNumber: document.getElementById('vault-doc-number').value.trim(),
        issuedBy: document.getElementById('vault-doc-issuer').value.trim(),
        validUntil: document.getElementById('vault-doc-valid').value.trim() || 'Active',
        fields,
        agentPermission: document.getElementById('vault-doc-permission').value,
        notes: document.getElementById('vault-doc-notes').value.trim(),
      };
      try {
        const res = await fetch('/api/dashboard/vault', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.vault) {
          vaultDocuments = data.vault;
          const badgeEl = document.getElementById('badge-vault-count');
          if (badgeEl) badgeEl.textContent = String(vaultDocuments.length);
          renderVaultDocuments();
          closeVaultModal();
          showToast('Saved card to Database Vault.');
        }
      } catch (err) {
        showToast('Failed to save Vault card.');
      }
    }

    // 4. INTEGRATIONS (COMPOSIO 50-APP INTEGRATION HUB)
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
            ? 'px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-zinc-800 text-white border border-zinc-700 shadow-xs whitespace-nowrap shrink-0'
            : 'px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn text-zinc-700 whitespace-nowrap shrink-0';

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

          return \`
            <div class="bg-white rounded-2xl border transition-all duration-200 p-5 flex flex-col justify-between space-y-4 relative group \${isConnected ? 'border-emerald-300 bg-gradient-to-b from-emerald-50/20 to-white shadow-xs ring-1 ring-emerald-500/15' : 'border-zinc-200/90 shadow-2xs hover:shadow-md hover:border-zinc-300'}">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-200/80 shadow-2xs flex items-center justify-center p-2.5 shrink-0 group-hover:scale-105 transition-transform duration-200">
                      <img
                        src="\${escapeHtml(primaryIcon)}"
                        alt="\${escapeHtml(item.name)}"
                        loading="lazy"
                        class="w-6 h-6 object-contain"
                        onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='\${escapeHtml(fallbackIcon)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
                      />
                      <span class="hidden text-xs font-bold text-[#ff477e]">\${escapeHtml(initials)}</span>
                    </div>
                    <div class="min-w-0 flex-1 pt-0.5">
                      <h3 class="text-sm sm:text-base font-bold text-zinc-900 truncate leading-snug group-hover:text-zinc-950 transition-colors">\${escapeHtml(item.name)}</h3>
                      <div class="mt-1 flex items-center">
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-zinc-100 text-zinc-600 border border-zinc-200/80">\${escapeHtml(item.category)}</span>
                      </div>
                    </div>
                  </div>
                  \${
                    isConnected
                      ? \`<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs whitespace-nowrap shrink-0">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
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

      let bodySectionHtml = '';

      if (state.stage === 'loading') {
        bodySectionHtml = \`
          <div class="p-8 rounded-2xl bg-zinc-50/80 border border-zinc-200/80 flex flex-col items-center justify-center text-center space-y-3">
            <div class="w-12 h-12 rounded-2xl bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-center">
              <svg class="w-6 h-6 text-[#ff477e] animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.5"></circle>
                <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"></path>
              </svg>
            </div>
            <div class="space-y-1">
              <div class="text-sm font-bold text-zinc-900">Generating Secure Connection Link...</div>
              <p class="text-xs text-zinc-500">Requesting authentication session for \${escapeHtml(item.name)}.</p>
            </div>
          </div>
        \`;
      } else if (state.stage === 'error') {
        bodySectionHtml = \`
          <div class="p-5 rounded-2xl bg-red-50/80 border border-red-200/80 text-xs text-red-700 space-y-3">
            <div class="flex items-center gap-2 font-bold text-red-900 text-sm">
              <svg class="w-4 h-4 text-red-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span>Could not generate Auth Link</span>
            </div>
            <p class="leading-relaxed text-red-700">\${escapeHtml(state.error || 'Unknown error occurred while contacting auth provider.')}</p>
            <button
              type="button"
              onclick="launchComposioPopupOAuth('\${escapeHtml(item.id)}', true)"
              class="px-4 py-2 text-xs font-semibold glass-btn-primary text-white rounded-xl cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        \`;
      } else if (state.stage === 'ready') {
        bodySectionHtml = \`
          <div class="p-4 sm:p-5 rounded-2xl bg-zinc-50/80 border border-zinc-200/80 space-y-3.5">
            <div class="flex items-center gap-2">
              <span class="w-5 h-5 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
              <h3 class="text-xs font-bold text-zinc-900 tracking-tight">Authorize Access</h3>
            </div>
            <p class="text-xs text-zinc-600 leading-relaxed">
              Click below to open the official authorization page for <strong>\${escapeHtml(item.name)}</strong> in a new tab.
              \${item.authMode === 'API_KEY' ? 'Enter your API key or credentials on the secure page.' : 'Sign in and approve access with your provider.'}
            </p>

            <a
              href="\${escapeHtml(state.authUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              onclick="onComposioAuthLinkClicked('\${escapeHtml(item.id)}')"
              class="w-full py-3 px-4 rounded-xl glass-btn-primary text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 text-center shadow-sm cursor-pointer hover:shadow transition-all"
            >
              <span>Authorize \${escapeHtml(item.name)}</span>
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
              </svg>
            </a>

            <div class="flex items-center justify-between gap-2 pt-1">
              <input
                type="text"
                readonly
                value="\${escapeHtml(state.authUrl)}"
                class="flex-1 min-w-0 px-3 py-1.5 text-[11px] font-mono bg-white text-zinc-600 border border-zinc-200 rounded-lg focus:outline-none tabular-nums"
              />
              <button
                type="button"
                onclick="copyComposioAuthLink('\${escapeHtml(state.authUrl)}')"
                class="px-3 py-1.5 text-xs font-semibold glass-btn text-zinc-700 hover:text-zinc-900 rounded-lg shrink-0 cursor-pointer"
              >
                Copy Link
              </button>
            </div>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-white border border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-xl bg-[#ff477e]/10 border border-[#ff477e]/20 flex items-center justify-center shrink-0">
                <span class="w-2.5 h-2.5 rounded-full bg-[#ff477e] animate-pulse"></span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="w-4 h-4 rounded-full bg-zinc-200 text-zinc-700 text-[9px] font-bold flex items-center justify-center shrink-0">2</span>
                  <div class="text-xs font-bold text-zinc-900">Auto-Detecting Connection</div>
                </div>
                <div id="oauth-modal-poll-status" class="text-[11px] text-zinc-500 truncate mt-0.5">
                  \${escapeHtml(state.statusText || 'Waiting for authorization to complete...')}
                </div>
              </div>
            </div>
            <button
              type="button"
              id="btn-verify-composio-now"
              onclick="verifyComposioConnectionNow('\${escapeHtml(item.id)}', false)"
              class="px-3.5 py-2 text-xs font-semibold glass-btn text-zinc-800 hover:text-zinc-900 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Verify Connection Now
            </button>
          </div>
        \`;
      }

      const scopesList = Array.isArray(item.scopes) ? item.scopes : [];
      let scopesHtml = '';
      if (scopesList.length > 0) {
        const badges = scopesList
          .map((s) => '<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono bg-white border border-zinc-200 text-zinc-700 shadow-2xs">' + escapeHtml(s) + '</span>')
          .join('');
        scopesHtml = \`
          <div class="p-3.5 rounded-2xl bg-zinc-50/70 border border-zinc-200/80 text-xs space-y-2">
            <div class="flex items-center gap-1.5 text-zinc-700 font-semibold text-[11px]">
              <svg class="w-3.5 h-3.5 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Requested Permissions &amp; Scopes</span>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-0.5 max-h-24 overflow-y-auto">
              \${badges}
            </div>
          </div>
        \`;
      }

      container.innerHTML = \`
        <div class="flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-4">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="w-12 h-12 rounded-2xl bg-zinc-50 border border-zinc-200/90 shadow-2xs flex items-center justify-center p-2.5 shrink-0">
              <img
                src="\${escapeHtml(primaryIcon)}"
                alt="\${escapeHtml(item.name)}"
                class="w-6 h-6 object-contain"
                onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='\${escapeHtml(fallbackIcon)}';}else{this.style.display='none';this.nextElementSibling.classList.remove('hidden');}"
              />
              <span class="hidden text-xs font-bold text-[#ff477e]">\${escapeHtml(initials)}</span>
            </div>
            <div class="min-w-0">
              <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-zinc-100 text-zinc-600 uppercase tracking-wider">\${escapeHtml(item.category)}</span>
              <h2 class="text-lg font-bold text-zinc-900 truncate mt-1">Connect \${escapeHtml(item.name)}</h2>
            </div>
          </div>
          <button type="button" onclick="closeOAuthModal()" aria-label="Close dialog" class="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors shrink-0 cursor-pointer">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <p class="text-xs text-zinc-600 leading-relaxed font-normal">\${escapeHtml(item.description)}</p>

        \${scopesHtml}

        \${bodySectionHtml}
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
        statusEl.textContent = 'Opened authorization tab — listening for completion...';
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
            statusEl.textContent = 'Still waiting for authorization — complete sign-in in the opened tab.';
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
          btn.textContent = 'Verify Connection Now';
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
            statusText: 'Click "Authorize ' + item.name + '" above to complete sign-in.',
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
          <span class="hidden text-xs font-bold text-[#ff477e]">\${escapeHtml(initials)}</span>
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
                  ? 'border-[#ff477e] bg-[#ff477e]/5'
                  : 'border-zinc-200/80 bg-zinc-50/60 hover:bg-zinc-100/70'
              }"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-zinc-900">\${escapeHtml(a.name)}</span>
                <code class="text-[11px] font-mono text-[#ff477e] tabular-nums">\${escapeHtml(a.slug)}</code>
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
        { id: 'morning', label: 'Morning Briefing & Check-In', time: '09:30', description: 'Scans your Vault, Memory, Connected Apps, and Daily Nudges to spot morning priorities or pending tasks.' },
        { id: 'afternoon', label: 'Afternoon Progress & Follow-Up', time: '14:30', description: 'Reviews recent threads, active logins, and mid-day routines when you are idle to suggest helpful actions.' },
        { id: 'evening', label: 'Evening Wrap-Up & Next-Day Prep', time: '20:00', description: 'Checks upcoming travel, reorders, or unfinished tasks and asks if you want Windface to handle anything tonight.' },
      ],
      recentLogs: [],
    };
    let nudgesContextStats = {
      vaultCount: 0,
      memoryFactsCount: 0,
      connectedAppsCount: 0,
      savedLoginsCount: 0,
      activeNudgesCount: 0,
    };
    let currentNudgesFilter = 'all';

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

    function setNudgesFilter(filter) {
      currentNudgesFilter = filter || 'all';
      const filters = ['all', 'daily', 'weekly', 'active', 'paused'];
      for (const f of filters) {
        const btn = document.getElementById('nudge-filter-' + f);
        if (btn) {
          btn.className =
            f === currentNudgesFilter
              ? 'px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/80 backdrop-blur-md text-zinc-900 shadow-sm transition-all cursor-pointer'
              : 'px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer';
        }
      }
      renderNudgesPage();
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
              '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;hour&apos;)" class="px-3 py-1.5 rounded-xl font-mono text-xl font-bold transition-all cursor-pointer ' + (isHourMode ? 'bg-[#ff477e] text-white shadow-xs' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200') + '" title="Click to set Hour on clock dial">' + hStr + '</button>' +
              '<span class="font-mono text-xl font-bold text-zinc-400">:</span>' +
              '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;minute&apos;)" class="px-3 py-1.5 rounded-xl font-mono text-xl font-bold transition-all cursor-pointer ' + (!isHourMode ? 'bg-[#ff477e] text-white shadow-xs' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200') + '" title="Click to set Minute on clock dial">' + mStr + '</button>' +
              '<div class="flex flex-col gap-0.5 ml-1">' +
                '<button type="button" onclick="stepAnalogClockMinute(&apos;' + prefix + '&apos;, 1)" class="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-[10px] font-mono font-bold text-zinc-700 leading-none cursor-pointer" title="+1 Minute">+1m</button>' +
                '<button type="button" onclick="stepAnalogClockMinute(&apos;' + prefix + '&apos;, -1)" class="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-[10px] font-mono font-bold text-zinc-700 leading-none cursor-pointer" title="-1 Minute">-1m</button>' +
              '</div>' +
            '</div>' +
            '<div class="inline-flex rounded-xl p-1 bg-zinc-100 border border-zinc-200/80">' +
              '<button type="button" onclick="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;period&apos;, &apos;AM&apos;)" class="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ' + (st.period === 'AM' ? 'bg-[#ff477e] text-white shadow-2xs' : 'text-zinc-600 hover:text-zinc-900') + '">AM</button>' +
              '<button type="button" onclick="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;period&apos;, &apos;PM&apos;)" class="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ' + (st.period === 'PM' ? 'bg-[#ff477e] text-white shadow-2xs' : 'text-zinc-600 hover:text-zinc-900') + '">PM</button>' +
            '</div>' +
          '</div>' +

          '<!-- Mode Hint Pill -->' +
          '<div class="flex items-center justify-between w-full text-[11px] text-zinc-500 px-1">' +
            '<span>' + (isHourMode ? '1. Drag or tap clock hand to pick <strong>Hour (1–12)</strong>' : '2. Drag or tap clock hand to pick <strong>any Minute (00–59)</strong>') + '</span>' +
            '<button type="button" onclick="setAnalogClockDialMode(&apos;' + prefix + '&apos;, &apos;' + (isHourMode ? 'minute' : 'hour') + '&apos;)" class="text-[#ff477e] font-semibold hover:underline cursor-pointer">' + (isHourMode ? 'Switch to Minutes →' : '← Switch to Hours') + '</button>' +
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
              '<line x1="110" y1="110" x2="' + tipX + '" y2="' + tipY + '" stroke="#ff477e" stroke-width="2.5" stroke-linecap="round" />' +
              '<!-- Clock Hand Selector Knob -->' +
              '<circle cx="' + tipX + '" cy="' + tipY + '" r="16" fill="#ff477e" />' +
              '<!-- Center Pin -->' +
              '<circle cx="110" cy="110" r="4.5" fill="#ff477e" />' +
              numbersSvg +
            '</svg>' +
          '</div>' +

          '<!-- Exact Minute / Hour Direct Input Footer -->' +
          '<div class="w-full flex items-center justify-between gap-2 pt-2 border-t border-zinc-100">' +
            '<div class="flex items-center gap-1.5 text-xs text-zinc-600">' +
              '<span>Exact time:</span>' +
              '<input type="number" min="1" max="12" value="' + st.h12 + '" onchange="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;hour&apos;, this.value)" class="w-12 px-1.5 py-1 text-center font-mono text-xs font-bold bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#ff477e]" />' +
              '<span class="font-bold">:</span>' +
              '<input type="number" min="0" max="59" value="' + mStr + '" onchange="setAnalogClockDirectValue(&apos;' + prefix + '&apos;, &apos;minute&apos;, this.value)" class="w-12 px-1.5 py-1 text-center font-mono text-xs font-bold bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#ff477e]" />' +
              '<span class="font-mono font-semibold text-zinc-800">' + st.period + '</span>' +
            '</div>' +
            '<button type="button" onclick="' + closeFn + '" class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#ff477e] text-white hover:bg-[#e6396d] shadow-2xs cursor-pointer">Done</button>' +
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
          ? 'py-1.5 rounded-lg text-xs font-mono font-bold bg-[#ff477e] text-white shadow-2xs cursor-pointer'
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

    function renderNudgesPage() {
      const activeCount = agentNudgesList.filter((n) => n.status === 'active').length;
      const badgeEl = document.getElementById('badge-nudges-count');
      if (badgeEl) badgeEl.textContent = String(activeCount);

      // Keep the + menu Nudges flyout list synced
      renderChatNudgesFlyoutList();

      // Proactive status pill & toggle button
      const pill = document.getElementById('proactive-status-pill');
      const toggleBtn = document.getElementById('proactive-toggle-btn');
      const isEnabled = proactiveEngineConfig && proactiveEngineConfig.enabled !== false;
      if (pill) {
        pill.textContent = isEnabled ? 'Active · 3× Daily' : 'Paused';
        pill.className = isEnabled
          ? 'px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80'
          : 'px-2 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100 text-zinc-500 border border-zinc-200/80';
      }
      if (toggleBtn) {
        toggleBtn.textContent = isEnabled ? 'Pause' : 'Enable';
      }

      // Render 3 daily slots compactly
      const slotsGrid = document.getElementById('proactive-slots-grid');
      if (slotsGrid) {
        const slots = Array.isArray(proactiveEngineConfig?.slots) ? proactiveEngineConfig.slots : [];
        slotsGrid.innerHTML = slots
          .map(
            (slot, idx) => \`
          <div class="p-3 rounded-xl bg-zinc-50/90 border border-zinc-200/80 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-zinc-900 truncate">\${escapeHtml(slot.label)}</div>
              <div class="text-[11px] text-zinc-500">Checks context when idle</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <input
                type="time"
                value="\${escapeHtml(slot.time)}"
                onchange="updateProactiveSlotTime(\${idx}, this.value)"
                class="px-2 py-1 text-xs font-mono bg-white/80 backdrop-blur-md border border-zinc-200 rounded-lg text-zinc-800 shadow-sm focus:outline-none focus:border-zinc-400 cursor-pointer"
              />
            </div>
          </div>
        \`
          )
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
            <div class="p-3 rounded-xl bg-zinc-50 border border-zinc-200/80 flex flex-col gap-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-zinc-900">\${escapeHtml(log.actionSuggested || (log.slot + ' check-in'))}</span>
                <span class="text-[11px] font-mono text-zinc-400">\${formatRelativeTimeShort(log.sentAt)}</span>
              </div>
              <p class="text-xs text-zinc-600 leading-relaxed">\${escapeHtml(log.message)}</p>
            </div>
          \`
            )
            .join('');
        }
      }

      // Separate recurring nudges vs one-time Nudge Schedules vs Completed Nudge Schedules
      const recurringNudges = agentNudgesList.filter(
        (n) => n.nudgeType !== 'one_time' && n.frequency !== 'once' && n.status !== 'completed'
      );
      const activeKairosList = agentNudgesList.filter(
        (n) => (n.nudgeType === 'one_time' || n.frequency === 'once') && n.status !== 'completed'
      );
      const completedKairosList = agentNudgesList.filter((n) => n.status === 'completed');

      const activeKairosPill = document.getElementById('kairos-active-count-pill');
      if (activeKairosPill) {
        activeKairosPill.textContent = activeKairosList.length + ' active';
      }
      const completedKairosPill = document.getElementById('kairos-completed-count-pill');
      if (completedKairosPill) {
        completedKairosPill.textContent = completedKairosList.length + ' completed';
      }

      // 1. Render Recurring (Daily & Weekly) Nudges
      const listEl = document.getElementById('nudges-list-container');
      if (listEl) {
        const filtered = recurringNudges.filter((n) => {
          if (currentNudgesFilter === 'all') return true;
          if (currentNudgesFilter === 'daily') return n.frequency === 'daily' || n.frequency === '3x_daily' || n.frequency === 'weekdays';
          if (currentNudgesFilter === 'weekly') return n.frequency === 'weekly';
          return n.status === currentNudgesFilter;
        });

        if (filtered.length === 0) {
          listEl.innerHTML = \`
            <div class="py-7 px-4 rounded-xl bg-zinc-50/70 border border-dashed border-zinc-200 text-center space-y-1">
              <div class="text-xs sm:text-sm font-semibold text-zinc-800">No \${currentNudgesFilter === 'all' ? '' : currentNudgesFilter + ' '}nudges yet</div>
              <p class="text-xs text-zinc-500">
                Click <strong>New nudge</strong> below or type <code class="font-mono text-[#ff477e]">/nudge</code> in Chat to create one.
              </p>
            </div>
          \`;
        } else {
          listEl.innerHTML = filtered
            .map((item) => {
              const isActive = item.status === 'active';
              const slug = '/' + toNudgeSlug(item.title);
              const timesStr = Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') : '09:00';
              const cadenceBadge =
                item.frequency === 'weekly'
                  ? \`<span class="px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100/90 text-zinc-600 border border-zinc-200/80">Weekly · \${escapeHtml(formatClientWeeklyDays(item.daysOfWeek))}</span>\`
                  : item.frequency === 'weekdays'
                  ? \`<span class="px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100/90 text-zinc-600 border border-zinc-200/80">Weekdays</span>\`
                  : item.frequency === '3x_daily'
                  ? \`<span class="px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100/90 text-zinc-600 border border-zinc-200/80">3× Daily</span>\`
                  : \`<span class="px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-zinc-100/90 text-zinc-600 border border-zinc-200/80">Daily</span>\`;

              return \`
                <div class="p-3.5 rounded-xl bg-zinc-50/70 hover:bg-zinc-50 border border-zinc-200/80 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onclick="switchTab('chat'); setTimeout(() => selectExistingNudgeFromFlyout('\${escapeJsStr(item.id)}'), 40);"
                        class="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-white/80 hover:bg-zinc-100 backdrop-blur-md text-[#ff477e] border border-zinc-200/80 transition-colors cursor-pointer"
                        title="Use \${escapeHtml(slug)} in Chat"
                      >\${escapeHtml(slug)}</button>
                      <h3 class="text-sm font-semibold text-zinc-900 truncate">\${escapeHtml(item.title)}</h3>
                      \${cadenceBadge}
                      <span class="text-xs font-mono text-zinc-500">· \${escapeHtml(timesStr)} IST</span>
                      \${
                        !isActive
                          ? '<span class="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-zinc-200/70 text-zinc-600">Paused</span>'
                          : ''
                      }
                    </div>
                    <p class="text-xs text-zinc-500 leading-relaxed break-words">\${escapeHtml(item.instruction)}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onclick="runNudgeItemNow('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/75 hover:bg-zinc-100/90 backdrop-blur-xl text-zinc-800 hover:text-zinc-950 border border-zinc-200/85 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.06)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                      title="Run now in Chat"
                    >
                      <svg class="w-3 h-3 text-[#ff477e] fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                      <span>Run</span>
                    </button>
                    <button
                      type="button"
                      onclick="toggleNudgeItemStatus('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      \${isActive ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onclick="openNudgeModal('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onclick="deleteNudgeItem('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-500 hover:text-zinc-900 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              \`;
            })
            .join('');
        }
      }

      // 2. Render Active Nudge Schedules (List only — creation in modal)
      const kairosActiveEl = document.getElementById('kairos-active-list-container');
      if (kairosActiveEl) {
        if (activeKairosList.length === 0) {
          kairosActiveEl.innerHTML = \`
            <div class="py-5 px-4 rounded-xl bg-zinc-50/70 border border-dashed border-zinc-200 text-center space-y-2">
              <p class="text-xs text-zinc-500">
                No scheduled one-time tasks yet. Use <strong>Schedule Nudge</strong> above or <code class="font-mono text-[#ff477e]">/nudge</code> in Chat to fix a date &amp; time.
              </p>
            </div>
          \`;
        } else {
          kairosActiveEl.innerHTML = activeKairosList
            .map((item) => {
              const slug = '/' + toNudgeSlug(item.title);
              const appointedLabel =
                item.scheduledDateLabel ||
                item.scheduledAt ||
                (Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') + ' IST' : 'Scheduled');
              return \`
                <div class="p-3.5 rounded-xl bg-zinc-50/70 hover:bg-zinc-50 border border-zinc-200/80 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-white/80 text-[#ff477e] border border-zinc-200/80">\${escapeHtml(slug)}</span>
                      <h3 class="text-sm font-semibold text-zinc-900 truncate">\${escapeHtml(item.title)}</h3>
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-medium rounded-md bg-zinc-100/90 text-zinc-700 border border-zinc-200/80">
                        <svg class="w-3 h-3 text-[#ff477e] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        \${escapeHtml(appointedLabel)}
                      </span>
                    </div>
                    <p class="text-xs text-zinc-500 leading-relaxed break-words">\${escapeHtml(item.instruction)}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onclick="runNudgeItemNow('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/75 hover:bg-zinc-100/90 backdrop-blur-xl text-zinc-800 hover:text-zinc-950 border border-zinc-200/85 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.06)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      <svg class="w-3 h-3 text-[#ff477e] fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                      <span>Run</span>
                    </button>
                    <button
                      type="button"
                      onclick="completeKairosItem('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      <svg class="w-3 h-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      <span>Done</span>
                    </button>
                    <button
                      type="button"
                      onclick="openNudgeModal('\${escapeJsStr(item.id)}', 'one_time')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onclick="deleteNudgeItem('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-500 hover:text-zinc-900 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              \`;
            })
            .join('');
        }
      }

      // 3. Render Completed Nudge Schedules
      const kairosCompletedEl = document.getElementById('kairos-completed-list-container');
      if (kairosCompletedEl) {
        if (completedKairosList.length === 0) {
          kairosCompletedEl.innerHTML = \`
            <div class="py-4 px-4 rounded-xl bg-zinc-50/70 border border-dashed border-zinc-200 text-center">
              <p class="text-xs text-zinc-500">
                Completed fixed-time Nudge Schedules appear here once finished.
              </p>
            </div>
          \`;
        } else {
          kairosCompletedEl.innerHTML = completedKairosList
            .map((item) => {
              const appointedLabel =
                item.scheduledDateLabel ||
                item.scheduledAt ||
                (Array.isArray(item.timesOfDay) ? item.timesOfDay.join(', ') + ' IST' : '');
              const completedTimeStr = item.completedAt || item.lastRunAt
                ? formatRelativeTimeShort(item.completedAt || item.lastRunAt)
                : 'Completed';
              return \`
                <div class="p-3 rounded-xl bg-zinc-50/70 border border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80">Completed</span>
                      <h3 class="text-sm font-semibold text-zinc-700 line-through truncate">\${escapeHtml(item.title)}</h3>
                      \${
                        appointedLabel
                          ? \`<span class="text-xs font-mono text-zinc-400">· \${escapeHtml(appointedLabel)}</span>\`
                          : ''
                      }
                      <span class="text-[11px] font-mono text-emerald-600/80">· \${escapeHtml(completedTimeStr)}</span>
                    </div>
                    <p class="text-xs text-zinc-500 leading-relaxed break-words">\${escapeHtml(item.instruction)}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onclick="reopenCompletedNudgeItem('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-700 hover:text-zinc-950 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Re-open
                    </button>
                    <button
                      type="button"
                      onclick="deleteNudgeItem('\${escapeJsStr(item.id)}')"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/65 hover:bg-zinc-100/85 backdrop-blur-xl text-zinc-500 hover:text-zinc-900 border border-zinc-200/80 ring-1 ring-inset ring-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(24,24,27,0.05)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              \`;
            })
            .join('');
        }
      }
    }

    let selectedNudgeWeeklyDays = [1];

    function renderNudgeWeeklyDayButtons() {
      const buttons = document.querySelectorAll('#nudge-weekly-days-buttons .nudge-day-btn');
      buttons.forEach((btn) => {
        const dayNum = Number(btn.getAttribute('data-day'));
        const isSelected = selectedNudgeWeeklyDays.includes(dayNum);
        btn.className = isSelected
          ? 'nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-200/80 backdrop-blur-md text-zinc-900 border border-zinc-300 ring-1 ring-inset ring-white/75 shadow-sm cursor-pointer'
          : 'nudge-day-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/70 hover:bg-zinc-100 backdrop-blur-md text-zinc-600 border border-zinc-200/80 ring-1 ring-inset ring-white/80 cursor-pointer';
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
      const saveBtn = document.getElementById('nudge-form-save-btn');
      const isOneTime = mode === 'one_time';

      if (typeInput) typeInput.value = isOneTime ? 'one_time' : 'recurring';
      if (tabRecurring) {
        tabRecurring.className = !isOneTime
          ? 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/80 backdrop-blur-md text-zinc-900 shadow-sm transition-all cursor-pointer'
          : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer';
      }
      if (tabOnetime) {
        tabOnetime.className = isOneTime
          ? 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/80 backdrop-blur-md text-zinc-900 shadow-sm transition-all cursor-pointer'
          : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer';
      }
      if (recurringWrap) recurringWrap.classList.toggle('hidden', isOneTime);
      if (onetimeWrap) onetimeWrap.classList.toggle('hidden', !isOneTime);
      if (saveBtn) {
        saveBtn.textContent = isOneTime ? 'Save Nudge Schedule' : 'Save Nudge';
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
      showToast('Scanning Vault, Memory, Connected Apps & Chats for meaningful actions...');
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
            <svg class="w-3.5 h-3.5 text-[#ff477e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
            </svg>
            <span>Run Proactive Check Now</span>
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
    loadWebsiteLogins(false);
    setTimeout(() => loadWebsiteLogins(true, false), 800);
    loadVaultDocuments();
    loadIntegrations(false, true);
    setTimeout(() => loadIntegrations(true, true), 500);
    loadMemoryContext();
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
