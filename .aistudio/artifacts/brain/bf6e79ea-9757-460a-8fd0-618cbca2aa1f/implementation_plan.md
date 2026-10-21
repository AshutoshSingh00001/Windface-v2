# Blinkit & Zomato Payments (`zpaykit/init`) Gateway Connectivity & Auto-Recovery Plan

This plan resolves the network connection failure where Blinkit's embedded Zomato Payments iframe (`https://www.zomato.com/zpaykit/init`) fails to load on `https://blinkit.com/checkout`, preventing UPI QR code and payment link extraction.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural decisions have been confirmed based on your preferences:

- **Confirmed Decision 1 — Nationwide India Proxy Routing with Direct Fallback**: Route payment gateway connections (`zomato.com`, `razorpay.com`, `juspay.in`, `payu.in`, `paytm.com`, `phonepe.com`) through fast nationwide India residential peers (`-cc-in` without strict city locking) with a tight 4-second connect timeout, and automatically fall back to a **direct TCP tunnel** (`socket.create_connection`) if the upstream proxy returns `403`/`407`/`502`/`522` or times out—eliminating `ERR_TUNNEL_CONNECTION_FAILED` inside payment iframes.
- **Confirmed Decision 2 — Auto-Reload Checkout & Re-Submit "Proceed to Pay"**: Because `https://www.zomato.com/zpaykit/init` is initialized via a one-time form `POST` into `iframe[name="payment_widget"]`, a failed iframe (`chrome-error://chromewebdata/` or empty body) cannot recover passively. The browser engine will automatically detect dead/blank payment iframes, reload `/checkout` to re-trigger the `zpaykit/init` POST handshake, and if needed re-open the Cart drawer and click **Proceed to Pay** to initialize a fresh payment session.

---

## 1. Overview & Core Concept

