import fs from 'node:fs';
import path from 'node:path';
import { generateQrSvg } from './upi_page';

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
  const blinkitQrSvg = generateQrSvg('upi://pay?pa=blinkit.payu@axisbank&pn=Blinkit%20Commerce%20Pvt%20Ltd&am=163.00&cu=INR&tr=BLK202611018942');
  const dominosQrSvg = generateQrSvg('upi://pay?pa=dominos.paytm@icici&pn=Jubilant%20FoodWorks%20Ltd&am=549.00&cu=INR&tr=DOM202611014410');
  const confirmtktQrSvg = generateQrSvg('upi://pay?pa=confirmtkt.rzp@hdfcbank&pn=ConfirmTkt%20IRCTC&am=1145.00&cu=INR&tr=CTKT202611019921');
  const mockupQrsJsonStr = JSON.stringify([blinkitQrSvg, dominosQrSvg, confirmtktQrSvg]);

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

    .plushie-squad-card {
      transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease, border-color 200ms ease, background-color 200ms ease;
    }

    .plushie-squad-card:hover {
      transform: translateY(-5px) scale(1.03);
    }

    .plushie-squad-card:hover img {
      transform: scale(1.09) translateY(-2px);
    }

    .plushie-squad-card img {
      transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
      filter: drop-shadow(0 8px 12px rgba(24, 24, 27, 0.12));
    }

    @media (prefers-reduced-motion: reduce) {
      .hero-sky-aurora {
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

      <!-- Compact 2-Column Feature Showcases (UPI 1-Tap Checkout + Automatic COD) -->
      <div class="mt-8 sm:mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">

        <!-- FEATURE 1: INSTANT UPI CHECKOUT -->
        <div class="min-w-0 w-full overflow-hidden rounded-3xl border border-border bg-card p-4 sm:p-6 flex flex-col justify-between">
          <!-- Editorial Card Header + App Logo Switcher -->
          <div class="mb-4 sm:mb-5 flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <span class="text-xs uppercase tracking-widest text-muted-foreground">Instant UPI Checkout</span>
              <h3 class="mt-1 font-display text-3xl leading-tight md:text-4xl">
                One tap on your phone <em class="text-muted-foreground">— when the cart is ready.</em>
              </h3>
            </div>
            <div class="inline-flex items-center gap-1 rounded-xl bg-muted/70 border border-border p-1 shrink-0 max-w-full overflow-x-auto no-scrollbar" id="agent-mockup-tabs" style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
              <button type="button" onclick="setAgentMockupScenario(0)" class="mockup-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=blinkit.com" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>Blinkit</span>
              </button>
              <button type="button" onclick="setAgentMockupScenario(1)" class="mockup-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=dominos.co.in" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>Domino&apos;s</span>
              </button>
              <button type="button" onclick="setAgentMockupScenario(2)" class="mockup-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=confirmtkt.com" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>ConfirmTkt</span>
              </button>
            </div>
          </div>

          <!-- Authentic Windface Chat Stream Viewport -->
          <div class="flex-1 min-w-0 w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-[#F4F4F5] p-3 sm:p-4 flex flex-col justify-between space-y-3 text-zinc-900" style="font-family: 'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif;">
            <div class="space-y-3 min-w-0 w-full">
              <!-- User Message Bubble -->
              <div class="flex flex-col items-end min-w-0">
                <div class="max-w-[92%] px-3 sm:px-3.5 py-2 rounded-2xl rounded-tr-xs bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs relative break-words">
                  <div class="absolute -top-2 -left-1.5 z-10">
                    <span class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white text-zinc-900 border border-zinc-200 text-[10px] shadow-2xs font-semibold">👍</span>
                  </div>
                  <div id="mockup-user-prompt" class="text-xs leading-relaxed text-zinc-900 break-words">
                    Order my usual 2L Amul milk and brown bread on Blinkit, deliver home.
                  </div>
                </div>
                <div class="text-[10px] text-zinc-400 mt-1 mr-1 font-mono">10:41 AM</div>
              </div>

              <!-- Assistant Turn -->
              <div class="flex flex-col items-start space-y-2 min-w-0 w-full">
                <!-- Collapsible Steps Pill (Exact replica of renderCollapsibleStepsPill) -->
                <button type="button" onclick="toggleUpiStepsDrawer()" class="group flex w-full max-w-full overflow-hidden items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-50 border border-[#E60076]/55 ring-2 ring-[#E60076]/12 shadow-2xs text-xs font-medium text-zinc-700 transition-all cursor-pointer text-left">
                  <div class="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
                    <span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span id="mockup-steps-count" class="font-semibold text-zinc-900 shrink-0 font-mono text-[11px] sm:text-xs">4 actions taken</span>
                    <span class="text-zinc-300 shrink-0">·</span>
                    <span id="mockup-steps-trail" class="truncate min-w-0 flex-1 text-zinc-500 text-[11px] sm:text-xs">Opened blinkit.com · Captured UPI QR</span>
                  </div>
                  <div class="flex items-center gap-1 shrink-0 pl-1">
                    <span id="mockup-steps-toggle-label" class="text-[11px] font-semibold text-[#E60076] group-hover:underline">View</span>
                    <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="15" y1="3" x2="15" y2="21"></line></svg>
                  </div>
                </button>

                <!-- Collapsible Inline Steps List (Toggles when clicking View) -->
                <div id="mockup-steps-list" class="hidden w-full grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                  <!-- Populated dynamically by script -->
                </div>

                <!-- Assistant Summary Text -->
                <div id="mockup-assistant-text" class="text-xs text-zinc-900 leading-relaxed break-words w-full">
                  I opened Blinkit, restored your saved session for <strong>Flat 402, Indiranagar</strong>, and added <strong>4 × Amul Taaza Milk (500ml)</strong> and <strong>1 × Harvest Gold Atta Bread</strong>. Your UPI Payment QR is ready below:
                </div>

                <!-- Authentic UPI Payment QR Card -->
                <div class="w-full min-w-0 overflow-hidden p-3 sm:p-3.5 rounded-2xl bg-white/95 border border-zinc-200/90 shadow-xs space-y-2.5 text-zinc-900">
                  <div class="flex items-center justify-between border-b border-zinc-200/80 pb-2">
                    <span class="text-xs font-bold text-zinc-900">UPI Payment QR</span>
                    <span id="mockup-qr-top-amount" class="text-xs font-bold text-[#E60076] font-mono">₹163.00</span>
                  </div>

                  <!-- Side-by-side QR + Payee Details -->
                  <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div id="mockup-qr-box" class="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl border border-zinc-200/80 p-1.5 bg-white shadow-2xs">
                    </div>
                    <div class="flex-1 min-w-0 text-[11px] sm:text-xs space-y-1 bg-zinc-50/90 p-2 sm:p-2.5 rounded-xl border border-zinc-200/80 overflow-hidden">
                      <div class="truncate"><span class="font-semibold text-zinc-600">Payee:</span> <span id="mockup-qr-payee">Blinkit Commerce Pvt Ltd</span></div>
                      <div class="font-mono truncate"><span class="font-semibold text-zinc-600 font-sans">UPI ID:</span> <span id="mockup-qr-vpa">blinkit.payu@axisbank</span></div>
                      <div class="font-mono truncate"><span class="font-semibold text-zinc-600 font-sans">Amount:</span> <span id="mockup-qr-amount">₹163.00</span></div>
                    </div>
                  </div>

                  <!-- 2-Col UPI Action Buttons Grid -->
                  <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                    <a href="/dashboard" class="col-span-2 text-center py-2 px-3 rounded-xl bg-gradient-to-b from-[#F23896] to-[#E60076] hover:from-[#E60076] hover:to-[#CC0069] font-semibold text-xs text-white flex items-center justify-center gap-1.5 shadow-xs transition-all">
                      <svg class="w-3.5 h-3.5 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 3L6 13h6l-1.5 8L18 11h-6l1.5-8z"/></svg>
                      <span>Tap to Pay with Any UPI App</span>
                    </a>
                    <a href="/dashboard" class="text-center py-1.5 px-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 text-zinc-800 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all">
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"/></svg>
                      <span>Google Pay</span>
                    </a>
                    <a href="/dashboard" class="text-center py-1.5 px-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200/90 text-zinc-800 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all">
                      <svg class="w-3.5 h-3.5 shrink-0 rounded-full" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ffffff"/><path fill="#5F259F" d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243C1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433m-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"/></svg>
                      <span>PhonePe</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <!-- Timestamp + Listen -->
            <div class="flex items-center gap-2 ml-1 pt-1">
              <span class="text-[10px] text-zinc-400 font-mono">10:42 AM</span>
              <span class="text-[10px] text-zinc-400 flex items-center gap-1">
                <svg class="w-3 h-3 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                <span>Listen</span>
              </span>
            </div>
          </div>
        </div>

        <!-- FEATURE 2: AUTOMATIC CASH ON DELIVERY (COD) -->
        <div id="cod-dashboard-mockup" class="min-w-0 w-full overflow-hidden rounded-3xl border border-border bg-card p-4 sm:p-6 flex flex-col justify-between">
          <!-- Editorial Card Header + App Logo Switcher -->
          <div class="mb-4 sm:mb-5 flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <span class="text-xs uppercase tracking-widest text-muted-foreground">Cash on Delivery</span>
              <h3 class="mt-1 font-display text-3xl leading-tight md:text-4xl">
                Or just say “COD” <em class="text-muted-foreground">— and it orders for you.</em>
              </h3>
            </div>
            <div class="inline-flex items-center gap-1 rounded-xl bg-muted/70 border border-border p-1 shrink-0 max-w-full overflow-x-auto no-scrollbar" id="cod-mockup-tabs" style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
              <button type="button" onclick="setCodMockupScenario(0)" class="cod-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=blinkit.com" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>Blinkit</span>
              </button>
              <button type="button" onclick="setCodMockupScenario(1)" class="cod-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=dominos.co.in" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>Domino&apos;s</span>
              </button>
              <button type="button" onclick="setCodMockupScenario(2)" class="cod-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer shrink-0">
                <img src="https://www.google.com/s2/favicons?sz=64&amp;domain=amazon.in" alt="" class="w-3.5 h-3.5 rounded-xs object-contain" />
                <span>Amazon</span>
              </button>
            </div>
          </div>

          <!-- Authentic Windface Chat Stream Viewport -->
          <div class="flex-1 min-w-0 w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-[#F4F4F5] p-3 sm:p-4 flex flex-col justify-between space-y-3 text-zinc-900" style="font-family: 'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif;">
            <div class="space-y-3 min-w-0 w-full">
              <!-- User Message Bubble (Plain text COD prompt) -->
              <div class="flex flex-col items-end min-w-0">
                <div class="max-w-[92%] px-3 sm:px-3.5 py-2 rounded-2xl rounded-tr-xs bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs relative break-words">
                  <div class="absolute -top-2 -left-1.5 z-10">
                    <span class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white text-zinc-900 border border-zinc-200 text-[10px] shadow-2xs font-semibold">👍</span>
                  </div>
                  <div id="cod-mockup-user-prompt" class="text-xs leading-relaxed text-zinc-900 break-words">
                    Order my usual 2L Amul milk and brown bread on Blinkit with COD, deliver home.
                  </div>
                </div>
                <div class="text-[10px] text-zinc-400 mt-1 mr-1 font-mono">08:14 AM</div>
              </div>

              <!-- Assistant Turn -->
              <div class="flex flex-col items-start space-y-2 min-w-0 w-full">
                <!-- Collapsible Steps Pill (Exact replica of renderCollapsibleStepsPill) -->
                <button type="button" onclick="toggleCodStepsDrawer()" class="group flex w-full max-w-full overflow-hidden items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-50 border border-[#E60076]/55 ring-2 ring-[#E60076]/12 shadow-2xs text-xs font-medium text-zinc-700 transition-all cursor-pointer text-left">
                  <div class="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
                    <span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span id="cod-mockup-steps-count" class="font-semibold text-zinc-900 shrink-0 font-mono text-[11px] sm:text-xs">4 actions taken</span>
                    <span class="text-zinc-300 shrink-0">·</span>
                    <span id="cod-mockup-steps-trail" class="truncate min-w-0 flex-1 text-zinc-500 text-[11px] sm:text-xs">Selected Cash on Delivery · Order Placed</span>
                  </div>
                  <div class="flex items-center gap-1 shrink-0 pl-1">
                    <span id="cod-steps-toggle-label" class="text-[11px] font-semibold text-[#E60076] group-hover:underline">Hide</span>
                    <svg class="w-3.5 h-3.5 text-[#E60076] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="15" y1="3" x2="15" y2="21"></line></svg>
                  </div>
                </button>

                <!-- Natural Assistant Markdown Text -->
                <div id="cod-mockup-assistant-text" class="text-xs text-zinc-900 leading-relaxed space-y-1.5 w-full break-words">
                  <p>Done! Since you asked for <strong>COD</strong>, I selected <strong>Cash on Delivery</strong> on Blinkit and placed your order automatically.</p>
                  <p><strong>Order Summary:</strong><br/>• <strong>Items:</strong> 4 × Amul Taaza Milk (500ml), 1 × Harvest Gold Atta Bread<br/>• <strong>Delivering to:</strong> Flat 402, 12th Main, Indiranagar<br/>• <strong>Payment:</strong> ₹163.00 via Cash on Delivery<br/>• <strong>Status:</strong> Order #BLK-984120 confirmed — arriving in ~11 mins.</p>
                </div>

                <!-- Authentic Steps & Screen Inspector Preview (Toggles via View/Hide on Steps Pill) -->
                <div id="cod-steps-inspector-box" class="w-full min-w-0 overflow-hidden p-2.5 sm:p-3 rounded-2xl bg-[#FAF9F6] border border-zinc-200/90 space-y-2">
                  <div class="flex items-center justify-between border-b border-zinc-200/80 pb-1.5">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <span class="w-2 h-2 rounded-full bg-[#E60076] shrink-0"></span>
                      <span class="text-[11px] font-bold text-zinc-900 truncate">Steps &amp; Screen Inspector</span>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-zinc-200/70 text-zinc-700 shrink-0">4 steps</span>
                  </div>
                  <div id="cod-mockup-steps-list" class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <!-- Populated dynamically by script -->
                  </div>
                </div>
              </div>
            </div>

            <!-- Timestamp + Listen -->
            <div class="flex items-center gap-2 ml-1 pt-1">
              <span class="text-[10px] text-zinc-400 font-mono">08:14 AM</span>
              <span class="text-[10px] text-zinc-400 flex items-center gap-1">
                <svg class="w-3 h-3 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                <span>Listen</span>
              </span>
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

    <!-- CTA + Windface Plushie Squad -->
    <section class="relative overflow-hidden">
      <div class="absolute inset-0 bg-hero"></div>
      <div class="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 text-center">
        <span class="inline-block text-xs font-semibold uppercase tracking-widest text-muted-foreground">Pick your companion</span>
        <h2 class="mt-2 font-display text-4xl sm:text-5xl md:text-7xl">Just ask it to do something!</h2>
        <p class="mx-auto mt-3 max-w-xl text-sm sm:text-base text-muted-foreground">
          Nine fluffy Windface moods, one relentless helper. Tap any friend below to customize your companion.
        </p>

        <!-- Interactive 9-Plushie Squad Parade -->
        <div
          id="homepage-plushie-squad"
          class="mx-auto mt-8 sm:mt-10 grid max-w-4xl grid-cols-3 gap-2.5 sm:gap-3.5 md:grid-cols-9"
          aria-label="Windface plushie companions"
        ></div>

        <div class="mt-5 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/85 px-4 py-1.5 text-xs font-medium text-foreground shadow-2xs backdrop-blur-md">
          <span id="squad-active-dot" class="h-2.5 w-2.5 rounded-full shrink-0" style="background-color: #FF8AC6;"></span>
          <span id="squad-active-caption"><strong>Rose</strong> · Your everyday Windface companion</span>
        </div>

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

    const MOCKUP_QRS = ${mockupQrsJsonStr};

    const AGENT_MOCKUP_SCENARIOS = [
      {
        threadTitle: "Order Amul milk on Blinkit",
        prompt: "Order my usual 2L Amul milk and brown bread on Blinkit, deliver home.",
        stepsCount: "4 actions taken",
        stepsTrail: "Opened blinkit.com · Captured UPI QR",
        assistantHtml: "I opened Blinkit, restored your saved session for <strong>Flat 402, Indiranagar</strong>, and added <strong>4 × Amul Taaza Milk (500ml)</strong> and <strong>1 × Harvest Gold Atta Bread</strong>. Your UPI Payment QR and instant intent links are ready below:",
        payee: "Blinkit Commerce Pvt Ltd",
        vpa: "blinkit.payu@axisbank",
        amount: "₹163.00",
        refId: "BLK202611018942",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Opened blinkit.com & restored active session",
            detail: "Loaded saved cookies and verified delivery address: Flat 402, Indiranagar."
          },
          {
            badge: "Memory Recall",
            badgeClass: "bg-purple-50 text-purple-700 border-purple-200/80",
            title: "Matched usual milk & bread preferences",
            detail: "Selected Amul Taaza Toned Milk (4 × 500ml) + Harvest Gold 100% Atta Bread."
          },
          {
            badge: "Clicked",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
            title: "Proceeded to Checkout & selected UPI QR",
            detail: "Verified item total ₹163.00 and triggered merchant dynamic UPI QR."
          },
          {
            badge: "UPI Checkout",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Extracted NPCI UPI Intent & QR Code",
            detail: "Generated 1-tap payment links for Google Pay, PhonePe, Paytm, and Any UPI App."
          }
        ]
      },
      {
        threadTitle: "Domino's Farmhouse pizza",
        prompt: "Order a medium Farmhouse Cheese Burst pizza and Garlic Bread from Domino's.",
        stepsCount: "4 actions taken",
        stepsTrail: "Opened dominos.co.in · Applied DOM80",
        assistantHtml: "I customized a <strong>Medium Farmhouse Pizza (Cheese Burst)</strong> and <strong>Classic Stuffed Garlic Bread</strong> from Domino's Indiranagar, and applied coupon <strong>DOM80 (-₹80)</strong>. Scan or tap below to pay via UPI:",
        payee: "Jubilant FoodWorks Ltd",
        vpa: "dominos.paytm@icici",
        amount: "₹549.00",
        refId: "DOM202611014410",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Opened dominos.co.in & selected Indiranagar store",
            detail: "Set delivery mode to Home (Flat 402, 12th Main, Indiranagar)."
          },
          {
            badge: "Clicked",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
            title: "Added Med Farmhouse (Cheese Burst) & Garlic Bread",
            detail: "Recalled your crust preference from Memory and added sides to cart."
          },
          {
            badge: "Typed Text",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
            title: "Applied promo code DOM80 at checkout",
            detail: "Saved ₹80.00 on total bill; final payable amount updated to ₹549.00."
          },
          {
            badge: "UPI Checkout",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Generated UPI Payment QR & Intent Links",
            detail: "Ready for 1-tap approval via Google Pay, PhonePe, or Paytm."
          }
        ]
      },
      {
        threadTitle: "ConfirmTkt Tatkal NDLS–LKO",
        prompt: "Book 3A Tatkal ticket from New Delhi to Lucknow tomorrow morning using my saved profile.",
        stepsCount: "4 actions taken",
        stepsTrail: "Filled Saved Profile · Locked Seat B4-17",
        assistantHtml: "I locked <strong>1 Confirmed 3A Seat (Coach B4, Seat 17 Lower)</strong> on <strong>12430 NDLS–LKO AC Express</strong> for Ashutosh Singh using your saved profile. Approve the UPI payment below to issue your PNR:",
        payee: "ConfirmTkt IRCTC Authorized",
        vpa: "confirmtkt.rzp@hdfcbank",
        amount: "₹1,145.00",
        refId: "CTKT202611019921",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Searched NDLS → LKO trains on confirmtkt.com",
            detail: "Selected 12430 AC Express (3A Tatkal · Available)."
          },
          {
            badge: "Memory Autofill",
            badgeClass: "bg-purple-50 text-purple-700 border-purple-200/80",
            title: "Auto-filled passenger details from Agent Memory",
            detail: "Filled Ashutosh Singh (Age 24, Lower Berth) & IRCTC credentials."
          },
          {
            badge: "Clicked",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
            title: "Proceeded to IRCTC UPI payment gateway",
            detail: "Locked seat allocation and selected Instant UPI QR option."
          },
          {
            badge: "UPI Checkout",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Captured ₹1,145.00 UPI QR & Deep Links",
            detail: "Waiting for your 1-tap UPI approval to generate final ticket PDF."
          }
        ]
      }
    ];

    let activeMockupIdx = 0;

    function toggleUpiStepsDrawer() {
      const list = document.getElementById("mockup-steps-list");
      const label = document.getElementById("mockup-steps-toggle-label");
      if (!list) return;
      if (list.classList.contains("hidden")) {
        list.classList.remove("hidden");
        list.classList.add("grid");
        if (label) label.textContent = "Hide";
      } else {
        list.classList.add("hidden");
        list.classList.remove("grid");
        if (label) label.textContent = "View";
      }
    }

    function toggleCodStepsDrawer() {
      const box = document.getElementById("cod-steps-inspector-box");
      const label = document.getElementById("cod-steps-toggle-label");
      if (!box) return;
      if (box.classList.contains("hidden")) {
        box.classList.remove("hidden");
        if (label) label.textContent = "Hide";
      } else {
        box.classList.add("hidden");
        if (label) label.textContent = "View";
      }
    }

    function setAgentMockupScenario(idx) {
      activeMockupIdx = idx;
      const sc = AGENT_MOCKUP_SCENARIOS[idx] || AGENT_MOCKUP_SCENARIOS[0];

      const tabBtns = document.querySelectorAll(".mockup-tab-btn");
      tabBtns.forEach(function (btn, i) {
        if (i === idx) {
          btn.className = "mockup-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer";
        } else {
          btn.className = "mockup-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer";
        }
      });

      const setTxt = function (id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      setTxt("mockup-user-prompt", sc.prompt);
      setTxt("mockup-steps-count", sc.stepsCount);
      setTxt("mockup-steps-trail", sc.stepsTrail);
      setTxt("mockup-qr-top-amount", sc.amount);
      setTxt("mockup-qr-payee", sc.payee);
      setTxt("mockup-qr-vpa", sc.vpa);
      setTxt("mockup-qr-amount", sc.amount);

      const asstEl = document.getElementById("mockup-assistant-text");
      if (asstEl) asstEl.innerHTML = sc.assistantHtml;

      const qrBox = document.getElementById("mockup-qr-box");
      if (qrBox && MOCKUP_QRS[idx]) {
        qrBox.innerHTML = MOCKUP_QRS[idx];
      }

      const stepsEl = document.getElementById("mockup-steps-list");
      if (stepsEl) {
        stepsEl.innerHTML = sc.steps.map(function (st, sIdx) {
          return (
            '<div class="rounded-xl bg-white border border-zinc-200/90 p-2.5 shadow-2xs space-y-1">' +
            '<div class="flex items-center justify-between gap-1.5">' +
            '<div class="flex items-center gap-1.5 min-w-0">' +
            '<span class="w-4 h-4 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0 font-mono">' + (sIdx + 1) + '</span>' +
            '<span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ' + st.badgeClass + ' shrink-0">' + escapeHtml(st.badge) + '</span>' +
            '</div>' +
            '<span class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 shrink-0">' +
            '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>' +
            '<span>Done</span>' +
            '</span>' +
            '</div>' +
            '<div class="text-[11px] font-semibold text-zinc-900 leading-snug truncate">' + escapeHtml(st.title) + '</div>' +
            '</div>'
          );
        }).join("");
      }
    }

    const COD_MOCKUP_SCENARIOS = [
      {
        threadTitle: "Blinkit Milk & Bread (COD)",
        prompt: "Order my usual 2L Amul milk and brown bread on Blinkit with COD, deliver home.",
        stepsCount: "4 actions taken",
        stepsTrail: "Selected Cash on Delivery · Order Placed",
        assistantHtml: "<p>Done! Since you asked for <strong>COD</strong>, I selected <strong>Cash on Delivery</strong> on Blinkit and placed your order automatically.</p><p><strong>Order Summary:</strong><br/>• <strong>Items:</strong> 4 × Amul Taaza Milk (500ml), 1 × Harvest Gold Atta Bread<br/>• <strong>Delivering to:</strong> Flat 402, 12th Main, Indiranagar<br/>• <strong>Payment:</strong> ₹163.00 via Cash on Delivery<br/>• <strong>Status:</strong> Order #BLK-984120 confirmed — arriving in ~11 mins.</p>",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Opened blinkit.com & restored session"
          },
          {
            badge: "Memory Recall",
            badgeClass: "bg-purple-50 text-purple-700 border-purple-200/80",
            title: "Added usual milk & bread to cart"
          },
          {
            badge: "COD Detected",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
            title: "Selected Cash on Delivery option"
          },
          {
            badge: "Auto-Placed",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Placed Order #BLK-984120 (₹163)"
          }
        ]
      },
      {
        threadTitle: "Domino's Farmhouse (COD)",
        prompt: "Order a Medium Farmhouse Cheese Burst pizza & Garlic Bread from Domino's on Cash on Delivery.",
        stepsCount: "4 actions taken",
        stepsTrail: "Applied DOM80 · Auto-Placed via COD",
        assistantHtml: "<p>Done! I customized your <strong>Medium Farmhouse (Cheese Burst)</strong> + <strong>Stuffed Garlic Bread</strong>, applied coupon <strong>DOM80 (-₹80)</strong>, selected <strong>Cash on Delivery</strong>, and placed the order automatically.</p><p><strong>Order Summary:</strong><br/>• <strong>Outlet:</strong> Domino&apos;s Pizza (100 Ft Rd Indiranagar)<br/>• <strong>Items:</strong> 1 × Med Farmhouse Cheese Burst, 1 × Stuffed Garlic Bread<br/>• <strong>Payment:</strong> ₹549.00 via Cash on Delivery<br/>• <strong>Status:</strong> Order #DOM-77319 is baking now — arriving in ~24 mins.</p>",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Opened dominos.co.in (Indiranagar)"
          },
          {
            badge: "Clicked",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
            title: "Added Farmhouse & applied DOM80"
          },
          {
            badge: "COD Detected",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
            title: "Selected Pay at Doorstep (COD)"
          },
          {
            badge: "Auto-Placed",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Confirmed Order #DOM-77319 (₹549)"
          }
        ]
      },
      {
        threadTitle: "Amazon Kitchen Scale (COD)",
        prompt: "Buy the HealthSense Chef-Mate Digital Kitchen Scale on Amazon with COD.",
        stepsCount: "4 actions taken",
        stepsTrail: "Selected Pay on Delivery · Order Placed",
        assistantHtml: "<p>Done! I found the <strong>HealthSense Chef-Mate Digital Kitchen Scale</strong> on Amazon.in, selected your saved Indiranagar address, chose <strong>Pay on Delivery (COD)</strong>, and completed your order automatically.</p><p><strong>Order Summary:</strong><br/>• <strong>Item:</strong> 1 × HealthSense Chef-Mate Digital Kitchen Scale<br/>• <strong>Delivering to:</strong> Flat 402, 12th Main, Indiranagar<br/>• <strong>Payment:</strong> ₹699.00 via Pay on Delivery<br/>• <strong>Status:</strong> Order #408-9921401 confirmed — arriving tomorrow by 10 AM.</p>",
        steps: [
          {
            badge: "Opened Page",
            badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
            title: "Selected Prime listing on amazon.in"
          },
          {
            badge: "Clicked",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
            title: "Selected saved Indiranagar address"
          },
          {
            badge: "COD Detected",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
            title: "Chose Cash / Pay on Delivery"
          },
          {
            badge: "Auto-Placed",
            badgeClass: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
            title: "Placed Order #408-9921401 (₹699)"
          }
        ]
      }
    ];

    let activeCodMockupIdx = 0;

    function setCodMockupScenario(idx) {
      activeCodMockupIdx = idx;
      const sc = COD_MOCKUP_SCENARIOS[idx] || COD_MOCKUP_SCENARIOS[0];

      const tabBtns = document.querySelectorAll(".cod-tab-btn");
      tabBtns.forEach(function (btn, i) {
        if (i === idx) {
          btn.className = "cod-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-zinc-900 shadow-2xs transition-all cursor-pointer";
        } else {
          btn.className = "cod-tab-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-all cursor-pointer";
        }
      });

      const setTxt = function (id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      setTxt("cod-mockup-user-prompt", sc.prompt);
      setTxt("cod-mockup-steps-count", sc.stepsCount);
      setTxt("cod-mockup-steps-trail", sc.stepsTrail);

      const asstEl = document.getElementById("cod-mockup-assistant-text");
      if (asstEl) asstEl.innerHTML = sc.assistantHtml;

      const stepsEl = document.getElementById("cod-mockup-steps-list");
      if (stepsEl) {
        stepsEl.innerHTML = sc.steps.map(function (st, sIdx) {
          return (
            '<div class="rounded-xl bg-white border border-zinc-200/90 p-2.5 shadow-2xs space-y-1">' +
            '<div class="flex items-center justify-between gap-1.5">' +
            '<div class="flex items-center gap-1.5 min-w-0">' +
            '<span class="w-4 h-4 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0 font-mono">' + (sIdx + 1) + '</span>' +
            '<span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ' + st.badgeClass + ' shrink-0">' + escapeHtml(st.badge) + '</span>' +
            '</div>' +
            '<span class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 shrink-0">' +
            '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>' +
            '<span>Done</span>' +
            '</span>' +
            '</div>' +
            '<div class="text-[11px] font-semibold text-zinc-900 leading-snug truncate">' + escapeHtml(st.title) + '</div>' +
            '</div>'
          );
        }).join("");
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

    let activePlushieId = "rose";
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
          selectHomepagePlushie(spec.plushie.id);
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

    function renderHomepagePlushieUI() {
      const active = WINDFACE_PLUSHIES.find(function (p) { return p.id === activePlushieId; }) || WINDFACE_PLUSHIES[0];

      const squadDot = document.getElementById("squad-active-dot");
      if (squadDot) {
        squadDot.style.backgroundColor = active.swatch;
      }

      const squadCaption = document.getElementById("squad-active-caption");
      if (squadCaption) {
        squadCaption.innerHTML = "<strong>" + escapeHtml(active.name) + "</strong> · " + escapeHtml(active.vibe);
      }

      const squadEl = document.getElementById("homepage-plushie-squad");
      if (squadEl) {
        squadEl.innerHTML = WINDFACE_PLUSHIES.map(function (p) {
          const isSelected = p.id === active.id;
          return (
            '<button type="button" onclick="selectHomepagePlushie(\\'' + p.id + '\\')" aria-pressed="' + (isSelected ? "true" : "false") + '" class="plushie-squad-card group flex flex-col items-center justify-center rounded-2xl border p-2.5 sm:p-3 cursor-pointer backdrop-blur-sm ' +
            (isSelected
              ? 'border-foreground/30 shadow-md ring-2 ring-primary/25'
              : 'border-border/80 bg-card/75 hover:bg-card hover:border-foreground/20') +
            '" style="' + (isSelected ? 'background-color: ' + p.tintBg + ';' : '') + '">' +
            '<img src="' + p.src + '" alt="' + escapeHtml(p.name) + ' Windface" loading="lazy" class="h-12 w-16 sm:h-14 sm:w-20 object-contain select-none" />' +
            '<span class="mt-1.5 text-[11px] font-semibold tracking-tight ' + (isSelected ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground') + '">' + escapeHtml(p.name) + '</span>' +
            '</button>'
          );
        }).join("");
      }
    }

    function selectHomepagePlushie(id) {
      activePlushieId = id;
      renderHomepagePlushieUI();
    }

    initHeroPlushieSky();
    renderHomepagePlushieUI();
    renderMarquee();
    setAgentMockupScenario(0);
    setCodMockupScenario(0);
    renderNudges();
    renderIntegrations();
  </script>
</body>
</html>`;
}
