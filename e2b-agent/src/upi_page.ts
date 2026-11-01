import QRCode from 'qrcode';
import { WINDFACE_LOGO_DATA_URI } from './windface_logo';

export interface UpiRenderParams {
  upiUri: string;
  appChoice?: string;
  autoRedirect?: boolean;
}

export function generateQrSvg(text: string): string {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    let path = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (qr.modules.get(r, c)) {
          path += `M${c + 4} ${r + 4}h1v1h-1z `;
        }
      }
    }
    const total = size + 8;
    return `<svg viewBox="0 0 ${total} ${total}" class="w-full h-full" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${path}" fill="#18181b"/></svg>`;
  } catch {
    return '';
  }
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderWindfaceUpiPageHtml({
  upiUri,
  appChoice = 'upi',
  autoRedirect = true,
}: UpiRenderParams): string {
  const cleanUri = upiUri.trim();
  const queryIdx = cleanUri.indexOf('?');
  const queryPart = queryIdx >= 0 ? cleanUri.slice(queryIdx + 1) : '';

  const gpayUri = `tez://upi/pay?${queryPart}`;
  const phonepeUri = `phonepe://pay?${queryPart}`;
  const paytmUri = `paytmmp://pay?${queryPart}`;
  const bhimUri = `bhim://upi/pay?${queryPart}`;

  const intentUpi = `intent://pay?${queryPart}#Intent;scheme=upi;end`;
  const intentGpay = `intent://upi/pay?${queryPart}#Intent;scheme=tez;package=com.google.android.apps.nbu.paisa.user;end`;
  const intentPhonepe = `intent://pay?${queryPart}#Intent;scheme=phonepe;package=com.phonepe.app;end`;
  const intentPaytm = `intent://pay?${queryPart}#Intent;scheme=paytmmp;package=net.one97.paytm;end`;

  const choice = appChoice.toLowerCase();
  let targetScheme = cleanUri;
  let targetIntent = intentUpi;
  if (choice === 'gpay') {
    targetScheme = gpayUri;
    targetIntent = intentGpay;
  } else if (choice === 'phonepe') {
    targetScheme = phonepeUri;
    targetIntent = intentPhonepe;
  } else if (choice === 'paytm') {
    targetScheme = paytmUri;
    targetIntent = intentPaytm;
  } else if (choice === 'bhim') {
    targetScheme = bhimUri;
  }

  let payeeName = 'Merchant';
  let payeeVpa = '';
  let amount = '';
  let refId = '';
  let txnId = '';
  let currency = 'INR';

  try {
    const parsed = new URL(cleanUri.startsWith('upi://') ? cleanUri : `upi://pay?${queryPart}`);
    payeeName = parsed.searchParams.get('pn') || payeeName;
    payeeVpa = parsed.searchParams.get('pa') || '';
    amount = parsed.searchParams.get('am') || '';
    refId = parsed.searchParams.get('tr') || '';
    txnId = parsed.searchParams.get('tid') || '';
    currency = parsed.searchParams.get('cu') || 'INR';
  } catch {}

  const escPayeeName = escapeHtml(payeeName);
  const escPayeeVpa = escapeHtml(payeeVpa || 'Verified UPI Merchant');
  const escAmount = escapeHtml(amount);
  const escRefId = escapeHtml(refId || txnId || 'Instant Intent');
  const escTxnId = escapeHtml(txnId);
  const escCurrency = escapeHtml(currency);
  const displayAmount = escAmount ? `₹${escAmount}` : 'UPI Payment';

  const escUpi = escapeHtml(cleanUri);
  const qrSvg = generateQrSvg(cleanUri);

  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Windface · Pay ${escPayeeName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          },
        },
      },
    };
  </script>
  <style>
    /* Instant zero-FOUC fallback for core layout and Tailwind white-and-pink theme */
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: #FFF9FB;
      background-image: radial-gradient(circle at 50% 0%, #FFE4EF 0%, #FFF9FB 55%, #FFFFFF 100%);
      color: #18181B;
      min-height: 100vh;
      margin: 0;
      -webkit-font-smoothing: antialiased;
    }
    .font-mono-tabular {
      font-family: 'JetBrains Mono', monospace;
      font-variant-numeric: tabular-nums;
    }
    .balance-text {
      text-wrap: balance;
    }
  </style>