- **What It Does**: Ensures 100% reliable loading and interaction with embedded cross-origin payment gateways (specifically Blinkit's Zomato Payments `zpaykit/init` widget) inside the E2B sandbox browser so the agent can select UPI, generate the QR code, and deliver the standalone scannable QR card + one-tap payment deep links in Telegram.
- **Target Audience / Persona**: Users completing end-to-end quick-commerce and e-commerce checkouts via Telegram who require instant, dependable UPI QR and payment link generation without proxy tunnel drops.
- **Key Value**: Eliminates blank payment widgets and `zomato.com` connection failures by combining resilient multi-path proxy tunneling (City Peer → Nationwide India Peer → Direct Socket Fallback) with self-healing checkout iframe recovery.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Checkout & Gateway Initialization**: When the agent reaches `https://blinkit.com/checkout` (with confirmed items and delivery address), the local proxy bridge routes `www.zomato.com` traffic through the fastest available nationwide Indian peer or direct fallback so `zpaykit/init` renders immediately.
  2. **Automatic Dead-Iframe Recovery**: If the sandbox browser tab was previously stuck on a checkout page with a crashed `payment_widget` iframe (`chrome-error://chromewebdata/`), the agent automatically reloads the checkout flow and re-triggers **Proceed to Pay** without manual user intervention.
  3. **UPI QR Extraction & Delivery**: Once `zpaykit/init` renders payment options, the autonomous poller selects **UPI / Generate QR**, decodes the QR code, and sends the high-contrast standalone QR image and clickable payment links (`Tap to Pay`, `Google Pay`, `PhonePe`, `Paytm`) to Telegram.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: High-trust fintech payment card presentation in Telegram paired with clean, real-time step telemetry.
  - *Color Palette & Mood*: Deep slate backgrounds (`--background: #0f172a`, `--card: #1e293b`), emerald confirmation accents (`--primary: #10b981`), and pure white QR quiet zones (`#ffffff`) for instant camera recognition.
  - *Typography & Hierarchy*: Clean sans-serif labels (`Inter`) paired with monospace (`JetBrains Mono`) for rupee amounts (`₹263`), merchant VPAs, and UPI reference IDs.
  - *Interactive Feedback & Motion*: Concise Telegram progress updates (`🔄 Recovering Zomato payment gateway iframe...`, `🔍 Extracting UPI QR code & payment link...`) followed by immediate photo + deep-link button delivery.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: True Multi-Tier Tunnel Fallback in Proxy Bridge (`V7`)**
  - *Chosen Approach*: Upgrade the in-sandbox Python proxy bridge (`127.0.0.1:8888`) so that:
    1. Payment gateway and checkout domains (`zomato.com`, `razorpay.com`, `juspay.in`, `payu.in`, `billdesk.com`) bypass slow city-locked residential peers (`-city-patna`) and immediately use low-latency nationwide India peers (`-cc-in`) with a 4-second connect timeout.
    2. If Oxylabs returns any non-200 response (`403`, `407`, `502`, `522`) or times out on `CONNECT host:port`, the proxy bridge immediately establishes a **direct TCP connection** (`socket.create_connection((target_host, target_port))`) and returns `HTTP/1.1 200 Connection Established` to Chrome instead of returning `502 Bad Gateway`.
  - *Why*: Previously, when the Patna residential peer dropped or Oxylabs rejected `www.zomato.com:443`, the proxy bridge returned `502 Bad Gateway`, causing Chrome to abort the `zpaykit/init` iframe with `ERR_TUNNEL_CONNECTION_FAILED`.
  - *Alternatives Considered*: Strict proxy-only mode without direct fallback leaves checkout permanently broken whenever a residential exit node drops TLS connections to `zomato.com`.

- **Decision 2: Self-Healing POST Iframe Recovery on `/checkout`**
  - *Chosen Approach*: Add automatic health inspection for `iframe[name="payment_widget"]` and `iframe[src*="zpaykit"]`. If the iframe URL is `chrome-error://chromewebdata/`, `about:blank`, or its DOM body remains empty / displays an error message (`connection failed`, `something went wrong`, `retry`), automatically reload `/checkout` and, if needed, re-click the Cart button and **Proceed to Pay** button to re-post the payment initialization payload.
  - *Why*: Blinkit's checkout widget submits an authenticated POST request to `https://www.zomato.com/zpaykit/init`. Simply waiting on a page whose iframe already failed will never re-send the POST payload unless `/checkout` or **Proceed to Pay** is re-triggered.
  - *Alternatives Considered*: Opening `https://www.zomato.com/zpaykit/init` directly in a new tab via `GET` fails because `zpaykit/init` requires the signed POST payload from Blinkit's parent checkout page.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   Blinkit Checkout Page (/checkout)                        │
│   Parent Frame (blinkit.com)  ───(Signed Form POST)──►  iframe[name=       │
│                                                         "payment_widget"]  │
│                                                         (zomato.com/       │
│                                                          zpaykit/init)     │
└──────────────────┬─────────────────────────────────────────────┬───────────┘
                   │                                             │
                   ▼                                             ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            Self-Healing Checkout & Iframe Recovery (BrowserManager)        │
│  ┌────────────────────────────────────┐  ┌───────────────────────────────┐ │
│  │ Broken Iframe Detector             │  │ Zomato Payment Widget Driver  │ │
│  │ • Detects chrome-error:// or blank │  │ • Expands UPI / QR section    │ │
│  │ • Auto-reloads /checkout           │  │ • Clicks Generate QR / Pay    │ │
│  │ • Re-submits Cart → Proceed to Pay │  │ • Decodes Canvas/Img/DOM URI  │ │
│  └────────────────────────────────────┘  └───────────────────────────────┘ │
└──────────────────────────────────────┬─────────────────────────────────────┘
                                       │
                                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            In-Sandbox Smart Proxy Bridge V7 (127.0.0.1:8888)               │
│  ┌─────────────────────────┐   ┌───────────────────────┐   ┌─────────────┐ │
│  │ Tier 1: City Peer       │──►│ Tier 2: Nationwide IN │──►│ Tier 3:     │ │
│  │ (-cc-in-city-patna)     │   │ (-cc-in Fast Pool)    │   │ Direct TCP  │ │
│  │ (Skipped for zomato.com)│   │ (Primary for Gateways)│   │ Fallback    │ │
│  └─────────────────────────┘   └───────────────────────┘   └─────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Gateway Domain Classification**: Set of payment/checkout host suffixes (`zomato.com`, `zpaykit`, `razorpay.com`, `juspay.in`, `payu.in`, `paytm.com`, `phonepe.com`, `billdesk.com`) that prioritize low-latency nationwide Indian routing (`-cc-in`) followed by direct TCP socket fallback.
- **Payment Iframe Health State**: Tracks whether `<iframe name="payment_widget">` on `blinkit.com/checkout` is in `healthy` (loaded `zomato.com/zpaykit` with interactive payment options), `loading` (spinner active), or `failed` (`chrome-error://chromewebdata/`, empty body after timeout, or error banner).

### Interactive Component & State Mapping

- **Smart Proxy Bridge (`generatePythonProxyScript` V7)**:
  - *State Mutation*: Parses the target `host:port` from the incoming `CONNECT` or HTTP request line. If the host matches a payment gateway domain (`zomato.com`, etc.), skips single-city peer locking to avoid Patna peer bottlenecks, attempts nationwide India (`-cc-in`) with a 4s timeout, and if upstream fails for any reason, connects directly to `(target_host, target_port)` and sends `HTTP/1.1 200 Connection Established` so the browser tunnel never breaks.
- **Checkout Iframe Auto-Recovery (`recoverBrokenCheckoutIframe`)**:
  - *State Mutation*: Invoked automatically inside `checkoutAndExtractQr`, `navigate`, and `getStateSummary` when on `/checkout`. Inspects `iframe[name="payment_widget"]` and child frames. If `chrome-error://` or blank DOM is detected, refreshes the proxy bridge, reloads `/checkout`, waits for the POST iframe to populate, and if still unpopulated, clicks the Cart button (`div[class*="CartButton"]`) and clicks **Proceed to Pay** to initiate a fresh payment session.
- **Zomato Payment Widget (`zpaykit`) UPI QR Selector**:
  - *State Mutation*: Once `zpaykit/init` loads inside the iframe, automatically clicks any collapsed **UPI** / **Pay via UPI** / **Generate QR** / **Scan & Pay** option, waits for the QR `<canvas>` or `<img>` or `upi://pay` URI to appear, and triggers standalone QR PNG + deep-link delivery to Telegram.
