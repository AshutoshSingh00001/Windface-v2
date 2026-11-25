import fs from 'node:fs';
import path from 'node:path';

export interface HomepageIntegrationApp {
  name: string;
  slug: string;
  desc: string;
  domain: string;
}

export interface HomepageIntegrationCategory {
  name: string;
  apps: HomepageIntegrationApp[];
}

function loadHomepageIntegrations(): HomepageIntegrationCategory[] {
  const candidates = [
    path.resolve(process.cwd(), 'e2b-agent/src/homepage_integrations.json'),
    path.resolve(process.cwd(), 'src/homepage_integrations.json'),
    '/tmp/chai-cart-companion/src/data/integrations.json',
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
  }
  return [];
}

export function renderWindfaceHomepageHtml(): string {
  const integrations = loadHomepageIntegrations();
  const total = integrations.reduce((n, c) => n + (Array.isArray(c.apps) ? c.apps.length : 0), 0) || 100;
  const integrationsJsonStr = JSON.stringify(integrations);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Windface — Your AI agent for every Indian app</title>
  <meta name="description" content="Talk to Windface and it orders on Blinkit, Zepto, Flipkart, books trains, cabs and hotels, and pays via UPI or cash on delivery." />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Windface — Your AI agent for every Indian app" />
  <meta property="og:description" content="Order groceries, book travel, pay bills with one-tap UPI. 100+ integrations, daily nudges, and smart agent memory." />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/favicon.png" type="image/png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Manrope"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            display: ['"Instrument Serif"', 'Georgia', 'serif'],
          },
          colors: {
            background: 'var(--background)',
            foreground: 'var(--foreground)',
            card: 'var(--card)',
            'card-foreground': 'var(--card-foreground)',
            popover: 'var(--popover)',
            'popover-foreground': 'var(--popover-foreground)',
            primary: 'var(--primary)',
            'primary-foreground': 'var(--primary-foreground)',
            secondary: 'var(--secondary)',
            'secondary-foreground': 'var(--secondary-foreground)',
            muted: 'var(--muted)',
            'muted-foreground': 'var(--muted-foreground)',
            accent: 'var(--accent)',
            'accent-foreground': 'var(--accent-foreground)',
            destructive: 'var(--destructive)',
            'destructive-foreground': 'var(--destructive-foreground)',
            border: 'var(--border)',
            input: 'var(--input)',
            ring: 'var(--ring)',
            blush: 'var(--blush)',
            mint: 'var(--mint)',
            'mint-ink': 'var(--mint-ink)',
            lavender: 'var(--lavender)',
            'lavender-ink': 'var(--lavender-ink)',
            babyblue: 'var(--babyblue)',
            'babyblue-ink': 'var(--babyblue-ink)',
            peach: 'var(--peach)',
            'peach-ink': 'var(--peach-ink)',
          },
          borderRadius: {
            sm: 'calc(var(--radius) - 4px)',
            md: 'calc(var(--radius) - 2px)',
            lg: 'var(--radius)',
            xl: 'calc(var(--radius) + 4px)',
            '2xl': 'calc(var(--radius) + 8px)',
            '3xl': 'calc(var(--radius) + 12px)',
          }
        }
      }
    };
  </script>
  <style>
    :root {
      --radius: 1rem;
      /* Pastel white with a pink breath */
      --background: oklch(0.978 0.012 355);
      --foreground: oklch(0.28 0.06 350);
      --card: oklch(0.995 0.006 355);
      --card-foreground: oklch(0.28 0.06 350);
      --popover: oklch(0.995 0.006 355);
      --popover-foreground: oklch(0.28 0.06 350);
      /* Windface logo pink */
      --primary: oklch(0.62 0.25 350);
      --primary-foreground: oklch(0.985 0.008 355);
      --secondary: oklch(0.945 0.03 350);
      --secondary-foreground: oklch(0.4 0.12 350);
      --muted: oklch(0.95 0.025 350);
      --muted-foreground: oklch(0.52 0.05 350);
      --accent: oklch(0.93 0.045 350);
      --accent-foreground: oklch(0.42 0.14 350);
      /* Supporting accents */
      /* Brand pastels: #AAF0D1, #E6E6FA, #89CFF0, #FFE5B4 */
      --blush: oklch(0.9 0.06 350);
      --mint: oklch(0.929 0.089 164.6);
      --mint-ink: oklch(0.5 0.1 165);
      --lavender: oklch(0.918 0.033 296.8);
      --lavender-ink: oklch(0.52 0.13 295);
      --babyblue: oklch(0.836 0.083 228.9);
      --babyblue-ink: oklch(0.52 0.1 235);
      --peach: oklch(0.929 0.071 84.6);
      --peach-ink: oklch(0.58 0.12 60);
      --destructive: oklch(0.577 0.245 27.325);
      --destructive-foreground: oklch(0.98 0 0);
      --border: oklch(0.91 0.03 350);
      --input: oklch(0.91 0.03 350);
      --ring: oklch(0.62 0.25 350);
      --gradient-hero:
        radial-gradient(55% 45% at 18% 28%, oklch(0.9 0.06 350 / 0.4), transparent 70%),
        radial-gradient(45% 40% at 85% 22%, oklch(0.836 0.083 228.9 / 0.45), transparent 70%),
        radial-gradient(50% 45% at 70% 90%, oklch(0.918 0.033 296.8 / 0.55), transparent 70%),
        radial-gradient(45% 40% at 22% 92%, oklch(0.929 0.089 164.6 / 0.5), transparent 70%),
        radial-gradient(40% 35% at 50% 55%, oklch(0.929 0.071 84.6 / 0.35), transparent 70%);
      --shadow-composer:
        0 30px 80px -30px oklch(0.62 0.25 350 / 0.4),
        0 2px 0 0 oklch(1 0 0 / 0.6) inset;
    }

    * {
      box-sizing: border-box;
      border-color: var(--border);
    }

    html {
      scroll-behavior: smooth;
      font-family: "Manrope", ui-sans-serif, system-ui, sans-serif;
      overflow-x: hidden;
      max-width: 100%;
    }

    body {
      margin: 0;
      background-color: var(--background);
      color: var(--foreground);
      font-family: "Manrope", ui-sans-serif, system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
      max-width: 100%;
    }

    .no-scrollbar::-webkit-scrollbar {
      display: none;
    }
    .no-scrollbar {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }

    .font-display {
      font-family: "Instrument Serif", Georgia, serif;
    }

    .bg-hero {
      background-image: var(--gradient-hero);
    }

    .shadow-composer {
      box-shadow: var(--shadow-composer);
    }

    .marquee {
      animation: marquee 40s linear infinite;
    }

    @keyframes marquee {
      from {
        transform: translateX(0);
      }
      to {
        transform: translateX(-50%);
      }
    }

    .app-wave-anchor {
      position: absolute;
      transform: translate(-50%, -50%);
      will-change: left, top;
    }

    .app-wave-card {
      box-shadow:
        0 14px 32px -10px oklch(0.28 0.06 350 / 0.14),
        0 2px 6px -1px oklch(0.28 0.06 350 / 0.06);
      transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease;
    }

    .app-wave-anchor:hover {
      z-index: 30;
    }

    .app-wave-anchor:hover .app-wave-card {
      transform: scale(1.12);
      box-shadow:
        0 20px 38px -10px oklch(0.62 0.25 350 / 0.24),
        0 4px 10px -2px oklch(0.28 0.06 350 / 0.1);
    }

    .hero-sky-stage {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }

    .hero-sky-cloud {
      position: absolute;
      top: 0;
      left: 0;
      will-change: transform;
      pointer-events: auto;
      cursor: pointer;
      user-select: none;
      -webkit-user-select: none;
    }

    .hero-sky-cloud-inner {
      display: block;
      transition: transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1), filter 260ms ease;
    }

    .hero-sky-cloud:hover .hero-sky-cloud-inner {
      transform: scale(1.16) translateY(-8px) rotate(-4deg);
    }

    .hero-sky-cloud.is-booped .hero-sky-cloud-inner {
      transform: scale(1.24, 0.88) translateY(-14px);
    }

    .hero-sky-aurora {
      position: absolute;
      inset: -12%;
      pointer-events: none;
      opacity: 0.62;
      animation: hero-aurora-drift 18s ease-in-out infinite alternate;
      background:
        radial-gradient(36% 38% at 18% 24%, rgba(255, 138, 198, 0.34), transparent 72%),
        radial-gradient(34% 36% at 82% 20%, rgba(74, 184, 255, 0.32), transparent 72%),
        radial-gradient(38% 40% at 74% 82%, rgba(182, 107, 255, 0.30), transparent 72%),
        radial-gradient(34% 36% at 24% 84%, rgba(107, 231, 240, 0.30), transparent 72%),
        radial-gradient(30% 30% at 50% 48%, rgba(255, 201, 40, 0.22), transparent 70%);
    }

    @keyframes hero-aurora-drift {
      0% {
        transform: translate3d(-2%, -1.5%, 0) scale(1);
      }
      50% {
        transform: translate3d(2%, 1.5%, 0) scale(1.04);
      }
      100% {
        transform: translate3d(-1.5%, 2%, 0) scale(1.02);
      }
    }

    .upi-stage-aurora {
      position: absolute;
      inset: -15%;
      pointer-events: none;
      opacity: 0.78;
      animation: hero-aurora-drift 16s ease-in-out infinite alternate;
      background:
        radial-gradient(42% 44% at 72% 32%, rgba(255, 138, 198, 0.34), transparent 70%),
        radial-gradient(38% 40% at 84% 74%, rgba(74, 184, 255, 0.28), transparent 70%),
        radial-gradient(36% 36% at 54% 78%, rgba(89, 230, 106, 0.22), transparent 72%),
        radial-gradient(34% 34% at 62% 20%, rgba(255, 201, 40, 0.22), transparent 70%);
    }

    .upi-orbit-ring {
      position: absolute;
      border-radius: 9999px;
      border: 1.5px dashed oklch(0.62 0.25 350 / 0.18);
      pointer-events: none;
      animation: upi-orbit-spin 42s linear infinite;
    }

    .upi-orbit-ring-reverse {
      border-color: rgba(74, 184, 255, 0.22);
      animation-direction: reverse;
      animation-duration: 56s;
    }

    @keyframes upi-orbit-spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }

    .upi-phone-float {
      animation: upi-phone-bob 5.6s ease-in-out infinite;
      will-change: transform;
    }

    @keyframes upi-phone-bob {
      0%, 100% {
        transform: translate3d(0, 0px, 0);
      }
      50% {
        transform: translate3d(0, -10px, 0);
      }
    }

    .upi-phone-tilt {
      transition: transform 280ms cubic-bezier(0.16, 1, 0.3, 1);
      transform-style: preserve-3d;
      will-change: transform;
    }

    .upi-mascot-floater {
      animation: upi-mascot-bob var(--bob-dur, 4.4s) ease-in-out var(--bob-delay, 0s) infinite;
      will-change: transform;
      cursor: pointer;
    }

    @keyframes upi-mascot-bob {
      0%, 100% {
        transform: translate3d(0, 0px, 0) rotate(var(--rest-rot, 0deg));
      }
      50% {
        transform: translate3d(0, -9px, 0) rotate(calc(var(--rest-rot, 0deg) + 4deg));
      }
    }

    .upi-mascot-img {
      transition: transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), filter 220ms ease;
      filter: drop-shadow(0 12px 18px rgba(32, 16, 44, 0.18));
    }

    .upi-mascot-floater:hover .upi-mascot-img {
      transform: scale(1.16) translateY(-4px) rotate(-5deg);
    }

    .upi-mascot-floater.is-booped .upi-mascot-img {
      transform: scale(1.24, 0.86) translateY(-10px);
    }

    .upi-chip-pill {
      transition: transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease, border-color 260ms ease;
    }

    .upi-chip-pill.is-spotlight {
      transform: scale(1.06) translateY(-2px);
      border-color: oklch(0.62 0.25 350 / 0.55);
      box-shadow: 0 14px 32px -10px oklch(0.62 0.25 350 / 0.34), 0 0 0 3px oklch(0.62 0.25 350 / 0.12);
    }

    .upi-step-card {
      transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease;
    }

    .upi-step-card.is-active {
      background-color: rgba(255, 255, 255, 0.94);
      border-color: oklch(0.62 0.25 350 / 0.35);
      box-shadow: 0 14px 32px -16px oklch(0.28 0.06 350 / 0.18), 0 0 0 1px oklch(0.62 0.25 350 / 0.08);
    }

    .upi-pulse-dot {
      animation: upi-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
    }

    @keyframes upi-ping {
      75%, 100% {
        transform: scale(2.1);
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .hero-sky-aurora,
      .upi-stage-aurora,
      .upi-orbit-ring,
      .upi-phone-float,
      .upi-mascot-floater,
      .upi-pulse-dot {
        animation: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="min-h-screen w-full overflow-x-hidden bg-background text-foreground">
    <!-- Nav -->
    <header class="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4">
        <a href="/" class="flex items-center gap-2.5">
          <span class="grid h-9 w-9 aspect-square shrink-0 place-items-center overflow-hidden rounded-[8px] bg-primary">
            <img src="/assets/aistudio/bgrvl__1__91c6b4d1.png" alt="Windface logo" class="h-8 w-8 aspect-square object-contain" />
          </span>
          <span class="text-lg font-bold tracking-tight">Windface</span>
        </a>
        <nav class="hidden gap-8 text-sm text-muted-foreground md:flex">
          <a href="#apps" class="hover:text-foreground">Apps</a>
          <a href="#nudges" class="hover:text-foreground">Nudges</a>
          <a href="#privacy" class="hover:text-foreground">Privacy</a>
          <a href="#integrations" class="hover:text-foreground">Integrations</a>
        </nav>
        <a href="/dashboard" class="rounded-full bg-primary px-4 py-2 text-xs sm:px-5 sm:text-sm font-semibold text-primary-foreground hover:opacity-90">Get started</a>
      </div>
    </header>

    <!-- Hero -->
    <section id="start" class="relative overflow-hidden">
      <div class="absolute inset-0 bg-hero"></div>
      <div class="hero-sky-aurora" aria-hidden="true"></div>

      <!-- Kinetic Multi-Depth Colorful Plushie Cloud Sky Background -->
      <div id="hero-plushie-sky" class="hero-sky-stage" aria-hidden="true"></div>

      <!-- Soft Center Readability Veil so Headline & Composer Stay Crisp -->
      <div
        class="pointer-events-none absolute inset-0"
        style="background: radial-gradient(56% 52% at 50% 48%, rgba(254, 248, 250, 0.52) 0%, rgba(254, 248, 250, 0.14) 68%, transparent 100%);"
        aria-hidden="true"
      ></div>

      <div class="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-14 text-center sm:px-6 md:pb-24 md:pt-28">
        <h1 class="mx-auto max-w-4xl font-display text-5xl leading-[0.96] tracking-tight sm:text-6xl md:text-8xl">
          Say it. <em class="text-lavender-ink">Windface</em> gets it done.
        </h1>
        <p class="mx-auto mt-4 sm:mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
          One AI agent for every Indian app — groceries, trains, cabs, hotels and bills. You talk, it orders, you pay with one tap.
        </p>

        <!-- Composer -->
        <div class="mt-8 sm:mt-12">
          <div class="mx-auto w-full max-w-3xl">
            <form
              id="homepage-composer-form"
              onsubmit="handleHomepageComposerSubmit(event)"
              class="rounded-3xl border border-border bg-card p-3 sm:p-4 shadow-composer"
            >
              <textarea
                id="homepage-composer-input"
                rows="3"
                oninput="handleHomepageInputChanged()"
                onkeydown="handleHomepageKeydown(event)"
                placeholder="Ask Windface a task, or share your delivery address & preferences to remember..."
                class="w-full resize-none bg-transparent px-1.5 pt-1 text-base sm:px-2 sm:text-lg text-foreground outline-none placeholder:text-muted-foreground"
              ></textarea>
              <div class="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onclick="window.location.href='/dashboard'"
                  aria-label="Attach"
                  class="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full border border-border text-foreground hover:bg-muted cursor-pointer"
                >
                  <!-- Plus -->
                  <svg class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14"/><path d="M12 5v14"/>
                  </svg>
                </button>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onclick="window.location.href='/dashboard'"
                    aria-label="Voice"
                    class="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
                  >
                    <!-- Mic -->
                    <svg class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                      <line x1="12" x2="12" y1="19" y2="22"/>
                    </svg>
                  </button>
                  <button
                    id="homepage-composer-submit"
                    type="submit"
                    aria-label="Send"
                    disabled
                    class="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    <!-- ArrowUp -->
                    <svg class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>
                    </svg>
                  </button>
                </div>
              </div>
            </form>
            <div class="mt-4 sm:mt-5 flex flex-wrap justify-center gap-1.5 sm:gap-2">
              <button type="button" onclick="setHomepageSuggestion('Order 2L Amul milk on Blinkit')" class="rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Order 2L Amul milk on Blinkit
              </button>
              <button type="button" onclick="setHomepageSuggestion('Book Tatkal to Lucknow on ConfirmTkt')" class="rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Book Tatkal to Lucknow on ConfirmTkt
              </button>
              <button type="button" onclick="setHomepageSuggestion('Rapido bike to office at 9:30')" class="rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Rapido bike to office at 9:30
              </button>
              <button type="button" onclick="setHomepageSuggestion('Recharge my Jio ₹299 plan')" class="rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Recharge my Jio ₹299 plan
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Marquee / Wave Motion Path -->
    <section id="apps" class="relative overflow-hidden border-y border-border bg-card py-12 md:py-24">
      <p class="mb-2 sm:mb-4 px-4 text-center text-xs sm:text-sm font-medium uppercase tracking-widest text-muted-foreground">Works on the apps you already use</p>
      <div id="homepage-wave-stage" class="relative mx-auto h-[190px] w-full max-w-[1600px] overflow-hidden sm:h-[230px] md:h-[300px]">
        <!-- Invisible SVG Wave Motion Path (no visible line drawn) -->
        <svg id="apps-wave-svg" class="pointer-events-none absolute inset-0 h-full w-full opacity-0" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">
          <path
            id="apps-wave-motion-path"
            d="M -110,76 C 120,76 265,182 445,226 C 585,260 725,248 910,184 C 1095,120 1245,102 1405,110 C 1475,114 1515,118 1550,122"
            fill="none"
            stroke="none"
          />
        </svg>

        <!-- Moving App Icons Container -->
        <div id="homepage-marquee-track" class="relative h-full w-full"></div>

        <!-- Soft Left/Right Edge Fade -->
        <div class="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r from-card to-transparent sm:w-12 md:w-24"></div>
        <div class="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-card to-transparent sm:w-12 md:w-24"></div>
      </div>
    </section>

    <!-- Pillars -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <h2 class="max-w-3xl font-display text-4xl leading-tight sm:text-5xl md:text-6xl">
        A friend who knows you <em class="text-muted-foreground">— and your taste.</em>
      </h2>

      <!-- Redesigned Instant UPI Checkout Phone & Mascots Showcase -->
      <div class="mt-8 sm:mt-12">
        <div
          id="upi-phone-showcase"
          class="relative overflow-hidden rounded-[32px] border border-border/90 bg-card shadow-[0_24px_70px_-34px_rgba(32,16,44,0.16)]"
        >
          <div class="upi-stage-aurora" aria-hidden="true"></div>

          <div class="relative z-10 grid grid-cols-1 items-center gap-10 px-5 py-8 sm:px-8 sm:py-12 md:grid-cols-12 md:gap-8 lg:px-14 lg:py-14">
            <!-- Left Column: Editorial Story + Animated Interactive Steps -->
            <div class="md:col-span-6 flex flex-col items-start min-w-0">
              <div class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/80 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-2xs backdrop-blur-md">
                <span class="relative flex h-2 w-2">
                  <span class="upi-pulse-dot absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span class="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
                </span>
                <span>Instant UPI Checkout</span>
              </div>

              <h3 class="mt-4 font-display text-4xl leading-[1.04] tracking-tight sm:text-5xl lg:text-[54px]">
                One tap on your phone <em class="text-muted-foreground">— when the cart is ready.</em>
              </h3>

              <p class="mt-3.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Windface builds your cart, applies the best coupon, and sends a live merchant UPI QR straight into chat. You only tap to approve.
              </p>

              <!-- Interactive 3-Step Mascot Journey -->
              <div class="mt-6 w-full space-y-2.5" id="upi-showcase-steps" role="tablist" aria-label="How Instant UPI Checkout works">
                <button
                  type="button"
                  role="tab"
                  aria-selected="true"
                  onclick="setUpiShowcaseStep(0, true)"
                  class="upi-step-card is-active group flex w-full items-center gap-3.5 rounded-2xl border border-border/70 bg-white/60 p-3 text-left backdrop-blur-sm cursor-pointer hover:bg-white/90"
                >
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FF8AC6]/35 bg-[#FFE8F4]/80">
                    <img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015256-xigABOHKIATRxx7q7fwKvqSRjKIluk.png" alt="Rose Windface mascot" class="h-8 w-8 object-contain" loading="lazy" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-sm font-semibold text-foreground">Cart &amp; details filled for you</span>
                      <span class="shrink-0 whitespace-nowrap rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">Step 1</span>
                    </div>
                    <p class="mt-0.5 text-xs text-muted-foreground">Uses saved address, passenger details, and coupons automatically.</p>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  onclick="setUpiShowcaseStep(1, true)"
                  class="upi-step-card group flex w-full items-center gap-3.5 rounded-2xl border border-border/70 bg-white/60 p-3 text-left backdrop-blur-sm cursor-pointer hover:bg-white/90"
                >
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#4AB8FF]/35 bg-[#E2F4FF]/80">
                    <img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015261-oVS5HgpM0sQaq0BGeQieHvbWI3biaq.png" alt="Sky Windface mascot" class="h-8 w-8 object-contain" loading="lazy" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-sm font-semibold text-foreground">Verified UPI QR drops in chat</span>
                      <span class="shrink-0 whitespace-nowrap rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">Step 2</span>
                    </div>
                    <p class="mt-0.5 text-xs text-muted-foreground">Exact merchant VPA and rupee total — scan or tap directly.</p>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  onclick="setUpiShowcaseStep(2, true)"
                  class="upi-step-card group flex w-full items-center gap-3.5 rounded-2xl border border-border/70 bg-white/60 p-3 text-left backdrop-blur-sm cursor-pointer hover:bg-white/90"
                >
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#59E66A]/35 bg-[#E2FCE6]/80">
                    <img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015260-LAKLigbjhIWXPofEeIY1uIaIQMVYaA.png" alt="Matcha Windface mascot" class="h-8 w-8 object-contain" loading="lazy" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-sm font-semibold text-foreground">Approve in Google Pay or PhonePe</span>
                      <span class="shrink-0 whitespace-nowrap rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">Step 3</span>
                    </div>
                    <p class="mt-0.5 text-xs text-muted-foreground">No saved cards or PINs shared — your UPI app stays in control.</p>
                  </div>
                </button>
              </div>

              <!-- UPI App Trust Row + CTA -->
              <div class="mt-6 flex flex-wrap items-center gap-2">
                <a
                  href="/dashboard"
                  class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground shadow-composer transition hover:opacity-90 active:scale-[0.98]"
                >
                  <span>Try 1-tap UPI</span>
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </a>
                <span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-white/85 px-2.5 py-1.5 text-[11px] font-semibold text-foreground shadow-2xs">
                  <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"/></svg>
                  <span>GPay</span>
                </span>
                <span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-white/85 px-2.5 py-1.5 text-[11px] font-semibold text-foreground shadow-2xs">
                  <svg class="h-3.5 w-3.5 shrink-0 rounded-full" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ffffff"/><path fill="#5F259F" d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243C1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433m-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"/></svg>
                  <span>PhonePe</span>
                </span>
              </div>
            </div>

            <!-- Right Column: Interactive Animated Phone Stage + Floating Windface Mascots -->
            <div
              id="upi-phone-stage"
              class="md:col-span-6 relative flex min-h-[470px] sm:min-h-[530px] items-center justify-center py-8 select-none"
            >
              <!-- Decorative Orbit Rings -->
              <div class="upi-orbit-ring h-[310px] w-[310px] sm:h-[370px] sm:w-[370px]" aria-hidden="true"></div>
              <div class="upi-orbit-ring upi-orbit-ring-reverse h-[240px] w-[240px] sm:h-[290px] sm:w-[290px]" aria-hidden="true"></div>

              <!-- Soft Center Glow Behind Phone -->
              <div
                class="pointer-events-none absolute h-64 w-64 sm:h-72 sm:w-72 rounded-full blur-3xl opacity-60"
                style="background: radial-gradient(circle, rgba(255, 138, 198, 0.55) 0%, rgba(182, 107, 255, 0.25) 55%, transparent 75%);"
                aria-hidden="true"
              ></div>

              <!-- Floating Mascot 1: Rose (Top Left) + Live QR Chip -->
              <button
                type="button"
                class="upi-mascot-floater absolute -left-2 sm:-left-1 lg:left-2 top-0 sm:top-2 z-20 flex flex-col items-start gap-1 rounded-2xl bg-transparent border-0 p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style="--bob-dur: 4.2s; --bob-delay: 0s; --rest-rot: -6deg;"
                onclick="boopShowcaseMascot(this)"
                aria-label="Boop Rose Windface mascot"
                title="Boop Rose!"
              >
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015256-xigABOHKIATRxx7q7fwKvqSRjKIluk.png"
                  alt=""
                  class="upi-mascot-img h-12 w-14 sm:h-14 sm:w-16 lg:h-16 lg:w-20 object-contain"
                />
                <span
                  data-upi-chip="0"
                  class="upi-chip-pill is-spotlight inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border/90 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-foreground shadow-md backdrop-blur-md"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-[#FF8AC6]"></span>
                  <span>Cart ready · ₹346</span>
                </span>
              </button>

              <!-- Floating Mascot 2: Sunny (Top Right) + 1-Tap Badge -->
              <button
                type="button"
                class="upi-mascot-floater absolute -right-2 sm:-right-1 lg:right-2 top-2 sm:top-4 z-20 flex flex-col items-end gap-1 rounded-2xl bg-transparent border-0 p-0 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style="--bob-dur: 4.8s; --bob-delay: 0.7s; --rest-rot: 7deg;"
                onclick="boopShowcaseMascot(this)"
                aria-label="Boop Sunny Windface mascot"
                title="Boop Sunny!"
              >
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015258-Abkrdxqz06meqSf30YXCnttEX1C6jp.png"
                  alt=""
                  class="upi-mascot-img h-12 w-14 sm:h-14 sm:w-16 lg:h-16 lg:w-20 object-contain"
                />
                <span
                  data-upi-chip="1"
                  class="upi-chip-pill inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border/90 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-foreground shadow-md backdrop-blur-md"
                >
                  <svg class="h-2.5 w-2.5 text-primary" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 3L6 13h6l-1.5 8L18 11h-6l1.5-8z"/></svg>
                  <span>Live UPI QR</span>
                </span>
              </button>

              <!-- Centerpiece Real Phone Mockup -->
              <div class="upi-phone-float relative z-10 flex items-center justify-center">
                <div id="upi-phone-tilt" class="upi-phone-tilt">
                  <img
                    src="/assets/upi-phone-mockup.png"
                    alt="Windface mobile app showing ConfirmTkt UPI Payment QR for ₹346.00 with Google Pay and PhonePe buttons"
                    class="w-[195px] sm:w-[210px] lg:w-[248px] h-auto object-contain drop-shadow-[0_28px_46px_rgba(32,16,44,0.26)]"
                  />
                </div>
              </div>

              <!-- Floating Mascot 3: Sky (Bottom Left) -->
              <button
                type="button"
                class="upi-mascot-floater absolute -left-2 sm:-left-1 lg:left-2 bottom-1 sm:bottom-3 z-20 flex flex-col items-start gap-1 rounded-2xl bg-transparent border-0 p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style="--bob-dur: 5.1s; --bob-delay: 1.2s; --rest-rot: -4deg;"
                onclick="boopShowcaseMascot(this)"
                aria-label="Boop Sky Windface mascot"
                title="Boop Sky!"
              >
                <span
                  data-upi-chip="1"
                  class="upi-chip-pill inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border/90 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-foreground shadow-md backdrop-blur-md"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-[#4AB8FF]"></span>
                  <span>ConfirmTkt</span>
                </span>
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015261-oVS5HgpM0sQaq0BGeQieHvbWI3biaq.png"
                  alt=""
                  class="upi-mascot-img h-12 w-14 sm:h-14 sm:w-16 lg:h-16 lg:w-20 object-contain"
                />
              </button>

              <!-- Floating Mascot 4: Matcha (Bottom Right) + Paid Chip -->
              <button
                type="button"
                class="upi-mascot-floater absolute -right-2 sm:-right-1 lg:right-2 bottom-0 sm:bottom-2 z-20 flex flex-col items-end gap-1 rounded-2xl bg-transparent border-0 p-0 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style="--bob-dur: 4.5s; --bob-delay: 0.4s; --rest-rot: 5deg;"
                onclick="boopShowcaseMascot(this)"
                aria-label="Boop Matcha Windface mascot"
                title="Boop Matcha!"
              >
                <span
                  data-upi-chip="2"
                  class="upi-chip-pill inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border/90 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-foreground shadow-md backdrop-blur-md"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  <span>1-Tap Approve</span>
                </span>
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015260-LAKLigbjhIWXPofEeIY1uIaIQMVYaA.png"
                  alt=""
                  class="upi-mascot-img h-12 w-14 sm:h-14 sm:w-16 lg:h-16 lg:w-20 object-contain"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Nudges -->
    <section id="nudges" class="border-y border-border bg-blush py-16 md:py-24">
      <div class="mx-auto grid max-w-7xl items-center gap-10 sm:gap-14 px-4 sm:px-6 md:grid-cols-2">
        <div>
          <span class="inline-flex items-center gap-2 text-xs sm:text-sm uppercase tracking-widest text-muted-foreground">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Nudges
          </span>
          <h2 class="mt-3 sm:mt-4 font-display text-4xl leading-tight sm:text-5xl md:text-6xl">Set it once. It happens every day.</h2>
          <p class="mt-4 sm:mt-6 max-w-md text-base sm:text-lg text-muted-foreground">
            Milk from Blinkit at 8 AM. Pizza from Domino's every Friday. Your recharge on the 1st. Windface runs your routine and asks only for a UPI tap.
          </p>
        </div>
        <div id="homepage-nudges-list" class="space-y-3 min-w-0"></div>
      </div>
    </section>

    <!-- Privacy -->
    <section id="privacy" class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-3xl border border-border bg-card p-6 sm:p-8 md:col-span-2">
          <!-- ShieldCheck -->
          <svg class="h-8 w-8 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
            <path d="m9 12 2 2 4-4"/>
          </svg>
          <h3 class="mt-5 sm:mt-6 font-display text-3xl sm:text-4xl">Your memory, your rules.</h3>
          <p class="mt-3 max-w-lg text-sm sm:text-base text-muted-foreground">Save your personal profile, delivery addresses, phone numbers, and standing preferences in Agent Memory. Edit or clear anything in one click.</p>
          <div class="mt-5 sm:mt-6 flex flex-wrap gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs sm:text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Personal profile
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs sm:text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              Delivery address
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs sm:text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              Login numbers
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs sm:text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              Standing rules
            </span>
          </div>
        </div>
        <div class="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <!-- Plug -->
          <svg class="h-8 w-8 text-lavender-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>
          </svg>
          <h3 class="mt-5 sm:mt-6 font-display text-3xl sm:text-4xl">Control centre</h3>
          <ul class="mt-4 space-y-3 text-sm">
            <li class="flex items-center gap-2">
              <svg class="h-4 w-4 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              See every site login
            </li>
            <li class="flex items-center gap-2">
              <svg class="h-4 w-4 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              Manage memory &amp; data
            </li>
            <li class="flex items-center gap-2">
              <svg class="h-4 w-4 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              Revoke any permission
            </li>
            <li class="flex items-center gap-2">
              <svg class="h-4 w-4 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              Payment approvals log
            </li>
          </ul>
        </div>
      </div>
      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <div class="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
          <svg class="h-7 w-7 text-babyblue-ink shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/>
            <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>
          </svg>
          <p class="text-sm sm:text-base"><span class="font-semibold">One-click UPI.</span> <span class="text-muted-foreground">Approve from GPay, PhonePe or Paytm.</span></p>
        </div>
        <div class="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
          <svg class="h-7 w-7 text-peach-ink shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
            <path d="M15 18H9"/>
            <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
            <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
          </svg>
          <p class="text-sm sm:text-base"><span class="font-semibold">Cash on delivery.</span> <span class="text-muted-foreground">Supported across multiple Indian sites.</span></p>
        </div>
      </div>
    </section>

    <!-- Integrations -->
    <section id="integrations" class="border-t border-border bg-card py-16 md:py-24">
      <div class="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 class="font-display text-4xl sm:text-5xl md:text-6xl">${total}+ integrations.</h2>
        <p class="mt-2 sm:mt-3 text-base sm:text-lg text-muted-foreground">Beyond shopping — Windface plugs into your work and life tools too.</p>
        <div id="homepage-integration-tabs" class="mt-6 sm:mt-10 flex overflow-x-auto pb-2 gap-2 sm:flex-wrap no-scrollbar"></div>
        <div id="homepage-integration-grid" class="mt-6 sm:mt-8 grid gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3"></div>
      </div>
    </section>

    <!-- CTA -->
    <section class="relative overflow-hidden">
      <div class="absolute inset-0 bg-hero"></div>
      <div class="relative mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-24 text-center">
        <h2 class="font-display text-4xl sm:text-5xl md:text-7xl">Just ask it to do something!</h2>
        <div class="mt-7 sm:mt-9">
          <a href="/dashboard" class="inline-block rounded-full bg-primary px-7 py-3.5 sm:px-8 sm:py-4 text-base sm:text-lg font-semibold text-primary-foreground shadow-composer hover:opacity-90 transition">Start talking to Windface</a>
        </div>
      </div>
    </section>

    <footer class="border-t border-border py-8 text-center text-sm text-muted-foreground">
      © 2026 Windface
    </footer>
  </div>

  <script>
    const HOMEPAGE_INTEGRATIONS = ${integrationsJsonStr};

    const INDIAN_APPS = [
      { name: "Blinkit", domain: "blinkit.com" },
      { name: "Zepto", domain: "zeptonow.com" },
      { name: "JioMart", domain: "jiomart.com" },
      { name: "Flipkart", domain: "flipkart.com" },
      { name: "Amazon", domain: "amazon.in" },
      { name: "ConfirmTkt", domain: "confirmtkt.com" },
      { name: "MakeMyTrip", domain: "makemytrip.com" },
      { name: "OYO", domain: "oyorooms.com" },
      { name: "ixigo", domain: "ixigo.com" },
      { name: "Rapido", domain: "rapido.bike" },
      { name: "Ola", domain: "ola.com" },
      { name: "redBus", domain: "redbus.in" },
      { name: "Domino's", domain: "dominos.co.in" },
      { name: "Swiggy", domain: "swiggy.com" },
    ];

    const NUDGES = [
      { time: "8:00 AM", title: "Daily milk & bread", app: "Blinkit", domain: "blinkit.com", note: "Paid via UPI · ₹84", chip: "bg-mint text-mint-ink" },
      { time: "Fri 8:30 PM", title: "Farmhouse pizza takeaway", app: "Domino's", domain: "dominos.co.in", note: "Cash on delivery", chip: "bg-peach text-peach-ink" },
      { time: "1st of month", title: "Mobile recharge ₹299", app: "MyJio", domain: "jio.com", note: "One-tap UPI", chip: "bg-babyblue text-babyblue-ink" },
      { time: "Mon 9:15 AM", title: "Cab to office", app: "Ola", domain: "olacabs.com", note: "Auto-booked", chip: "bg-lavender text-lavender-ink" },
    ];

    let activeCatIndex = 0;

    function logoUrl(domain) {
      if (!domain) return "";
      if (domain.startsWith("/") || domain.startsWith("http")) return domain;
      if (domain === "ola.com" || domain === "olacabs.com" || domain === "book.olacabs.com") return "/assets/ola-logo.png";
      if (domain === "jio.com" || domain === "myjio") return "/assets/jio-logo.png";
      if (domain === "redbus.in" || domain === "redbus.com") return "/assets/redbus-logo.png";
      if (domain === "jiomart.com") return "/assets/jiomart-logo.png";
      if (domain === "dominos.co.in" || domain === "dominos.com") return "/assets/dominos-logo.png";
      return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(domain) + "&sz=128";
    }

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function handleLogoError(imgEl) {
      if (!imgEl) return;
      imgEl.style.display = "none";
      if (imgEl.nextElementSibling) {
        imgEl.nextElementSibling.style.display = "grid";
      }
    }

    function renderLogoHtml(domain, name, sizeClass) {
      const sz = sizeClass || "h-8 w-8";
      const initial = escapeHtml((name || "W")[0]);
      if (domain) {
        return (
          '<img src="' + logoUrl(domain) + '" alt="' + escapeHtml(name) + ' logo" loading="lazy" class="' + sz + ' rounded-lg object-contain" onerror="handleLogoError(this)" />' +
          '<div class="' + sz + ' place-items-center rounded-lg bg-muted text-xs font-bold text-foreground" style="display:none">' + initial + '</div>'
        );
      }
      return '<div class="' + sz + ' grid place-items-center rounded-lg bg-muted text-xs font-bold text-foreground">' + initial + '</div>';
    }

    let waveAnimFrameId = null;

    function renderMarquee() {
      const track = document.getElementById("homepage-marquee-track");
      const pathEl = document.getElementById("apps-wave-motion-path");
      if (!track) return;

      track.innerHTML = INDIAN_APPS
        .map(function (a) {
          return (
            '<div class="app-wave-anchor group cursor-pointer p-1.5 sm:p-2">' +
            '<div class="app-wave-card flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-border bg-background p-2 sm:p-2.5 md:h-16 md:w-16 md:p-3">' +
            renderLogoHtml(a.domain, a.name, "h-7 w-7 sm:h-9 sm:w-9 md:h-10 md:w-10") +
            '</div>' +
            '<span class="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100">' +
            escapeHtml(a.name) +
            '</span>' +
            '</div>'
          );
        })
        .join("");

      if (!pathEl || typeof pathEl.getTotalLength !== "function") return;
      const nodes = Array.from(track.querySelectorAll(".app-wave-anchor"));
      const count = nodes.length;
      if (!count) return;

      const totalLen = pathEl.getTotalLength();
      let isIconHovered = false;
      nodes.forEach(function (node) {
        node.addEventListener("mouseenter", function () { isIconHovered = true; });
        node.addEventListener("mouseleave", function () { isIconHovered = false; });
      });

      let phase = 0;
      let lastTs = performance.now();

      function stepWave(now) {
        const dt = Math.min(64, Math.max(0, now - lastTs));
        lastTs = now;
        const speed = isIconHovered ? 0 : 0.000028;
        phase = (phase + dt * speed) % 1;
        const isMobile = window.innerWidth < 640;

        for (let i = 0; i < count; i++) {
          const u = (i / count + phase) % 1;
          const pt = pathEl.getPointAtLength(u * totalLen);
          const rawXPct = (pt.x / 1440) * 100;
          const xPct = isMobile ? (rawXPct - 50) * 1.85 + 50 : rawXPct;
          const yPct = (pt.y / 300) * 100;
          const el = nodes[i];
          el.style.left = xPct.toFixed(3) + "%";
          el.style.top = yPct.toFixed(3) + "%";
        }
        waveAnimFrameId = requestAnimationFrame(stepWave);
      }

      if (waveAnimFrameId) cancelAnimationFrame(waveAnimFrameId);
      waveAnimFrameId = requestAnimationFrame(stepWave);
    }

    function renderNudges() {
      const list = document.getElementById("homepage-nudges-list");
      if (!list) return;
      list.innerHTML = NUDGES.map(function (n) {
        return (
          '<div class="flex items-center gap-3 sm:gap-4 rounded-2xl border border-border bg-card p-3.5 sm:p-4">' +
          '<div class="rounded-xl bg-background p-2 shrink-0">' + renderLogoHtml(n.domain, n.app, "h-8 w-8") + '</div>' +
          '<div class="flex-1 min-w-0">' +
          '<p class="font-semibold text-sm sm:text-base truncate">' + escapeHtml(n.title) + '</p>' +
          '<p class="text-xs sm:text-sm text-muted-foreground truncate">' + escapeHtml(n.app) + ' · ' + escapeHtml(n.note) + '</p>' +
          '</div>' +
          '<span class="rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold shrink-0 whitespace-nowrap ' + n.chip + '">' + escapeHtml(n.time) + '</span>' +
          '</div>'
        );
      }).join("");
    }

    function setHomepageCategory(idx) {
      activeCatIndex = idx;
      renderIntegrations();
    }

    function renderIntegrations() {
      const tabsEl = document.getElementById("homepage-integration-tabs");
      const gridEl = document.getElementById("homepage-integration-grid");
      if (!tabsEl || !gridEl) return;

      tabsEl.innerHTML = HOMEPAGE_INTEGRATIONS.map(function (c, i) {
        const activeClass =
          i === activeCatIndex
            ? "bg-babyblue-ink text-primary-foreground"
            : "bg-muted text-foreground hover:bg-secondary";
        const count = Array.isArray(c.apps) ? c.apps.length : 0;
        return (
          '<button type="button" onclick="setHomepageCategory(' + i + ')" class="rounded-full px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium transition cursor-pointer shrink-0 whitespace-nowrap ' + activeClass + '">' +
          escapeHtml(c.name) + ' <span class="opacity-60">' + count + '</span>' +
          '</button>'
        );
      }).join("");

      const currentApps = (HOMEPAGE_INTEGRATIONS[activeCatIndex] && HOMEPAGE_INTEGRATIONS[activeCatIndex].apps) || [];
      gridEl.innerHTML = currentApps
        .map(function (a) {
          return (
            '<div class="flex gap-3.5 sm:gap-4 rounded-2xl border border-border bg-background p-4 sm:p-5">' +
            renderLogoHtml(a.domain, a.name, "h-9 w-9 sm:h-10 sm:w-10 shrink-0") +
            '<div class="min-w-0">' +
            '<p class="font-semibold text-sm sm:text-base">' + escapeHtml(a.name) + '</p>' +
            '<p class="mt-0.5 sm:mt-1 text-xs sm:text-sm text-muted-foreground">' + escapeHtml(a.desc) + '</p>' +
            '</div>' +
            '</div>'
          );
        })
        .join("");
    }

    function handleHomepageInputChanged() {
      const input = document.getElementById("homepage-composer-input");
      const btn = document.getElementById("homepage-composer-submit");
      if (!input || !btn) return;
      btn.disabled = !String(input.value || "").trim();
    }

    function setHomepageSuggestion(text) {
      const input = document.getElementById("homepage-composer-input");
      if (!input) return;
      input.value = text;
      handleHomepageInputChanged();
      input.focus();
    }

    function handleHomepageKeydown(e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleHomepageComposerSubmit(e);
      }
    }

    function handleHomepageComposerSubmit(e) {
      if (e) e.preventDefault();
      const input = document.getElementById("homepage-composer-input");
      const val = String((input && input.value) || "").trim();
      if (!val) return;
      window.location.href = "/dashboard?prompt=" + encodeURIComponent(val);
    }

    let upiShowcaseStepIdx = 0;
    let upiShowcaseTimer = null;

    function setUpiShowcaseStep(idx, fromUser) {
      upiShowcaseStepIdx = idx;
      const stepCards = document.querySelectorAll("#upi-showcase-steps .upi-step-card");
      stepCards.forEach(function (card, i) {
        const active = i === idx;
        card.classList.toggle("is-active", active);
        card.setAttribute("aria-selected", active ? "true" : "false");
      });

      const chips = document.querySelectorAll("#upi-phone-stage [data-upi-chip]");
      chips.forEach(function (chip) {
        const target = Number(chip.getAttribute("data-upi-chip"));
        chip.classList.toggle("is-spotlight", target === idx);
      });

      if (fromUser && upiShowcaseTimer) {
        clearInterval(upiShowcaseTimer);
        upiShowcaseTimer = setInterval(function () {
          setUpiShowcaseStep((upiShowcaseStepIdx + 1) % 3, false);
        }, 4200);
      }
    }

    function boopShowcaseMascot(el) {
      if (!el) return;
      el.classList.remove("is-booped");
      void el.offsetWidth;
      el.classList.add("is-booped");
      setTimeout(function () { el.classList.remove("is-booped"); }, 260);
    }

    function initUpiPhoneShowcase() {
      const stage = document.getElementById("upi-phone-stage");
      const phoneTilt = document.getElementById("upi-phone-tilt");
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setUpiShowcaseStep(0, false);

      if (!reduceMotion) {
        upiShowcaseTimer = setInterval(function () {
          setUpiShowcaseStep((upiShowcaseStepIdx + 1) % 3, false);
        }, 3600);
      }

      if (stage && phoneTilt && !reduceMotion) {
        stage.addEventListener("pointermove", function (e) {
          const rect = stage.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
          const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
          const rotY = nx * 12;
          const rotX = -ny * 8;
          phoneTilt.style.transform =
            "perspective(900px) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) scale(1.02)";
        }, { passive: true });

        stage.addEventListener("pointerleave", function () {
          phoneTilt.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)";
        });
      }
    }

    const WINDFACE_PLUSHIES = [
      {
        id: "rose",
        name: "Rose",
        vibe: "Your everyday Windface companion",
        swatch: "#FF8AC6",
        glow: "rgba(255, 138, 198, 0.36)",
        halo: "rgba(255, 138, 198, 0.52)",
        tintBg: "rgba(255, 232, 244, 0.72)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015256-xigABOHKIATRxx7q7fwKvqSRjKIluk.png"
      },
      {
        id: "sunny",
        name: "Sunny",
        vibe: "Morning groceries & instant reorders",
        swatch: "#FFC928",
        glow: "rgba(255, 201, 40, 0.30)",
        halo: "rgba(255, 201, 40, 0.48)",
        tintBg: "rgba(255, 247, 214, 0.76)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015258-Abkrdxqz06meqSf30YXCnttEX1C6jp.png"
      },
      {
        id: "tangerine",
        name: "Tangerine",
        vibe: "Hot food orders & dinner cravings",
        swatch: "#FF7A29",
        glow: "rgba(255, 122, 41, 0.30)",
        halo: "rgba(255, 122, 41, 0.46)",
        tintBg: "rgba(255, 236, 222, 0.76)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015259-ZodY17tdGQbEygBtunsh6d9hulN9BG.png"
      },
      {
        id: "sky",
        name: "Sky",
        vibe: "Trains, flights & effortless travel",
        swatch: "#4AB8FF",
        glow: "rgba(74, 184, 255, 0.30)",
        halo: "rgba(74, 184, 255, 0.48)",
        tintBg: "rgba(226, 244, 255, 0.76)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015261-oVS5HgpM0sQaq0BGeQieHvbWI3biaq.png"
      },
      {
        id: "violet",
        name: "Violet",
        vibe: "Late-night errands & smart nudges",
        swatch: "#B66BFF",
        glow: "rgba(182, 107, 255, 0.32)",
        halo: "rgba(182, 107, 255, 0.48)",
        tintBg: "rgba(241, 231, 255, 0.76)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015263-SIegBuAQ0mmMEyKvkn60hO5w8UU1Z2.png"
      },
      {
        id: "lemon",
        name: "Lemon",
        vibe: "Quick bill pay & flash deals",
        swatch: "#D8F268",
        glow: "rgba(216, 242, 104, 0.34)",
        halo: "rgba(216, 242, 104, 0.52)",
        tintBg: "rgba(247, 252, 220, 0.80)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015281-vf2mIBmkfZW2523QJeeGa0eIgrLeEe.png"
      },
      {
        id: "mint",
        name: "Mint",
        vibe: "Calm checkouts & saved sessions",
        swatch: "#6BE7F0",
        glow: "rgba(107, 231, 240, 0.32)",
        halo: "rgba(107, 231, 240, 0.50)",
        tintBg: "rgba(224, 252, 254, 0.78)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015276-RcQ5Hu78gdyEb6dbDjmO9rsbZsaN7m.png"
      },
      {
        id: "matcha",
        name: "Matcha",
        vibe: "Fresh staples & daily essentials",
        swatch: "#59E66A",
        glow: "rgba(89, 230, 106, 0.28)",
        halo: "rgba(89, 230, 106, 0.46)",
        tintBg: "rgba(226, 252, 230, 0.78)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015260-LAKLigbjhIWXPofEeIY1uIaIQMVYaA.png"
      },
      {
        id: "peach",
        name: "Peach",
        vibe: "Weekend bookings & cozy plans",
        swatch: "#F6958E",
        glow: "rgba(246, 149, 142, 0.32)",
        halo: "rgba(246, 149, 142, 0.50)",
        tintBg: "rgba(254, 235, 232, 0.78)",
        src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/1000015269-rvfxUHLXL1FXFNvHur0j3nCdeaWmuG.png"
      }
    ];

    let heroSkyRafId = null;

    function initHeroPlushieSky() {
      const stage = document.getElementById("hero-plushie-sky");
      const heroSection = document.getElementById("start");
      if (!stage || !heroSection) return;

      if (heroSkyRafId) {
        cancelAnimationFrame(heroSkyRafId);
        heroSkyRafId = null;
      }

      // 9 colorful plushie clouds choreographed across top sky, mid-flanks, and bottom horizon
      const cloudSpecs = [
        // Top sky band (above headline — crisp & colorful)
        { plushie: WINDFACE_PLUSHIES[0], xFrac: 0.08, yFrac: 0.03, size: 96,  speed:  16, amp: 9,  freq: 0.95, phase: 0.0, depth: 0.95, opacity: 0.92, tilt: -5 },
        { plushie: WINDFACE_PLUSHIES[1], xFrac: 0.34, yFrac: 0.02, size: 78,  speed: -12, amp: 8,  freq: 1.10, phase: 1.4, depth: 0.65, opacity: 0.85, tilt:  4 },
        { plushie: WINDFACE_PLUSHIES[3], xFrac: 0.64, yFrac: 0.03, size: 92,  speed:  14, amp: 10, freq: 0.86, phase: 2.6, depth: 0.90, opacity: 0.90, tilt: -4 },
        { plushie: WINDFACE_PLUSHIES[2], xFrac: 0.86, yFrac: 0.06, size: 84,  speed: -15, amp: 9,  freq: 1.02, phase: 3.8, depth: 0.80, opacity: 0.88, tilt:  6 },
        // Mid-sky dreamy parallax layer
        { plushie: WINDFACE_PLUSHIES[4], xFrac: 0.03, yFrac: 0.44, size: 108, speed:  19, amp: 14, freq: 0.78, phase: 1.9, depth: 1.10, opacity: 0.68, tilt: -6 },
        { plushie: WINDFACE_PLUSHIES[6], xFrac: 0.88, yFrac: 0.46, size: 104, speed: -17, amp: 13, freq: 0.84, phase: 4.5, depth: 1.05, opacity: 0.68, tilt:  5 },
        // Lower horizon band (around suggestion chips)
        { plushie: WINDFACE_PLUSHIES[7], xFrac: 0.14, yFrac: 0.82, size: 94,  speed:  15, amp: 10, freq: 0.90, phase: 2.2, depth: 0.88, opacity: 0.88, tilt: -4 },
        { plushie: WINDFACE_PLUSHIES[5], xFrac: 0.48, yFrac: 0.86, size: 80,  speed: -13, amp: 8,  freq: 1.04, phase: 0.7, depth: 0.70, opacity: 0.84, tilt:  4 },
        { plushie: WINDFACE_PLUSHIES[8], xFrac: 0.79, yFrac: 0.81, size: 98,  speed:  17, amp: 11, freq: 0.82, phase: 3.3, depth: 0.95, opacity: 0.90, tilt:  5 }
      ];

      stage.innerHTML = "";
      let stageW = Math.max(stage.clientWidth || window.innerWidth, 320);
      let stageH = Math.max(stage.clientHeight || 580, 420);
      let isCompact = stageW < 640;

      const nodes = cloudSpecs.map(function (spec) {
        const el = document.createElement("div");
        el.className = "hero-sky-cloud";
        el.setAttribute("title", spec.plushie.name + " Windface");

        const inner = document.createElement("span");
        inner.className = "hero-sky-cloud-inner";

        const img = document.createElement("img");
        img.src = spec.plushie.src;
        img.alt = "";
        img.draggable = false;
        img.style.width = "100%";
        img.style.height = "auto";
        img.style.display = "block";
        img.style.filter = "drop-shadow(0 14px 20px " + spec.plushie.glow + ")";

        inner.appendChild(img);
        el.appendChild(inner);
        stage.appendChild(el);

        const state = {
          spec: spec,
          el: el,
          x: spec.xFrac * stageW,
          boopVel: 0,
          boopOffset: 0
        };

        el.addEventListener("click", function () {
          state.boopVel = -16;
          el.classList.add("is-booped");
          setTimeout(function () { el.classList.remove("is-booped"); }, 240);
        });

        return state;
      });

      function applySizes() {
        stageW = Math.max(stage.clientWidth || window.innerWidth, 320);
        stageH = Math.max(stage.clientHeight || 580, 420);
        isCompact = stageW < 640;
        const scale = isCompact ? 0.62 : stageW < 1024 ? 0.82 : 1;
        nodes.forEach(function (n) {
          const w = Math.round(n.spec.size * scale);
          n.el.style.width = w + "px";
          n.el.style.opacity = String(isCompact ? Math.max(0.5, n.spec.opacity - 0.14) : n.spec.opacity);
          n.el.style.zIndex = n.spec.depth > 0.85 ? "2" : "1";
        });
      }

      applySizes();
      window.addEventListener("resize", applySizes);

      let targetPtrX = 0;
      let targetPtrY = 0;
      let ptrX = 0;
      let ptrY = 0;

      heroSection.addEventListener("mousemove", function (e) {
        const rect = heroSection.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetPtrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetPtrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      });

      heroSection.addEventListener("mouseleave", function () {
        targetPtrX = 0;
        targetPtrY = 0;
      });

      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let lastTs = performance.now();

      function tick(now) {
        const dt = Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;
        const t = now / 1000;

        ptrX += (targetPtrX - ptrX) * 0.06;
        ptrY += (targetPtrY - ptrY) * 0.06;

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const s = n.spec;
          const pad = s.size + 40;

          if (!reduceMotion) {
            n.x += s.speed * (isCompact ? 0.72 : 1) * dt;
            if (s.speed > 0 && n.x > stageW + pad) {
              n.x = -pad;
            } else if (s.speed < 0 && n.x < -pad) {
              n.x = stageW + pad;
            }
          }

          // Spring bounce when clicked
          if (Math.abs(n.boopOffset) > 0.05 || Math.abs(n.boopVel) > 0.05) {
            n.boopOffset += n.boopVel;
            n.boopVel += -n.boopOffset * 0.22;
            n.boopVel *= 0.82;
          } else {
            n.boopOffset = 0;
            n.boopVel = 0;
          }

          const bobY = reduceMotion ? 0 : Math.sin(t * s.freq + s.phase) * s.amp;
          const swayRot = reduceMotion ? s.tilt : s.tilt + Math.sin(t * (s.freq * 0.75) + s.phase) * 4.5;
          const parX = ptrX * 26 * s.depth;
          const parY = ptrY * 18 * s.depth;

          const drawX = n.x + parX;
          const drawY = s.yFrac * stageH + bobY + parY + n.boopOffset;

          n.el.style.transform =
            "translate3d(" + drawX.toFixed(1) + "px, " + drawY.toFixed(1) + "px, 0) rotate(" + swayRot.toFixed(2) + "deg)";
        }

        if (!reduceMotion) {
          heroSkyRafId = requestAnimationFrame(tick);
        }
      }

      tick(performance.now());
    }

    initHeroPlushieSky();
    renderMarquee();
    initUpiPhoneShowcase();
    renderNudges();
    renderIntegrations();
  </script>
</body>
</html>`;
}