</head>
<body class="min-h-screen flex flex-col bg-[#FFF9FB] text-zinc-900 selection:bg-pink-100 selection:text-pink-900">
  <!-- 3-Zone Top Bar Contract: Brand (with polished high-res Windface logo) — 4 Nav Links — 1 Primary Action -->
  <header class="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-pink-100">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
      <!-- Zone 1: Brand with polished high-resolution Windface logo -->
      <a href="#checkout-card" class="inline-flex items-center gap-3 text-zinc-900 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl">
        <span class="relative inline-flex items-center justify-center w-10 h-10 rounded-xl overflow-hidden transition-transform duration-150 group-hover:scale-[1.03]">
          <img
            src="${WINDFACE_LOGO_DATA_URI}"
            alt="Windface"
            referrerpolicy="no-referrer"
            class="w-full h-full object-cover rounded-xl"
          />
        </span>
        <span class="text-lg font-bold tracking-tight text-zinc-900">Windface</span>
      </a>

      <!-- Zone 2: Concise single-line navigation links -->
      <nav aria-label="Checkout sections" class="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
        <a href="#summary" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Summary</a>
        <a href="#merchant" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Merchant</a>
        <a href="#reference" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Reference</a>
        <a href="#pay-action" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Pay</a>
      </nav>

      <!-- Zone 3: 1 Primary Action -->
      <div class="flex items-center shrink-0">
        <a
          href="${escUpi}"
          onclick="return handleUpiLaunch(event)"
          class="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 active:bg-pink-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-pink-600/20 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
        >
          Pay via UPI
        </a>
      </div>
    </div>
  </header>

  <!-- Centered Compact Checkout Card -->
  <main class="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col items-center justify-center">
    <section
      id="checkout-card"
      aria-label="UPI Payment Checkout"
      class="w-full max-w-md bg-white rounded-3xl border border-pink-100/90 p-6 sm:p-8 shadow-[0_20px_50px_-15px_rgba(219,39,119,0.12)]"
    >
      <!-- Header & Unboxed Metadata -->
      <div id="summary" class="pb-5 border-b border-pink-100/80">
        <div class="flex items-center gap-2 text-xs font-medium text-pink-600 mb-1.5">
          <span>Windface Checkout</span>
          <span aria-hidden="true">·</span>
          <span class="text-zinc-500">NPCI UPI Intent</span>
        </div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 balance-text leading-snug">
          ${escPayeeName}
        </h1>
      </div>

      <!-- Amount Display Stage -->
      <div class="my-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-pink-50/90 via-rose-50/50 to-white border border-pink-100/90">
        <div class="text-xs font-semibold text-pink-700 mb-1.5">Total Payable Amount</div>
        <div class="font-mono-tabular text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 leading-none">
          ${displayAmount}
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>${escCurrency}</span>
          <span aria-hidden="true">·</span>
          <span>Instant Bank Settlement</span>
          <span aria-hidden="true">·</span>
          <span>Zero Fee</span>
        </div>
      </div>

      <!-- Merchant & Transaction IDs -->
      <div id="merchant" class="divide-y divide-pink-100/70 text-sm mb-7">
        <div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Merchant</span>
          <span class="font-semibold text-zinc-900 text-right break-words">${escPayeeName}</span>
        </div>
        <div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">UPI ID</span>
          <span class="font-mono-tabular text-xs sm:text-sm font-medium text-zinc-800 text-right break-all">${escPayeeVpa}</span>
        </div>
        <div id="reference" class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Reference ID</span>
          <span class="font-mono-tabular text-xs sm:text-sm font-medium text-zinc-800 text-right break-all">${escRefId}</span>
        </div>
        ${
          escTxnId && escTxnId !== escRefId
            ? `<div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Transaction ID</span>
          <span class="font-mono-tabular text-xs font-medium text-zinc-600 text-right break-all">${escTxnId}</span>
        </div>`
            : ''
        }
      </div>

      <!-- Choose UPI App (4 Buttons with Logos) -->
      <div class="mb-5">
        <div class="text-xs font-semibold text-zinc-500 mb-2.5">Select your payment app</div>
        <div class="grid grid-cols-2 gap-2">
          <!-- Google Pay -->
          <a
            href="${gpayUri}"
            onclick="return handleAppLaunch(event, '${intentGpay}')"
            class="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200/90 hover:border-pink-300 bg-white hover:bg-zinc-50 shadow-2xs transition-all duration-150 group"
          >
            <div class="w-7 h-7 rounded-lg bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 24 24" class="w-4 h-4"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
            </div>
            <span class="text-xs font-semibold text-zinc-900 group-hover:text-pink-600 transition-colors">Google Pay</span>
          </a>

          <!-- PhonePe -->
          <a
            href="${phonepeUri}"
            onclick="return handleAppLaunch(event, '${intentPhonepe}')"
            class="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200/90 hover:border-pink-300 bg-white hover:bg-zinc-50 shadow-2xs transition-all duration-150 group"
          >
            <div class="w-7 h-7 rounded-lg bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 24 24" class="w-4.5 h-4.5 shrink-0" fill="#5f259f"><path d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"/></svg>
            </div>
            <span class="text-xs font-semibold text-zinc-900 group-hover:text-pink-600 transition-colors">PhonePe</span>
          </a>

          <!-- Paytm -->
          <a
            href="${paytmUri}"
            onclick="return handleAppLaunch(event, '${intentPaytm}')"
            class="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200/90 hover:border-pink-300 bg-white hover:bg-zinc-50 shadow-2xs transition-all duration-150 group"
          >
            <div class="w-7 h-7 rounded-lg bg-[#002970] shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 32 32" class="w-5 h-5"><text x="3" y="19" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="10" fill="#FFFFFF">Pay</text><text x="19" y="19" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="10" fill="#00BAF2">tm</text></svg>
            </div>
            <span class="text-xs font-semibold text-zinc-900 group-hover:text-pink-600 transition-colors">Paytm</span>
          </a>

          <!-- BHIM / Any UPI -->
          <a
            href="${escUpi}"
            onclick="return handleUpiLaunch(event)"
            class="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200/90 hover:border-pink-300 bg-white hover:bg-zinc-50 shadow-2xs transition-all duration-150 group"
          >
            <div class="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/80 shadow-2xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 32 32" class="w-4 h-4" fill="none"><path d="M15 7l7 9-7 9" stroke="#009746" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 7l7 9-7 9" stroke="#F47920" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <span class="text-xs font-semibold text-zinc-900 group-hover:text-pink-600 transition-colors">Any UPI App</span>
          </a>
        </div>
      </div>

      <!-- QR Code Section for Camera Scanner -->
      <div class="p-4 mb-6 rounded-2xl bg-zinc-50 border border-pink-100/90 flex flex-col items-center justify-center text-center">
        <div class="w-44 h-44 bg-white p-2.5 rounded-xl border border-zinc-200/90 shadow-2xs">
          ${qrSvg}
        </div>
        <div class="mt-2.5 text-xs font-semibold text-zinc-700">Scan QR with any UPI App</div>
        <div class="text-[11px] text-zinc-400">Open GPay, PhonePe, Paytm, or Camera to scan</div>
      </div>

      <!-- Primary Pink CTA Button: "Pay via UPI" -->
      <div id="pay-action">
        <a
          href="${escUpi}"
          onclick="return handleUpiLaunch(event)"
          class="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-pink-600 hover:bg-pink-500 active:bg-pink-700 active:scale-[0.99] text-white font-semibold text-base shadow-lg shadow-pink-600/25 transition-all duration-150 flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
        >
          <span>Pay via Installed UPI App</span>
          <span aria-hidden="true" class="text-lg leading-none">→</span>
        </a>
        <p id="upi-status-text" class="mt-3 text-center text-xs text-zinc-500">
          Tap the pink button above to launch your UPI app, or scan the QR code.
        </p>
      </div>
    </section>
  </main>

  <!-- Minimal Quiet Footer -->
  <footer class="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 border-t border-pink-100/80 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
    <span>Windface Instant UPI Checkout</span>
    <span class="font-mono-tabular">${escPayeeVpa}</span>
  </footer>

  <script>
    var SCHEME_URI = ${JSON.stringify(targetScheme)};
    var INTENT_URI = ${JSON.stringify(targetIntent)};

    function handleAppLaunch(evt, intentUri) {
      var statusEl = document.getElementById('upi-status-text');
      if (statusEl) {
        statusEl.textContent = 'Opening selected app for payment...';
        statusEl.className = 'mt-3 text-center text-xs font-medium text-pink-600';
      }
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      if (isAndroid && intentUri) {
        setTimeout(function() {
          if (!document.hidden) {
            window.location.href = intentUri;
          }
        }, 450);
      }
      return true;
    }

    function handleUpiLaunch(evt) {
      var statusEl = document.getElementById('upi-status-text');
      if (statusEl) {
        statusEl.textContent = 'Opening your UPI app for payment...';
        statusEl.className = 'mt-3 text-center text-xs font-medium text-pink-600';
      }
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      if (isAndroid && INTENT_URI) {
        setTimeout(function() {
          if (!document.hidden) {
            window.location.href = INTENT_URI;
          }
        }, 450);
      }
      return true;
    }

    ${
      autoRedirect
        ? `(function() {
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      if (isMobile) {
        setTimeout(function() {
          window.location.href = SCHEME_URI;
          if (isAndroid && INTENT_URI) {
            setTimeout(function() {
              if (!document.hidden) {
                window.location.href = INTENT_URI;
              }
            }, 450);
          }
        }, 120);
      }
    })();`
        : ''
    }
  </script>
