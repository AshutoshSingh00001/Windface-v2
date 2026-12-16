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
  <meta property="og:description" content="Order groceries, book travel, pay bills with one-tap UPI. 100+ integrations, daily nudges, and a secure vault." />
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
    }

    body {
      margin: 0;
      background-color: var(--background);
      color: var(--foreground);
      font-family: "Manrope", ui-sans-serif, system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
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
  </style>
</head>
<body>
  <div class="min-h-screen bg-background text-foreground">
    <!-- Nav -->
    <header class="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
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
        <a href="/dashboard" class="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">Get started</a>
      </div>
    </header>

    <!-- Hero -->
    <section id="start" class="relative overflow-hidden">
      <div class="absolute inset-0 bg-hero"></div>
      <div class="relative mx-auto max-w-7xl px-6 pb-24 pt-20 text-center md:pt-28">
        <span class="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-sm backdrop-blur">
          <span class="h-2 w-2 rounded-full bg-mint-ink"></span> Made for India · UPI &amp; cash on delivery
        </span>
        <h1 class="mx-auto mt-8 max-w-4xl font-display text-6xl leading-[0.95] tracking-tight md:text-8xl">
          Say it. <em class="text-lavender-ink">Windface</em> gets it done.
        </h1>
        <p class="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
          One AI agent for every Indian app — groceries, trains, cabs, hotels and bills. You talk, it orders, you pay with one tap.
        </p>

        <!-- Composer -->
        <div class="mt-12">
          <div class="mx-auto w-full max-w-3xl">
            <form
              id="homepage-composer-form"
              onsubmit="handleHomepageComposerSubmit(event)"
              class="rounded-3xl border border-border bg-card p-4 shadow-composer"
            >
              <textarea
                id="homepage-composer-input"
                rows="3"
                oninput="handleHomepageInputChanged()"
                onkeydown="handleHomepageKeydown(event)"
                placeholder="Ask Windface a task, or attach an ID document to save to Vault..."
                class="w-full resize-none bg-transparent px-2 pt-1 text-lg text-foreground outline-none placeholder:text-muted-foreground"
              ></textarea>
              <div class="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onclick="window.location.href='/dashboard'"
                  aria-label="Attach"
                  class="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground hover:bg-muted cursor-pointer"
                >
                  <!-- Plus -->
                  <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14"/><path d="M12 5v14"/>
                  </svg>
                </button>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onclick="window.location.href='/dashboard'"
                    aria-label="Voice"
                    class="grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
                  >
                    <!-- Mic -->
                    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
                    class="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    <!-- ArrowUp -->
                    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>
                    </svg>
                  </button>
                </div>
              </div>
            </form>
            <div class="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" onclick="setHomepageSuggestion('Order 2L Amul milk on Blinkit')" class="rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Order 2L Amul milk on Blinkit
              </button>
              <button type="button" onclick="setHomepageSuggestion('Book Tatkal to Lucknow on ConfirmTkt')" class="rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Book Tatkal to Lucknow on ConfirmTkt
              </button>
              <button type="button" onclick="setHomepageSuggestion('Rapido bike to office at 9:30')" class="rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Rapido bike to office at 9:30
              </button>
              <button type="button" onclick="setHomepageSuggestion('Recharge my Jio ₹299 plan')" class="rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-foreground backdrop-blur transition hover:bg-card cursor-pointer">
                Recharge my Jio ₹299 plan
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Marquee -->
    <section id="apps" class="border-y border-border bg-card py-10">
      <p class="mb-6 text-center text-sm font-medium uppercase tracking-widest text-muted-foreground">Works on the apps you already use</p>
      <div class="overflow-hidden">
        <div id="homepage-marquee-track" class="marquee flex w-max gap-4"></div>
      </div>
    </section>

    <!-- Pillars -->
    <section class="mx-auto max-w-7xl px-6 py-24">
      <h2 class="max-w-3xl font-display text-5xl leading-tight md:text-6xl">
        A friend who knows you <em class="text-muted-foreground">— and your taste.</em>
      </h2>
      <div class="mt-14 grid gap-4 md:grid-cols-3">
        <!-- 1. Just talk -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-blush">
            <svg class="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">Just talk</h3>
          <p class="mt-2 text-muted-foreground">Ask in English or Hinglish. Windface opens the app, picks the item, and checks out.</p>
        </div>

        <!-- 2. UPI & COD -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-mint">
            <svg class="h-5 w-5 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/>
              <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">UPI &amp; COD</h3>
          <p class="mt-2 text-muted-foreground">Approve with one tap on UPI, or choose cash on delivery where the site supports it.</p>
        </div>

        <!-- 3. Knows your taste -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-lavender">
            <svg class="h-5 w-5 text-lavender-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/>
              <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>
              <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/>
              <path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/>
              <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/>
              <path d="M3.477 10.896a4 4 0 0 1 .585-.396"/>
              <path d="M19.938 10.5a4 4 0 0 1 .585.396"/>
              <path d="M6 18a4 4 0 0 1-1.967-.516"/>
              <path d="M19.967 17.484A4 4 0 0 1 18 18"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">Knows your taste</h3>
          <p class="mt-2 text-muted-foreground">Memory remembers your brands, your address, your usual order — and forgets on request.</p>
        </div>

        <!-- 4. Protected vault -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-babyblue">
            <svg class="h-5 w-5 text-babyblue-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">Protected vault</h3>
          <p class="mt-2 text-muted-foreground">Keep Aadhaar, PAN and tickets encrypted. Windface fills forms only when you allow it.</p>
        </div>

        <!-- 5. Control centre -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-peach">
            <svg class="h-5 w-5 text-peach-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/>
              <line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/>
              <line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/>
              <line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">Control centre</h3>
          <p class="mt-2 text-muted-foreground">See every site login, permission and payment. Revoke anything in a tap.</p>
        </div>

        <!-- 6. Nudges -->
        <div class="rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-mint">
            <svg class="h-5 w-5 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
          </span>
          <h3 class="mt-5 text-xl font-bold">Nudges</h3>
          <p class="mt-2 text-muted-foreground">Set daily tasks once. Your agent runs them on time, every time.</p>
        </div>
      </div>
    </section>

    <!-- Nudges -->
    <section id="nudges" class="border-y border-border bg-blush py-24">
      <div class="mx-auto grid max-w-7xl items-center gap-14 px-6 md:grid-cols-2">
        <div>
          <span class="inline-flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Nudges
          </span>
          <h2 class="mt-4 font-display text-5xl leading-tight md:text-6xl">Set it once. It happens every day.</h2>
          <p class="mt-6 max-w-md text-lg text-muted-foreground">
            Milk from Blinkit at 8 AM. Pizza from Domino's every Friday. Your recharge on the 1st. Windface runs your routine and asks only for a UPI tap.
          </p>
        </div>
        <div id="homepage-nudges-list" class="space-y-3"></div>
      </div>
    </section>

    <!-- Privacy -->
    <section id="privacy" class="mx-auto max-w-7xl px-6 py-24">
      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-3xl border border-border bg-card p-8 md:col-span-2">
          <!-- ShieldCheck -->
          <svg class="h-8 w-8 text-mint-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
            <path d="m9 12 2 2 4-4"/>
          </svg>
          <h3 class="mt-6 font-display text-4xl">Your vault, your rules.</h3>
          <p class="mt-3 max-w-lg text-muted-foreground">Share Aadhaar, PAN, passport or tickets in an encrypted vault. Windface uses them to fill forms and access services — only with your say-so.</p>
          <div class="mt-6 flex flex-wrap gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Aadhaar
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              PAN card
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Driving licence
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Passport
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Rent agreement
            </span>
          </div>
        </div>
        <div class="rounded-3xl border border-border bg-card p-8">
          <!-- Plug -->
          <svg class="h-8 w-8 text-lavender-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>
          </svg>
          <h3 class="mt-6 font-display text-4xl">Control centre</h3>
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
        <div class="flex items-center gap-4 rounded-3xl border border-border bg-card p-6">
          <svg class="h-7 w-7 text-babyblue-ink shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/>
            <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>
          </svg>
          <p><span class="font-semibold">One-click UPI.</span> <span class="text-muted-foreground">Approve from GPay, PhonePe or Paytm.</span></p>
        </div>
        <div class="flex items-center gap-4 rounded-3xl border border-border bg-card p-6">
          <svg class="h-7 w-7 text-peach-ink shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
            <path d="M15 18H9"/>
            <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
            <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
          </svg>
          <p><span class="font-semibold">Cash on delivery.</span> <span class="text-muted-foreground">Supported across multiple Indian sites.</span></p>
        </div>
      </div>
    </section>

    <!-- Integrations -->
    <section id="integrations" class="border-t border-border bg-card py-24">
      <div class="mx-auto max-w-7xl px-6">
        <h2 class="font-display text-5xl md:text-6xl">${total}+ integrations.</h2>
        <p class="mt-3 text-lg text-muted-foreground">Beyond shopping — Windface plugs into your work and life tools too.</p>
        <div id="homepage-integration-tabs" class="mt-10 flex flex-wrap gap-2"></div>
        <div id="homepage-integration-grid" class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"></div>
      </div>
    </section>

    <!-- CTA -->
    <section class="relative overflow-hidden">
      <div class="absolute inset-0 bg-hero"></div>
      <div class="relative mx-auto max-w-4xl px-6 py-28 text-center">
        <h2 class="font-display text-5xl md:text-7xl">You're one tap away from your daily driver.</h2>
        <a href="/dashboard" class="mt-10 inline-block rounded-full bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground hover:opacity-90">Start talking to Windface</a>
      </div>
    </section>

    <footer class="border-t border-border py-8 text-center text-sm text-muted-foreground">
      © 2026 Windface · Made in India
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

    function renderMarquee() {
      const track = document.getElementById("homepage-marquee-track");
      if (!track) return;
      const doubled = INDIAN_APPS.concat(INDIAN_APPS);
      track.innerHTML = doubled
        .map(function (a) {
          return (
            '<div class="flex items-center gap-3 rounded-2xl border border-border bg-background px-5 py-3">' +
            renderLogoHtml(a.domain, a.name, "h-8 w-8") +
            '<span class="font-semibold">' + escapeHtml(a.name) + '</span>' +
            '</div>'
          );
        })
        .join("");
    }

    function renderNudges() {
      const list = document.getElementById("homepage-nudges-list");
      if (!list) return;
      list.innerHTML = NUDGES.map(function (n) {
        return (
          '<div class="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">' +
          '<div class="rounded-xl bg-background p-2">' + renderLogoHtml(n.domain, n.app, "h-8 w-8") + '</div>' +
          '<div class="flex-1">' +
          '<p class="font-semibold">' + escapeHtml(n.title) + '</p>' +
          '<p class="text-sm text-muted-foreground">' + escapeHtml(n.app) + ' · ' + escapeHtml(n.note) + '</p>' +
          '</div>' +
          '<span class="rounded-full px-3 py-1 text-xs font-semibold ' + n.chip + '">' + escapeHtml(n.time) + '</span>' +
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
          '<button type="button" onclick="setHomepageCategory(' + i + ')" class="rounded-full px-4 py-2 text-sm font-medium transition cursor-pointer ' + activeClass + '">' +
          escapeHtml(c.name) + ' <span class="opacity-60">' + count + '</span>' +
          '</button>'
        );
      }).join("");

      const currentApps = (HOMEPAGE_INTEGRATIONS[activeCatIndex] && HOMEPAGE_INTEGRATIONS[activeCatIndex].apps) || [];
      gridEl.innerHTML = currentApps
        .map(function (a) {
          return (
            '<div class="flex gap-4 rounded-2xl border border-border bg-background p-5">' +
            renderLogoHtml(a.domain, a.name, "h-10 w-10 shrink-0") +
            '<div>' +
            '<p class="font-semibold">' + escapeHtml(a.name) + '</p>' +
            '<p class="mt-1 text-sm text-muted-foreground">' + escapeHtml(a.desc) + '</p>' +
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

    renderMarquee();
    renderNudges();
    renderIntegrations();
  </script>
</body>
</html>`;
}