</body>
</html>`;
}

export function buildE2bUpiGatewayPy(): string {
  return `# UPI_GATEWAY_V6
import http.server, socketserver, urllib.parse, base64, html, json

PORT = 8090
WINDFACE_LOGO = ${JSON.stringify(WINDFACE_LOGO_DATA_URI)}
DEFAULT_SAMPLE_UPI = "upi://pay?pa=blinkit.payu@hdfcbank&pn=Blink%20Commerce%20Private%20Limited&tr=31400926414&tid=PPPL314009264142010262026086ad78108&am=74.00&cu=INR&tn=UPIIntent"

class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/health':
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'OK')
            return

        qs = urllib.parse.parse_qs(parsed.query)
        encoded_u = (qs.get('u') or [''])[0].strip()
        app_choice = (qs.get('app') or ['upi'])[0].strip().lower()

        upi_uri = ''
        if encoded_u:
            try:
                pad = '=' * (-len(encoded_u) % 4)
                upi_uri = base64.urlsafe_b64decode(encoded_u + pad).decode('utf-8').strip()
            except Exception:
                upi_uri = ''
        elif parsed.path == '/':
            upi_uri = DEFAULT_SAMPLE_UPI

        if not upi_uri or not upi_uri.lower().startswith('upi://'):
            self.send_response(400)
            self.send_header('Content-Type', 'text/plain; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'Invalid or missing UPI payment link.')
            return

        q_idx = upi_uri.find('?')
        query_part = upi_uri[q_idx + 1:] if q_idx >= 0 else ''

        gpay_uri = f'tez://upi/pay?{query_part}'
        phonepe_uri = f'phonepe://pay?{query_part}'
        paytm_uri = f'paytmmp://pay?{query_part}'
        bhim_uri = f'bhim://upi/pay?{query_part}'

        intent_upi = f'intent://pay?{query_part}#Intent;scheme=upi;end'
        intent_gpay = f'intent://upi/pay?{query_part}#Intent;scheme=tez;package=com.google.android.apps.nbu.paisa.user;end'
        intent_phonepe = f'intent://pay?{query_part}#Intent;scheme=phonepe;package=com.phonepe.app;end'
        intent_paytm = f'intent://pay?{query_part}#Intent;scheme=paytmmp;package=net.one97.paytm;end'

        target_scheme = upi_uri
        target_intent = intent_upi
        if app_choice == 'gpay':
            target_scheme = gpay_uri
            target_intent = intent_gpay
        elif app_choice == 'phonepe':
            target_scheme = phonepe_uri
            target_intent = intent_phonepe
        elif app_choice == 'paytm':
            target_scheme = paytm_uri
            target_intent = intent_paytm
        elif app_choice == 'bhim':
            target_scheme = bhim_uri

        params = urllib.parse.parse_qs(query_part)
        raw_payee_name = (params.get('pn') or ['Merchant'])[0]
        payee_name = html.escape(raw_payee_name)
        payee_vpa = html.escape((params.get('pa') or ['Verified UPI Merchant'])[0])
        amount = html.escape((params.get('am') or [''])[0])
        raw_tr = (params.get('tr') or [''])[0]
        raw_tid = (params.get('tid') or [''])[0]
        ref_id = html.escape(raw_tr or raw_tid or 'Instant Intent')
        txn_id = html.escape(raw_tid)
        currency = html.escape((params.get('cu') or ['INR'])[0])

        display_amount = f'&#8377;{amount}' if amount else 'UPI Payment'
        esc_upi = html.escape(upi_uri, quote=True)

        txn_row_html = ''
        if txn_id and txn_id != ref_id:
            txn_row_html = f"""<div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Transaction ID</span>
          <span class="font-mono-tabular text-xs font-medium text-zinc-600 text-right break-all">{txn_id}</span>
        </div>"""

        page_html = f"""<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Windface · Pay {payee_name}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {{
      theme: {{
        extend: {{
          fontFamily: {{
            sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          }},
        }},
      }},
    }};
  </script>
  <style>
    body {{
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: #FFF9FB;
      background-image: radial-gradient(circle at 50% 0%, #FFE4EF 0%, #FFF9FB 55%, #FFFFFF 100%);
      color: #18181B;
      min-height: 100vh;
      margin: 0;
      -webkit-font-smoothing: antialiased;
    }}
    .font-mono-tabular {{
      font-family: 'JetBrains Mono', monospace;
      font-variant-numeric: tabular-nums;
    }}
    .balance-text {{
      text-wrap: balance;
    }}
  </style>
</head>
<body class="min-h-screen flex flex-col bg-[#FFF9FB] text-zinc-900 selection:bg-pink-100 selection:text-pink-900">
  <header class="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-pink-100">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
      <a href="#checkout-card" class="inline-flex items-center gap-3 text-zinc-900 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl">
        <span class="relative inline-flex items-center justify-center w-10 h-10 rounded-xl overflow-hidden transition-transform duration-150 group-hover:scale-[1.03]">
          <img
            src="{WINDFACE_LOGO}"
            alt="Windface"
            referrerpolicy="no-referrer"
            class="w-full h-full object-cover rounded-xl"
          />
        </span>
        <span class="text-lg font-bold tracking-tight text-zinc-900">Windface</span>
      </a>

      <nav aria-label="Checkout sections" class="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
        <a href="#summary" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Summary</a>
        <a href="#merchant" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Merchant</a>
        <a href="#reference" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Reference</a>
        <a href="#pay-action" class="hover:text-pink-600 hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0">Pay</a>
      </nav>

      <div class="flex items-center shrink-0">
        <a
          href="{esc_upi}"
          onclick="return handleUpiLaunch(event)"
          class="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 active:bg-pink-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-pink-600/20 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
        >
          Pay via UPI
        </a>
      </div>
    </div>
  </header>

  <main class="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col items-center justify-center">
    <section
      id="checkout-card"
      aria-label="UPI Payment Checkout"
      class="w-full max-w-md bg-white rounded-3xl border border-pink-100/90 p-6 sm:p-8 shadow-[0_20px_50px_-15px_rgba(219,39,119,0.12)]"
    >
      <div id="summary" class="pb-5 border-b border-pink-100/80">
        <div class="flex items-center gap-2 text-xs font-medium text-pink-600 mb-1.5">
          <span>Windface Checkout</span>
          <span aria-hidden="true">·</span>
          <span class="text-zinc-500">NPCI UPI Intent</span>
        </div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 balance-text leading-snug">
          {payee_name}
        </h1>
      </div>

      <div class="my-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-pink-50/90 via-rose-50/50 to-white border border-pink-100/90">
        <div class="text-xs font-semibold text-pink-700 mb-1.5">Total Payable Amount</div>
        <div class="font-mono-tabular text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 leading-none">
          {display_amount}
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>{currency}</span>
          <span aria-hidden="true">·</span>
          <span>Instant Bank Settlement</span>
          <span aria-hidden="true">·</span>
          <span>Zero Fee</span>
        </div>
      </div>

      <div id="merchant" class="divide-y divide-pink-100/70 text-sm mb-7">
        <div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Merchant</span>
          <span class="font-semibold text-zinc-900 text-right break-words">{payee_name}</span>
        </div>
        <div class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">UPI ID</span>
          <span class="font-mono-tabular text-xs sm:text-sm font-medium text-zinc-800 text-right break-all">{payee_vpa}</span>
        </div>
        <div id="reference" class="py-3 flex items-baseline justify-between gap-4">
          <span class="text-zinc-500 whitespace-nowrap shrink-0">Reference ID</span>
          <span class="font-mono-tabular text-xs sm:text-sm font-medium text-zinc-800 text-right break-all">{ref_id}</span>
        </div>
        {txn_row_html}
      </div>

      <div id="pay-action">
        <a
          href="{esc_upi}"
          onclick="return handleUpiLaunch(event)"
          class="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-pink-600 hover:bg-pink-500 active:bg-pink-700 active:scale-[0.99] text-white font-semibold text-base shadow-lg shadow-pink-600/25 transition-all duration-150 flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
        >
          <span>Pay via UPI</span>
          <span aria-hidden="true" class="text-lg leading-none">→</span>
        </a>
        <p id="upi-status-text" class="mt-3 text-center text-xs text-zinc-500">
          Tap the pink button above to open your UPI payment app.
        </p>
      </div>
    </section>
  </main>

  <footer class="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 border-t border-pink-100/80 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
    <span>Windface Instant UPI Checkout</span>
    <span class="font-mono-tabular">{payee_vpa}</span>
  </footer>

  <script>
    var SCHEME_URI = {json.dumps(target_scheme)};
    var INTENT_URI = {json.dumps(target_intent)};

    function handleUpiLaunch(evt) {{
      var statusEl = document.getElementById('upi-status-text');
      if (statusEl) {{
        statusEl.textContent = 'Opening your UPI app for payment...';
        statusEl.className = 'mt-3 text-center text-xs font-medium text-pink-600';
      }}
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      if (isAndroid && INTENT_URI) {{
        setTimeout(function() {{
          if (!document.hidden) {{
            window.location.href = INTENT_URI;
          }}
        }}, 450);
      }}
      return true;
    }}

    (function() {{
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      if (isMobile) {{
        setTimeout(function() {{
          window.location.href = SCHEME_URI;
          if (isAndroid && INTENT_URI) {{
            setTimeout(function() {{
              if (!document.hidden) {{
                window.location.href = INTENT_URI;
              }}
            }}, 450);
          }}
        }}, 120);
      }}
    }})();
  </script>
</body>
</html>"""
        body = page_html.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

ReusableTCPServer(('0.0.0.0', PORT), Handler).serve_forever()
`;
}
