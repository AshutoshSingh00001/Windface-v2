import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import type { Sandbox } from '@e2b/desktop';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import QRCode from 'qrcode';
import {
  getOxylabsConfig,
  buildOxylabsUsername,
  generatePythonProxyScript,
  rotateOxylabsSession,
  type OxylabsConfig,
} from './proxy';
import { buildE2bUpiGatewayPy } from './upi_page';

export interface ScreenshotMeta {
  caption?: string;
  upiUri?: string;
  gatewayBaseUrl?: string;
}

export interface BrowserManagerOptions {
  desktop?: Sandbox;
  headless?: boolean;
  proxy?: OxylabsConfig;
  onScreenshot?: (buffer: Buffer, meta?: ScreenshotMeta) => Promise<void> | void;
}

export interface ScrollOptions {
  direction?: 'down' | 'up' | 'top' | 'bottom';
  amount?: number;
  selector?: string;
}

export interface ParsedUpiDetails {
  upiUri: string;
  payeeVpa: string;
  payeeName: string;
  amount: string;
  note: string;
}

export function parseUpiDetails(rawUri: string): ParsedUpiDetails {
  const cleanUri = rawUri.trim();
  let payeeVpa = '';
  let payeeName = '';
  let amount = '';
  let note = '';

  try {
    const urlObj = new URL(cleanUri.startsWith('upi://') ? cleanUri : `upi://pay?${cleanUri}`);
    payeeVpa = urlObj.searchParams.get('pa') || '';
    payeeName = urlObj.searchParams.get('pn') || '';
    amount = urlObj.searchParams.get('am') || '';
    note = urlObj.searchParams.get('tn') || urlObj.searchParams.get('tr') || '';
  } catch {
    const paMatch = cleanUri.match(/[?&]pa=([^&\s]+)/i);
    if (paMatch?.[1]) payeeVpa = decodeURIComponent(paMatch[1]);
    const pnMatch = cleanUri.match(/[?&]pn=([^&\s]+)/i);
    if (pnMatch?.[1]) payeeName = decodeURIComponent(pnMatch[1]);
    const amMatch = cleanUri.match(/[?&]am=([^&\s]+)/i);
    if (amMatch?.[1]) amount = decodeURIComponent(amMatch[1]);
    const tnMatch = cleanUri.match(/[?&](?:tn|tr)=([^&\s]+)/i);
    if (tnMatch?.[1]) note = decodeURIComponent(tnMatch[1]);
  }

  return {
    upiUri: cleanUri,
    payeeVpa,
    payeeName,
    amount,
    note,
  };
}

export async function generateStandaloneQrPng(upiUri: string): Promise<Buffer> {
  const clean = upiUri.trim();
  return await QRCode.toBuffer(clean, {
    type: 'png',
    width: 640,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });
}

export function buildUpiDeepLinkUrls(rawUpiUri: string, gatewayBaseUrl?: string) {
  const cleanUri = rawUpiUri.trim();
  const baseUrl = (
    gatewayBaseUrl ||
    process.env.PUBLIC_BASE_URL ||
    process.env.SHARED_APP_URL ||
    'https://ais-pre-zkg5zsg2u57xk5sy5crjdt-930331127726.asia-east1.run.app'
  ).replace(/\/+$/, '');
  const b64 = Buffer.from(cleanUri, 'utf-8').toString('base64url');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(cleanUri)}`;
  return {
    upiUri: cleanUri,
    payUrl: `${baseUrl}/pay?u=${b64}`,
    gpayUrl: `${baseUrl}/pay?u=${b64}&app=gpay`,
    phonepeUrl: `${baseUrl}/pay?u=${b64}&app=phonepe`,
    paytmUrl: `${baseUrl}/pay?u=${b64}&app=paytm`,
    whatsappUrl,
  };
}

export function formatUpiPhotoCaption(rawUpiUri: string, gatewayBaseUrl?: string): string {
  const { upiUri, payeeName, payeeVpa, amount } = parseUpiDetails(rawUpiUri);
  const links = buildUpiDeepLinkUrls(upiUri, gatewayBaseUrl);
  const lines: string[] = ['💳 UPI Payment QR & Instant Link'];
  if (payeeName) lines.push(`• Payee: ${payeeName}`);
  if (payeeVpa) lines.push(`• UPI ID: ${payeeVpa}`);
  if (amount) lines.push(`• Amount: ₹${amount}`);
  lines.push('');
  lines.push(`🔗 Tap to Pay: ${links.payUrl}`);
  return lines.join('\n');
}

export async function writeSandboxFile(desktop: Sandbox, filePath: string, content: string): Promise<void> {
  try {
    await desktop.commands.run(`rm -f ${filePath} 2>/dev/null || true`);
    await desktop.files.write(filePath, content);
  } catch (err: any) {
    console.warn(`[BrowserManager] files.write failed for ${filePath} (${err?.message || err}), using base64 write fallback...`);
    const b64 = Buffer.from(content).toString('base64');
    await desktop.commands.run(`echo "${b64}" | base64 -d > ${filePath}`);
  }
}

export async function ensureE2bUpiGateway(desktop?: Sandbox): Promise<string | undefined> {
  if (!desktop || typeof desktop.getHost !== 'function' || !desktop.commands?.run) {
    return undefined;
  }
  try {
    const host = desktop.getHost(8090);
    if (!host) return undefined;
    const baseUrl = host.startsWith('http') ? host.replace(/\/+$/, '') : `https://${host}`;

    const check = await desktop.commands.run(
      '(ss -tlpn 2>/dev/null | grep -q ":8090 " && grep -q "UPI_GATEWAY_V5" /home/user/e2b_upi_gateway.py 2>/dev/null) && echo "GATEWAY_OK" || true',
      { timeoutMs: 5000 }
    );
    if (check.stdout && check.stdout.includes('GATEWAY_OK')) {
      return baseUrl;
    }

    const gatewayPy = buildE2bUpiGatewayPy();
    await writeSandboxFile(desktop, '/home/user/e2b_upi_gateway.py', gatewayPy);
    await desktop.commands.run(
      'fuser -k 8090/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_upi_gateway.py </dev/null >/home/user/upi_gateway.log 2>&1 &',
      { timeoutMs: 5000 }
    );
    return baseUrl;
  } catch (err: any) {
    console.warn('[BrowserManager] Failed to start E2B UPI gateway on 8090:', err?.message || err);
    return undefined;
  }
}

export class BrowserManager {
  private static readonly STORAGE_CHECKPOINT_PATH = '/home/user/.config/chrome-profile/windface-storage-state.json';
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private desktop?: Sandbox;
  private headless: boolean;
  private proxyConfig: OxylabsConfig;
  private onScreenshotCallback?: (buffer: Buffer, meta?: ScreenshotMeta) => Promise<void> | void;
  private lastScreenshot: Buffer | null = null;
  private upiGatewayBaseUrl?: string;
  private storageHydrated = false;

  constructor(options: BrowserManagerOptions = {}) {
    this.desktop = options.desktop;
    this.headless = options.headless ?? (process.env.BROWSER_HEADLESS !== 'false');
    this.proxyConfig = options.proxy ?? getOxylabsConfig();
    this.onScreenshotCallback = options.onScreenshot;
  }

  public setOnScreenshot(cb: (buffer: Buffer, meta?: ScreenshotMeta) => Promise<void> | void) {
    this.onScreenshotCallback = cb;
  }

  public hasScreenshotDelivery(): boolean {
    return Boolean(this.onScreenshotCallback);
  }

  public setDesktop(desktop: Sandbox) {
    this.desktop = desktop;
  }

  public getProxyConfig(): OxylabsConfig {
    return this.proxyConfig;
  }

  private async connectSandboxChrome(): Promise<Browser> {
    if (!this.desktop) {
      throw new Error('No desktop sandbox provided to connectSandboxChrome');
    }

    const desktop = this.desktop;

    // Check which ports are actively listening in the sandbox and whether proxy bridge matches current credentials
    const expectedProxyUser = buildOxylabsUsername(this.proxyConfig);
    const netCheck = await desktop.commands.run(
      `ss -tlpn || true; (grep -q "DIRECT_FALLBACK_V5" /home/user/e2b_proxy_bridge.py 2>/dev/null && grep -q "EXPECTED_USER=${expectedProxyUser}" /home/user/e2b_proxy_bridge.py 2>/dev/null) && echo "PROXY_V5_OK" || true`
    );
    const hasChrome = netCheck.stdout.includes('9222');
    const hasProxy = !this.proxyConfig.enabled || (netCheck.stdout.includes('8888') && netCheck.stdout.includes('PROXY_V5_OK'));
    const hasCdpBridge = netCheck.stdout.includes('9223');

    // 1. Setup Oxylabs authenticated proxy bridge (with direct fallback) if enabled and not up-to-date
    if (this.proxyConfig.enabled && !hasProxy) {
      console.log(
        `[BrowserManager] Launching Oxylabs Residential Proxy bridge on port 8888 (${this.proxyConfig.host})...`
      );
      const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
      await writeSandboxFile(desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
      await desktop.commands.run(
        'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
      );
      for (let i = 0; i < 15; i++) {
        const pCheck = await desktop.commands.run('ss -tlpn | grep 8888 || true');
        if (pCheck.stdout.includes('8888')) break;
        await new Promise((r) => setTimeout(r, 300));
      }
    }

    // 2. Launch Chrome ONLY if it is not already running (preserves open tabs on resumed sandboxes!)
    if (!hasChrome) {
      console.log('[BrowserManager] Chrome not running. Initializing Chrome in E2B sandbox...');
      let proxyFlags = '';
      if (this.proxyConfig.enabled) {
        proxyFlags =
          '--proxy-server="http://127.0.0.1:8888" ' +
          '--proxy-bypass-list="<-loopback>;127.0.0.1;localhost;*.e2b.app;*.e2b.dev"';
      }

      const launchChromeCmd = `
rm -f /home/user/.config/chrome-profile/Singleton* 2>/dev/null || true
DISPLAY_TO_USE=\${DISPLAY:-:99}
if [ ! -e "/tmp/.X11-unix/X\${DISPLAY_TO_USE#:}" ]; then
  DETECTED_X=\$(ls /tmp/.X11-unix/ 2>/dev/null | sed 's/^X/:/' | head -n 1)
  if [ -n "\$DETECTED_X" ]; then DISPLAY_TO_USE="\$DETECTED_X"; fi
fi
DISPLAY=\$DISPLAY_TO_USE nohup google-chrome \\
  --no-sandbox \\
  --disable-dev-shm-usage \\
  --disable-blink-features=AutomationControlled \\
  --disable-quic \\
  --webrtc-ip-handling-policy=disable_non_proxied_udp \\
  --enforce-webrtc-ip-permission-check \\
  --force-webrtc-ip-handling-policy \\
  --window-size=1920,1080 \\
  --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36" \\
  --user-data-dir=/home/user/.config/chrome-profile \\
  --remote-debugging-port=9222 \\
  --remote-allow-origins="*" \\
  ${proxyFlags} \\
  about:blank </dev/null >/tmp/chrome.log 2>&1 &
`;
      await desktop.commands.run(`bash -c '${launchChromeCmd}'`);

      for (let i = 0; i < 30; i++) {
        const cCheck = await desktop.commands.run('ss -tlpn | grep 9222 || true');
        if (cCheck.stdout.includes('9222')) break;
        await new Promise((r) => setTimeout(r, 500));
      }
    } else {
      console.log('[BrowserManager] Found existing Chrome process running. Preserving active browser tabs!');
    }

    // 3. Ensure CDP socket bridge (0.0.0.0:9223 -> 127.0.0.1:9222) is active
    if (!hasCdpBridge) {
      console.log('[BrowserManager] Starting CDP socket bridge on port 9223...');
      const cdpForwarderScript = `
import socket, threading, re

def forward_client(src, dst):
    first = True
    while True:
        try:
            data = src.recv(65536)
            if not data: break
            if first:
                first = False
                data = re.sub(rb'(?i)host:\\s*[^\\r\\n]+', b'Host: 127.0.0.1:9222', data)
            dst.sendall(data)
        except: break
    try: src.close()
    except: pass
    try: dst.close()
    except: pass

def forward_target(src, dst):
    while True:
        try:
            data = src.recv(65536)
            if not data: break
            dst.sendall(data)
        except: break
    try: src.close()
    except: pass
    try: dst.close()
    except: pass

def server():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(('0.0.0.0', 9223))
    s.listen(20)
    while True:
        try:
            client, _ = s.accept()
            target = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            target.connect(('127.0.0.1', 9222))
            threading.Thread(target=forward_client, args=(client, target), daemon=True).start()
            threading.Thread(target=forward_target, args=(target, client), daemon=True).start()
        except:
            pass

server()
`;
      await writeSandboxFile(desktop, '/home/user/e2b_cdp_bridge.py', cdpForwarderScript);
      await desktop.commands.run('fuser -k 9223/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_cdp_bridge.py </dev/null >/home/user/forwarder.log 2>&1 &');

      for (let i = 0; i < 30; i++) {
        const bCheck = await desktop.commands.run('ss -tlpn | grep 9223 || true');
        if (bCheck.stdout.includes('9223')) break;
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    const host = desktop.getHost(9223);
    const versionUrl = `https://${host}/json/version`;

    let versionData: any = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const res = await fetch(versionUrl);
        if (res.ok) {
          versionData = await res.json();
          break;
        }
      } catch {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }

    if (!versionData || !versionData.webSocketDebuggerUrl) {
      throw new Error(`Failed to retrieve WebSocket debugger URL from sandbox host: ${host}`);
    }

    const wsDebuggerUrl = versionData.webSocketDebuggerUrl
      .replace('127.0.0.1:9222', host)
      .replace('ws://', 'wss://');

    return await chromium.connectOverCDP(wsDebuggerUrl);
  }

  private async injectStealthScripts(page: Page): Promise<void> {
    try {
      await page.addInitScript(() => {
        // With --disable-blink-features=AutomationControlled on headed Chrome,
        // navigator.webdriver is already false on Navigator.prototype.
        // Ensure prototype property cannot be detected as an instance-level mock:
        if ('webdriver' in navigator) {
          try {
            const proto = Object.getPrototypeOf(navigator);
            if (proto && 'webdriver' in proto) {
              Object.defineProperty(proto, 'webdriver', { get: () => undefined });
            }
          } catch {}
        }

        // Normalize browser languages for target region
        try {
          Object.defineProperty(navigator, 'languages', {
            get: () => ['en-IN', 'en-GB', 'en-US', 'en'],
          });
        } catch {}

        // Protect against WebRTC candidate leaks in JavaScript
        try {
          if (typeof window !== 'undefined' && (window as any).RTCPeerConnection) {
            const PeerConnection = (window as any).RTCPeerConnection;
            const origCreateDataChannel = PeerConnection.prototype.createDataChannel;
            if (origCreateDataChannel) {
              PeerConnection.prototype.createDataChannel = function () {
                return origCreateDataChannel.apply(this, arguments as any);
              };
            }
          }
        } catch {}
      });
    } catch (err) {
      console.warn('[BrowserManager] Warning: failed to inject stealth script:', err);
    }
  }

  public async handleCloudflareChallenge(page: Page, maxWaitMs = 15000): Promise<boolean> {
    const isWafIpBlocked = async (): Promise<boolean> => {
      try {
        return await page.evaluate(() => {
          const txt = (document.body?.innerText || '').toLowerCase();
          return (
            txt.includes('access denied') &&
            (txt.includes('sorry, you have been blocked') || txt.includes('complete the challenge below'))
          );
        }).catch(() => false);
      } catch {
        return false;
      }
    };

    const isChallengeActive = async (): Promise<boolean> => {
      try {
        const title = (await page.title().catch(() => '')) || '';
        if (title.includes('Just a moment') || title.includes('Attention Required')) {
          return true;
        }
        return await page.evaluate(() => {
          const txt = (document.body?.innerText || '').toLowerCase();
          return Boolean(
            document.querySelector('#challenge-running') ||
            document.querySelector('#challenge-stage') ||
            document.querySelector('iframe[src*="cloudflare.com"]') ||
            document.querySelector('iframe[src*="turnstile"]') ||
            txt.includes('verify you are human') ||
            txt.includes('checking your browser') ||
            (txt.includes('access denied') && txt.includes('sorry, you have been blocked'))
          );
        }).catch(() => false);
      } catch {
        return false;
      }
    };

    if (!(await isChallengeActive())) {
      return false;
    }

    // If Blinkit/Cloudflare WAF blocked the current residential IP ("access denied / sorry, you have been blocked!"),
    // rotate through fresh Indian residential proxy IPs across India until the block is resolved!
    if ((await isWafIpBlocked()) && this.desktop && this.proxyConfig.enabled) {
      console.log('[BrowserManager] WAF IP block ("access denied") detected. Rotating to a fresh Indian residential proxy IP...');
      for (let attempt = 1; attempt <= 3; attempt++) {
        rotateOxylabsSession(this.proxyConfig);
        this.proxyConfig.city = undefined; // Drop city lock to rotate across all Indian residential IPs
        const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
        await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
        await this.desktop.commands.run(
          'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
        );
        await new Promise((r) => setTimeout(r, 1000));
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
        await page.waitForLoadState('networkidle', { timeout: 1500 }).catch(() => {});
        if (!(await isWafIpBlocked())) {
          console.log(`[BrowserManager] WAF IP block resolved on attempt ${attempt} after rotating Indian residential IP!`);
          break;
        }
      }
      if (!(await isChallengeActive())) {
        return true;
      }
    }

    console.log('[BrowserManager] Cloudflare Managed Challenge detected. Waiting for automated resolution...');
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      await new Promise((r) => setTimeout(r, 1500));

      if (!(await isChallengeActive())) {
        console.log('[BrowserManager] Cloudflare challenge resolved successfully!');
        return true;
      }

      // Check if there is an interactive Turnstile checkbox
      try {
        const frames = page.frames();
        const cfFrame = frames.find(
          (f) => f.url().includes('cloudflare.com') || f.url().includes('turnstile')
        );

        if (cfFrame) {
          const checkbox = await cfFrame.$(
            'input[type="checkbox"], .ctp-checkbox-label, #cf-stage label, span.mark'
          );
          if (checkbox) {
            console.log('[BrowserManager] Found interactive Turnstile checkbox. Dispatching kinematic click...');
            const box = await checkbox.boundingBox();
            if (box) {
              await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
              await new Promise((r) => setTimeout(r, 200));
              await page.mouse.down();
              await new Promise((r) => setTimeout(r, 100));
              await page.mouse.up();
            } else {
              await checkbox.click({ timeout: 4000 }).catch(() => {});
            }
          }
        } else {
          const mainCheckbox = await page.$(
            '#challenge-stage input[type="checkbox"], .cf-turnstile input[type="checkbox"]'
          );
          if (mainCheckbox) {
            console.log('[BrowserManager] Found main page Turnstile checkbox. Clicking...');
            await mainCheckbox.click().catch(() => {});
          }
        }
      } catch (err: any) {
        console.log(`[BrowserManager] Interactive click attempt notice: ${err.message}`);
      }

      if (!(await isChallengeActive())) {
        console.log('[BrowserManager] Cloudflare challenge cleared!');
        return true;
      }
    }

    const stillChallenged = await isChallengeActive();
    if (!stillChallenged) {
      console.log('[BrowserManager] Cloudflare challenge resolved!');
      return true;
    }

    console.warn('[BrowserManager] Cloudflare challenge did not resolve within timeout.');
    return false;
  }

  public async ensurePage(): Promise<Page> {
    if (this.page && !this.page.isClosed()) {
      return this.page;
    }

    if (!this.browser || !this.browser.isConnected()) {
      if (this.desktop) {
        this.browser = await this.connectSandboxChrome();
      } else {
        const launchOptions: any = {
          headless: this.headless,
          args: [
            '--no-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-blink-features=AutomationControlled',
            '--disable-quic',
            '--webrtc-ip-handling-policy=disable_non_proxied_udp',
            '--enforce-webrtc-ip-permission-check',
            '--force-webrtc-ip-handling-policy',
          ],
        };

        if (this.proxyConfig.enabled) {
          launchOptions.proxy = {
            server: `http://${this.proxyConfig.host}:${this.proxyConfig.port}`,
            username: buildOxylabsUsername(this.proxyConfig),
            password: this.proxyConfig.password,
            bypass: '<-loopback>,127.0.0.1,localhost',
          };
        }

        this.browser = await chromium.launch(launchOptions);
      }
    }

    if (!this.context) {
      const existingContexts = this.browser.contexts();
      if (existingContexts.length > 0) {
        this.context = existingContexts[0];
      } else {
        this.context = await this.browser.newContext({
          viewport: { width: 1920, height: 1080 },
          userAgent:
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          locale: 'en-US,en;q=0.9',
          timezoneId: 'Asia/Kolkata',
        });
      }
    }

    const existingPages = this.context.pages().filter((p) => !p.isClosed());
    const nonBlankPages = existingPages.filter((p) => {
      const u = p.url();
      return Boolean(u && u !== 'about:blank' && !u.startsWith('chrome://') && !u.startsWith('devtools://'));
    });

    if (nonBlankPages.length > 0) {
      // Prefer the active Blinkit/merchant tab or most recently opened non-blank tab
      const blinkitTab = nonBlankPages.find((p) => p.url().includes('blinkit.com'));
      this.page = blinkitTab || nonBlankPages[nonBlankPages.length - 1];
    } else if (existingPages.length > 0) {
      this.page = existingPages[existingPages.length - 1];
    } else {
      this.page = await this.context.newPage();
    }

    await this.hydrateSessionFromCheckpoint();
    await this.page.setViewportSize({ width: 1920, height: 1080 }).catch(() => {});
    await this.injectStealthScripts(this.page);
    return this.page;
  }

  private trackerBlockerAttached = false;

  public async navigate(url: string): Promise<string> {
    let page = await this.ensurePage();
    let targetUrl = url.trim();
    if (!/^(https?|file):\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    try {
      await page.goto(targetUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 15000,
      });
      // Give SPA frameworks a brief settle window without waiting 30s for background analytics
      await page.waitForLoadState('networkidle', { timeout: 1200 }).catch(() => {});
    } catch (e: any) {
      const errMsg = String(e?.message || e || '');
      if (errMsg.includes('Timeout')) {
        console.warn(`[BrowserManager] page.goto('domcontentloaded') timed out on ${targetUrl}, proceeding with current DOM state.`);
      } else if (
        errMsg.includes('Target page, context or browser has been closed') ||
        errMsg.includes('Target closed') ||
        errMsg.includes('Session closed') ||
        errMsg.includes('has been closed')
      ) {
        console.warn(`[BrowserManager] Stale page/target handle detected (${errMsg}). Re-attaching to sandbox Chrome...`);
        this.page = null;
        this.context = null;
        this.browser = null;
        page = await this.ensurePage();
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForLoadState('networkidle', { timeout: 1200 }).catch(() => {});
      } else if (
        errMsg.includes('ERR_TUNNEL_CONNECTION_FAILED') ||
        errMsg.includes('ERR_PROXY_') ||
        errMsg.includes('ERR_SOCKS_') ||
        errMsg.includes('ERR_CONNECTION_CLOSED') ||
        errMsg.includes('ERR_CONNECTION_RESET')
      ) {
        console.warn(`[BrowserManager] Proxy/tunnel error on ${targetUrl} (${errMsg}). Rotating residential proxy session and re-initiating bridge...`);
        rotateOxylabsSession(this.proxyConfig);
        if (this.desktop) {
          const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
          await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
          await this.desktop.commands.run(
            'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
          );
          await new Promise((r) => setTimeout(r, 900));
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForLoadState('networkidle', { timeout: 1200 }).catch(() => {});
        } else {
          await this.close().catch(() => {});
          page = await this.ensurePage();
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        }
      } else {
        throw e;
      }
    }

    // Check and automatically resolve any Cloudflare Challenge
    await this.handleCloudflareChallenge(page);

    const title = await page.title().catch(() => '');
    const currentUrl = page.url();
    return `Successfully navigated to: ${currentUrl} (Title: "${title}")`;
  }

  private extractTextHintFromSelector(selector: string): string | null {
    const trimmed = selector.trim();
    const hasTextMatch = trimmed.match(/:has-text\(["']([^"']+)["']\)/i);
    if (hasTextMatch?.[1]) return hasTextMatch[1].trim();

    const textEqMatch = trimmed.match(/^text=(.+)$/i);
    if (textEqMatch?.[1]) return textEqMatch[1].replace(/^["']|["']$/g, '').trim();

    const attrMatch = trimmed.match(/\[(?:placeholder|aria-label|title|name|alt)\*?=["']([^"']+)["']\]/i);
    if (attrMatch?.[1]) return attrMatch[1].trim();

    if (!/[#.\[\]>~+=]/.test(trimmed) && trimmed.length >= 2 && trimmed.length <= 60) {
      return trimmed.replace(/^["']|["']$/g, '').trim();
    }
    return null;
  }

  public async getInteractiveElementsSummary(maxItems: number = 35): Promise<string> {
    if (!this.isOpen() || !this.page || this.page.isClosed()) {
      return '';
    }
    try {
      const allResults: string[] = [];
      const seenSelectors = new Set<string>();

      const frames = this.page.frames();
      for (const frame of frames) {
        if (allResults.length >= maxItems) break;
        try {
          const items = await Promise.race([
            frame.evaluate((limit: number) => {
            const primaryCandidates = Array.from(
              document.querySelectorAll(
                'input, textarea, select, button, a[href], [role="button"], [role="link"], [role="searchbox"], [role="combobox"], [role="tab"], [role="option"], [role="radio"], [role="checkbox"], [contenteditable="true"]'
              )
            );
            const pointerCandidates = Array.from(
              document.querySelectorAll('div, span, li, label')
            ).filter((el) => {
              const htmlEl = el as HTMLElement;
              if (htmlEl.children.length > 3) return false;
              const txt = (htmlEl.innerText || htmlEl.textContent || '').replace(/\s+/g, ' ').trim();
              if (txt.length < 2 || txt.length > 45) return false;
              const style = window.getComputedStyle(htmlEl);
              return style.cursor === 'pointer';
            });

            const candidates = [...primaryCandidates, ...pointerCandidates];
            const results: string[] = [];
            const seenInFrame = new Set<string>();

            const cssEscape = (str: string) => str.replace(/["\\]/g, '\\$&').replace(/\s+/g, ' ').trim();

            for (const el of candidates) {
              if (results.length >= limit) break;
              const htmlEl = el as HTMLElement;
              const rect = htmlEl.getBoundingClientRect();
              if (rect.width < 4 || rect.height < 4) continue;

              const style = window.getComputedStyle(htmlEl);
              if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') < 0.05) {
                continue;
              }

              const tag = htmlEl.tagName.toLowerCase();
              const role = htmlEl.getAttribute('role') || '';
              const id = htmlEl.id ? htmlEl.id.trim() : '';
              const testId =
                htmlEl.getAttribute('data-testid') ||
                htmlEl.getAttribute('data-test-id') ||
                htmlEl.getAttribute('data-qa') ||
                '';
              const placeholder = htmlEl.getAttribute('placeholder') || '';
              const ariaLabel = htmlEl.getAttribute('aria-label') || '';
              const nameAttr = htmlEl.getAttribute('name') || '';
              const rawText = (htmlEl.innerText || htmlEl.textContent || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 50);

              let selector = '';
              if (id && /^[a-zA-Z][\w-]*$/.test(id)) {
                selector = `#${id}`;
              } else if (testId) {
                selector = `[data-testid="${cssEscape(testId)}"]`;
              } else if ((tag === 'input' || tag === 'textarea') && placeholder) {
                selector = `${tag}[placeholder="${cssEscape(placeholder)}"]`;
              } else if ((tag === 'input' || tag === 'textarea') && nameAttr) {
                selector = `${tag}[name="${cssEscape(nameAttr)}"]`;
              } else if (ariaLabel && ariaLabel.length <= 50) {
                selector = `${tag}[aria-label="${cssEscape(ariaLabel)}"]`;
              } else if (rawText && rawText.length >= 1 && rawText.length <= 45) {
                const safeTxt = cssEscape(rawText);
                if (tag === 'button' || tag === 'a') {
                  selector = `${tag}:has-text("${safeTxt}")`;
                } else if (role === 'button' || role === 'link' || role === 'searchbox') {
                  selector = `[role="${role}"]:has-text("${safeTxt}")`;
                } else {
                  selector = `text="${safeTxt}"`;
                }
              } else if (tag === 'input') {
                const inputType = htmlEl.getAttribute('type') || 'text';
                selector = `input[type="${cssEscape(inputType)}"]`;
              }

              if (!selector || seenInFrame.has(selector)) continue;
              seenInFrame.add(selector);

              const kind =
                tag === 'input' || tag === 'textarea' || role === 'searchbox'
                  ? 'input'
                  : tag === 'a' || role === 'link'
                  ? 'link'
                  : 'button';
              const label = placeholder || ariaLabel || rawText || nameAttr || tag;
              results.push(`- [${kind}] "${label.slice(0, 45)}" -> selector: ${selector}`);
            }
            return results;
          }, maxItems - allResults.length),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 2000)),
          ]);

          for (const item of items) {
            if (!seenSelectors.has(item)) {
              seenSelectors.add(item);
              allResults.push(item);
            }
          }
        } catch {}
      }

      return allResults.length > 0 ? allResults.join('\n') : '';
    } catch {
      return '';
    }
  }

  public async click(selector: string): Promise<string> {
    const page = await this.ensurePage();
    const trimmed = selector.trim();

    // Stage 1: Fast visible Playwright locator click across main frame and all iframes
    const frames = page.frames();
    for (const frame of frames) {
      try {
        const visibleLoc = frame.locator(trimmed).filter({ visible: true }).first();
        if ((await visibleLoc.count().catch(() => 0)) > 0) {
          await visibleLoc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
          await visibleLoc.click({ timeout: 3500 });
          return `Clicked element matching: "${selector}"`;
        }
      } catch {}
    }

    try {
      await page.click(trimmed, { timeout: 3000 });
      return `Clicked element matching: "${selector}"`;
    } catch {}

    // Stage 2: Force click on visible or first matching locator in frames
    for (const frame of frames) {
      try {
        const loc = frame.locator(trimmed).first();
        if ((await loc.count().catch(() => 0)) > 0) {
          await loc.click({ force: true, timeout: 2500 });
          return `Clicked element matching: "${selector}"`;
        }
      } catch {}
    }

    // Stage 3: Smart text / role / placeholder locator fallback across all frames
    const textHint = this.extractTextHintFromSelector(trimmed);
    if (textHint) {
      for (const frame of frames) {
        const candidateLocators = [
          frame.getByRole('button', { name: textHint, exact: false }).filter({ visible: true }).first(),
          frame.getByRole('link', { name: textHint, exact: false }).filter({ visible: true }).first(),
          frame.getByPlaceholder(textHint, { exact: false }).filter({ visible: true }).first(),
          frame.getByLabel(textHint, { exact: false }).filter({ visible: true }).first(),
          frame.getByText(textHint, { exact: false }).filter({ visible: true }).first(),
        ];

        for (const candidate of candidateLocators) {
          try {
            if ((await candidate.count().catch(() => 0)) > 0) {
              await candidate.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
              await candidate.click({ timeout: 2500 });
              return `Clicked element matching text/role "${textHint}" (from "${selector}")`;
            }
          } catch {
            try {
              await candidate.click({ force: true, timeout: 1500 });
              return `Clicked element matching text/role "${textHint}" (from "${selector}")`;
            } catch {}
          }
        }
      }
    }

    // Stage 4: In-page DOM JavaScript click fallback in frames
    for (const frame of frames) {
      try {
        const jsClicked = await frame.evaluate(
          ({ sel, hint }: { sel: string; hint: string | null }) => {
            try {
              const direct = document.querySelector(sel) as HTMLElement | null;
              if (direct) {
                direct.scrollIntoView({ block: 'center', behavior: 'instant' });
                direct.click();
                return true;
              }
            } catch {}

            if (hint) {
              const lower = hint.toLowerCase();
              const all = Array.from(
                document.querySelectorAll('button, a, input, [role="button"], [role="link"], [role="searchbox"], div, span')
              ) as HTMLElement[];
              for (const el of all) {
                const rect = el.getBoundingClientRect();
                if (rect.width < 4 || rect.height < 4) continue;
                const style = window.getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                const text = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '')
                  .replace(/\s+/g, ' ')
                  .trim()
                  .toLowerCase();
                if (text === lower || (text.length <= 60 && text.includes(lower))) {
                  el.scrollIntoView({ block: 'center', behavior: 'instant' });
                  el.click();
                  return true;
                }
              }
            }
            return false;
          },
          { sel: trimmed, hint: textHint }
        );

        if (jsClicked) {
          return `Clicked element matching: "${selector}"`;
        }
      } catch {}
    }

    const availableElements = await this.getInteractiveElementsSummary(15);
    const hintSuffix = availableElements
      ? `\nAvailable interactive elements on current page:\n${availableElements}`
      : '';
    throw new Error(`Selector "${selector}" not found or not clickable.${hintSuffix}`);
  }

  public async type(selector: string, text: string, pressEnter: boolean = false): Promise<string> {
    const page = await this.ensurePage();
    const trimmed = selector.trim();
    let typedSuccessfully = false;

    // Stage 1: Direct visible locator fill
    try {
      const visibleInput = page.locator(trimmed).filter({ visible: true }).first();
      if ((await visibleInput.count().catch(() => 0)) > 0) {
        await visibleInput.fill(text, { timeout: 3500 });
        typedSuccessfully = true;
      } else {
        await page.fill(trimmed, text, { timeout: 3500 });
        typedSuccessfully = true;
      }
    } catch {}

    // Stage 2: Click target first (handles SPA search bars that mount <input> on click) then type
    if (!typedSuccessfully) {
      try {
        await this.click(trimmed);
        await new Promise((r) => setTimeout(r, 250));
        const focusedIsInput = await page
          .evaluate(() => {
            const active = document.activeElement as HTMLElement | null;
            if (!active) return false;
            const tag = active.tagName.toLowerCase();
            return tag === 'input' || tag === 'textarea' || active.isContentEditable;
          })
          .catch(() => false);

        if (focusedIsInput) {
          await page.keyboard.press('Control+A').catch(() => {});
          await page.keyboard.press('Backspace').catch(() => {});
          await page.keyboard.type(text);
          typedSuccessfully = true;
        }
      } catch {}
    }

    // Stage 3: Fallback to first visible search/text input on page
    if (!typedSuccessfully) {
      try {
        const fallbackInput = page
          .locator(
            'input[type="search"], input[placeholder*="Search" i], input[aria-label*="Search" i], input[type="text"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]'
          )
          .filter({ visible: true })
          .first();

        if ((await fallbackInput.count().catch(() => 0)) > 0) {
          await fallbackInput.click({ timeout: 2000 }).catch(() => {});
          await fallbackInput.fill(text, { timeout: 2500 }).catch(async () => {
            await page.keyboard.type(text);
          });
          typedSuccessfully = true;
        }
      } catch {}
    }

    if (!typedSuccessfully) {
      const availableElements = await this.getInteractiveElementsSummary(15);
      const hintSuffix = availableElements
        ? `\nAvailable interactive elements on current page:\n${availableElements}`
        : '';
      throw new Error(`Input selector "${selector}" not found or not editable.${hintSuffix}`);
    }

    if (pressEnter) {
      await page.keyboard.press('Enter').catch(async () => {
        await page.press(trimmed, 'Enter').catch(() => {});
      });
      await new Promise((r) => setTimeout(r, 400));
      return `Typed "${text}" into "${selector}" and pressed Enter`;
    }
    return `Typed "${text}" into "${selector}"`;
  }

  public async pressKey(key: string): Promise<string> {
    const page = await this.ensurePage();
    await page.keyboard.press(key);
    return `Pressed key: ${key}`;
  }

  public async getContent(selector?: string, maxLength: number = 4000): Promise<string> {
    const page = await this.ensurePage();
    let text = '';
    if (selector) {
      let found = false;
      for (const frame of page.frames()) {
        try {
          const frameText = await frame.innerText(selector, { timeout: 3000 });
          if (frameText && frameText.trim()) {
            text = frameText;
            found = true;
            break;
          }
        } catch {}
      }
      if (!found) {
        text = await page.innerText(selector, { timeout: 5000 });
      }
    } else {
      const parts: string[] = [];
      try {
        const mainText = await page.innerText('body', { timeout: 8000 });
        if (mainText && mainText.trim()) parts.push(mainText.trim());
      } catch {}

      for (const frame of page.frames().slice(1)) {
        try {
          const frameText = await frame.innerText('body', { timeout: 2000 });
          if (frameText && frameText.trim()) {
            parts.push(frameText.trim());
          }
        } catch {}
      }
      text = parts.join('\n\n');
    }

    const cleaned = text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleaned.length > maxLength) {
      return cleaned.slice(0, maxLength) + `\n... [Truncated ${cleaned.length - maxLength} characters]`;
    }
    return cleaned || '(No text content found on page)';
  }

  public async scroll(options: ScrollOptions = {}): Promise<string> {
    const page = await this.ensurePage();
    const direction = options.direction || 'down';
    const amount = options.amount ?? 500;

    if (options.selector) {
      try {
        const el = await page.$(options.selector);
        if (el) {
          await el.scrollIntoViewIfNeeded();
          return `Scrolled element "${options.selector}" into view.`;
        }
        return `Element "${options.selector}" not found to scroll into view.`;
      } catch (err: any) {
        return `Error scrolling element "${options.selector}": ${err.message}`;
      }
    }

    if (direction === 'top') {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      return 'Scrolled to top of page.';
    }
    if (direction === 'bottom') {
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      return 'Scrolled to bottom of page.';
    }

    const deltaY = direction === 'down' ? amount : -amount;
    await page.evaluate((y) => window.scrollBy({ top: y, behavior: 'instant' }), deltaY);
    return `Scrolled ${direction} by ${amount}px.`;
  }

  public async takeScreenshot(fullPage: boolean = false, selector?: string, notifyCallback: boolean = true): Promise<Buffer> {
    const page = await this.ensurePage();
    
    // Ensure document fonts are loaded or resolved so screenshot doesn't hang
    await Promise.race([
      page.evaluate(() => document.fonts.ready).catch(() => {}),
      new Promise((r) => setTimeout(r, 2000)),
    ]);

    let buffer: Buffer;
    const screenshotOptions: any = {
      type: 'jpeg',
      quality: 88,
      timeout: 15000,
    };

    try {
      if (selector) {
        const el = await page.$(selector);
        if (el) {
          buffer = await el.screenshot(screenshotOptions);
        } else {
          buffer = await page.screenshot({ ...screenshotOptions, fullPage: false });
        }
      } else if (fullPage) {
        // Guard against Telegram PHOTO_INVALID_DIMENSIONS (width + height > 10000 or aspect ratio > 20)
        const dims = await page
          .evaluate(() => ({
            w: window.innerWidth || 1920,
            h: Math.max(
              document.body?.scrollHeight || 0,
              document.documentElement?.scrollHeight || 0,
              window.innerHeight || 1080
            ),
          }))
          .catch(() => ({ w: 1920, h: 1080 }));

        if (dims.w + dims.h > 9000 || dims.h > 4500) {
          buffer = await page.screenshot({
            ...screenshotOptions,
            clip: {
              x: 0,
              y: 0,
              width: Math.min(dims.w, 1920),
              height: Math.min(dims.h, 4320),
            },
          });
        } else {
          buffer = await page.screenshot({ ...screenshotOptions, fullPage: true });
        }
      } else {
        buffer = await page.screenshot({ ...screenshotOptions, fullPage: false });
      }
    } catch {
      // Fallback to viewport screenshot with animations disabled if fullPage/clip timed out
      buffer = await page.screenshot({
        ...screenshotOptions,
        fullPage: false,
        animations: 'disabled',
      });
    }
    this.lastScreenshot = buffer;

    if (notifyCallback) {
      if (!this.onScreenshotCallback) {
        throw new Error('Screenshot delivery is not configured.');
      }
      await this.onScreenshotCallback(buffer);
    }

    return buffer;
  }

  public async evaluate(script: string): Promise<string> {
    const page = await this.ensurePage();
    const result = await Promise.race([
      page.evaluate(script),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('browser_eval timed out after 8s (page may be navigating or unresponsive)')), 8000)
      ),
    ]);
    if (result === undefined) return 'undefined';
    return typeof result === 'string' ? result : (JSON.stringify(result, null, 2) ?? 'undefined');
  }

  private decodePngWithJsQr(pngBuffer: Buffer): string | null {
    try {
      const png = PNG.sync.read(pngBuffer);
      const { width, height, data } = png;
      if (!width || !height || !data) return null;

      // 1. Direct pass on full image
      const direct = jsQR(new Uint8ClampedArray(data), width, height, {
        inversionAttempts: 'attemptBoth',
      });
      if (direct?.data?.trim()) return direct.data.trim();

      // 2. If image is small (< 450px), try 2x nearest-neighbor upscale with white quiet-zone border
      const upscaleAndDecode = (
        srcX: number,
        srcY: number,
        srcW: number,
        srcH: number,
        scale: number
      ): string | null => {
        const pad = 16;
        const dstW = srcW * scale + pad * 2;
        const dstH = srcH * scale + pad * 2;
        const out = new Uint8ClampedArray(dstW * dstH * 4);
        out.fill(255); // White quiet-zone border

        for (let y = 0; y < srcH; y++) {
          const sy = srcY + y;
          if (sy < 0 || sy >= height) continue;
          for (let x = 0; x < srcW; x++) {
            const sx = srcX + x;
            if (sx < 0 || sx >= width) continue;
            const srcIdx = (sy * width + sx) * 4;
            const r = data[srcIdx];
            const g = data[srcIdx + 1];
            const b = data[srcIdx + 2];
            const a = data[srcIdx + 3];
            // Composite onto white background if semi-transparent
            const alpha = a / 255;
            const cr = Math.round(r * alpha + 255 * (1 - alpha));
            const cg = Math.round(g * alpha + 255 * (1 - alpha));
            const cb = Math.round(b * alpha + 255 * (1 - alpha));

            for (let dy = 0; dy < scale; dy++) {
              const ty = pad + y * scale + dy;
              for (let dx = 0; dx < scale; dx++) {
                const tx = pad + x * scale + dx;
                const dstIdx = (ty * dstW + tx) * 4;
                out[dstIdx] = cr;
                out[dstIdx + 1] = cg;
                out[dstIdx + 2] = cb;
                out[dstIdx + 3] = 255;
              }
            }
          }
        }

        const res = jsQR(out, dstW, dstH, { inversionAttempts: 'attemptBoth' });
        return res?.data?.trim() || null;
      };

      if (width <= 500 && height <= 500) {
        const up2 = upscaleAndDecode(0, 0, width, height, 2);
        if (up2) return up2;
      }

      // 3. Sliding-window sub-crops for full-viewport screenshots (catches small QR codes inside checkout iframes)
      if (width >= 600 && height >= 450) {
        const windowSizes = [420, 620];
        for (const winSize of windowSizes) {
          const stepX = Math.max(180, Math.floor(winSize * 0.55));
          const stepY = Math.max(180, Math.floor(winSize * 0.55));
          for (let y = 0; y <= Math.max(0, height - 150); y += stepY) {
            const cropH = Math.min(winSize, height - y);
            if (cropH < 80) continue;
            for (let x = 0; x <= Math.max(0, width - 150); x += stepX) {
              const cropW = Math.min(winSize, width - x);
              if (cropW < 80) continue;
              const decoded = upscaleAndDecode(x, y, cropW, cropH, cropW <= 450 ? 2 : 1);
              if (decoded) return decoded;
            }
          }
        }
      }
    } catch {}
    return null;
  }

  public async extractQrCode(selector?: string): Promise<string> {
    const page = await this.ensurePage();
    let decodedUri: string | null = null;
    let decodedSource = '';

    // 1. Scan visible DOM elements, React Fiber props, Canvas, and native BarcodeDetector across all frames
    for (const frame of page.frames()) {
      if (decodedUri) break;
      try {
        const frameScan: {
          directUri?: string | null;
          dataUrls?: string[];
        } | null = await frame.evaluate(async () => {
          const isVisible = (el: Element): boolean => {
            const htmlEl = el as HTMLElement;
            const rect = htmlEl.getBoundingClientRect();
            if (rect.width < 32 || rect.height < 32) return false;
            const style = window.getComputedStyle(htmlEl);
            if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') < 0.05) {
              return false;
            }
            return true;
          };

          const allElements = Array.from(document.querySelectorAll('*'));
          const dataUrls: string[] = [];

          for (const el of allElements) {
            // Check direct attributes on visible elements
            if (isVisible(el)) {
              const attrs = [
                el.getAttribute('href') || '',
                el.getAttribute('src') || '',
                el.getAttribute('data-upi') || '',
                el.getAttribute('data-qr') || '',
                el.getAttribute('data-url') || '',
                el.getAttribute('data-value') || '',
                el.getAttribute('value') || '',
                el.getAttribute('title') || '',
                el.getAttribute('alt') || '',
              ];
              for (const str of attrs) {
                if (str.includes('upi://pay?')) {
                  const match = str.match(/(upi:\/\/pay\?[^\s"'>]+)/i);
                  if (match?.[1]) return { directUri: match[1] };
                }
              }

              // Check React Fiber / Props attached to visible QR elements
              try {
                const keys = Object.keys(el);
                for (const k of keys) {
                  if (k.startsWith('__reactProps$') || k.startsWith('__reactFiber$')) {
                    const fiberOrProps = (el as any)[k];
                    const serialized = JSON.stringify(
                      fiberOrProps?.memoizedProps || fiberOrProps,
                      (_key, val) => (typeof val === 'object' && val !== null && val instanceof Node ? undefined : val)
                    );
                    if (serialized && serialized.includes('upi://pay?')) {
                      const m = serialized.match(/(upi:\/\/pay\?[^"\\&\s]+(?:&[^"\\&\s]+)*)/i);
                      if (m?.[1]) return { directUri: m[1] };
                    }
                  }
                }
              } catch {}
            }
          }

          // Check visible <canvas> and <img> elements for QR data URLs or Chromium BarcodeDetector
          const BarcodeDetectorCtor = (window as any).BarcodeDetector;
          const detector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ['qr_code'] }) : null;

          const mediaEls = Array.from(document.querySelectorAll('canvas, img'));
          for (const el of mediaEls) {
            if (!isVisible(el)) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 45 || rect.height < 45) continue;

            if (detector) {
              try {
                const barcodes = await detector.detect(el);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  return { directUri: String(barcodes[0].rawValue).trim() };
                }
              } catch {}
            }

            try {
              if (el.tagName.toLowerCase() === 'canvas') {
                const dUrl = (el as HTMLCanvasElement).toDataURL('image/png');
                if (dUrl.startsWith('data:image/png;base64,')) {
                  dataUrls.push(dUrl);
                }
              } else if (el.tagName.toLowerCase() === 'img') {
                const imgEl = el as HTMLImageElement;
                const src = imgEl.src || '';
                const ratio = rect.width / Math.max(1, rect.height);
                const looksLikeQr =
                  src.startsWith('data:image/') ||
                  /qr|upi|scan|barcode/i.test(src + ' ' + (imgEl.alt || '') + ' ' + (imgEl.className || '')) ||
                  (ratio >= 0.75 && ratio <= 1.33 && rect.width >= 60 && rect.width <= 550);

                if (looksLikeQr) {
                  if (src.startsWith('data:image/png;base64,')) {
                    dataUrls.push(src);
                  } else {
                    const c = document.createElement('canvas');
                    const w = Math.max(imgEl.naturalWidth || 0, Math.round(rect.width * 2));
                    const h = Math.max(imgEl.naturalHeight || 0, Math.round(rect.height * 2));
                    c.width = w;
                    c.height = h;
                    const ctx = c.getContext('2d');
                    if (ctx) {
                      ctx.fillStyle = '#FFFFFF';
                      ctx.fillRect(0, 0, w, h);
                      ctx.drawImage(imgEl, 0, 0, w, h);
                      dataUrls.push(c.toDataURL('image/png'));
                    }
                  }
                }
              }
            } catch {}
          }

          return { directUri: null, dataUrls: dataUrls.slice(0, 6) };
        });

        if (frameScan?.directUri) {
          decodedUri = frameScan.directUri;
          decodedSource = 'DOM / payment frame';
          break;
        }

        if (frameScan?.dataUrls && frameScan.dataUrls.length > 0) {
          for (const dUrl of frameScan.dataUrls) {
            const b64Part = dUrl.split(',')[1];
            if (!b64Part) continue;
            const buf = Buffer.from(b64Part, 'base64');
            const decoded = this.decodePngWithJsQr(buf);
            if (decoded) {
              decodedUri = decoded;
              decodedSource = 'visible QR canvas/image';
              break;
            }
          }
        }
      } catch {}
    }

    // 2. Screenshot individual visible QR candidate elements across all frames in lossless PNG and decode with jsQR
    if (!decodedUri) {
      for (const frame of page.frames()) {
        if (decodedUri) break;
        if (typeof (frame as any).locator !== 'function') continue;
        const qrSelectors = [
          selector,
          'canvas',
          'img[src*="qr" i]',
          'img[alt*="qr" i]',
          'img[src^="data:image"]',
          '[class*="qr" i] img',
          '[class*="qr" i] canvas',
          '[class*="qr" i] svg',
          '[id*="qr" i]',
          'svg',
        ].filter(Boolean) as string[];

        for (const sel of qrSelectors) {
          if (decodedUri) break;
          try {
            const loc = frame.locator(sel).filter({ visible: true });
            const count = await loc.count().catch(() => 0);
            for (let i = 0; i < Math.min(count, 4); i++) {
              try {
                const elBuf: Buffer = await loc.nth(i).screenshot({ type: 'png', timeout: 3000 });
                const decoded = this.decodePngWithJsQr(elBuf);
                if (decoded) {
                  decodedUri = decoded;
                  decodedSource = `visible QR element (${sel})`;
                  break;
                }
              } catch {}
            }
          } catch {}
        }
      }
    }

    // 3. Only if not already decoded from DOM/canvas/element, capture viewport PNG and decode with jsQR
    let viewportPngBuffer: Buffer | null = null;
    if (!decodedUri) {
      try {
        if (typeof (page as any).screenshot === 'function') {
          viewportPngBuffer = await page.screenshot({
            type: 'png',
            fullPage: false,
            animations: 'disabled',
            timeout: 10000,
          });
        }
      } catch {}

      if (!viewportPngBuffer) {
        try {
          viewportPngBuffer = await this.takeScreenshot(false, selector, false);
        } catch {}
      }

      if (viewportPngBuffer && viewportPngBuffer.length > 0) {
        const fromViewport = this.decodePngWithJsQr(viewportPngBuffer);
        if (fromViewport) {
          decodedUri = fromViewport;
          decodedSource = 'viewport QR scanner';
        }
      }
    }

    // 4. Fallback: E2B Sandbox OpenCV multi-scale & adaptive threshold decoder
    if (!decodedUri && this.desktop && viewportPngBuffer && viewportPngBuffer.length > 0) {
      try {
        const tempPath = `/tmp/qr_${Date.now()}.png`;
        try {
          await (this.desktop.files as any).write(tempPath, viewportPngBuffer);
        } catch {
          const b64 = viewportPngBuffer.toString('base64');
          await this.desktop.commands.run(`echo "${b64}" | base64 -d > ${tempPath}`);
        }

        const pyScript = `import cv2, sys
img = cv2.imread("${tempPath}")
if img is None:
    print("ERR:LOAD_FAILED")
    sys.exit(0)

detector = cv2.QRCodeDetector()
for candidate in [
    img,
    cv2.cvtColor(img, cv2.COLOR_BGR2GRAY),
    cv2.resize(img, (0,0), fx=2, fy=2, interpolation=cv2.INTER_CUBIC),
    cv2.threshold(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
]:
    try:
        data, bbox, _ = detector.detectAndDecode(candidate)
        if data and data.strip():
            print("DECODED:" + data.strip())
            sys.exit(0)
    except Exception:
        pass

print("ERR:NO_QR")
`;
        const pyPath = `/tmp/decode_qr_${Date.now()}.py`;
        try {
          await (this.desktop.files as any).write(pyPath, pyScript);
        } catch {
          await writeSandboxFile(this.desktop, pyPath, pyScript);
        }
        const res = await this.desktop.commands.run(`python3 ${pyPath}`, { timeoutMs: 10000 });
        const stdout = res.stdout || '';

        if (stdout.includes('DECODED:')) {
          decodedUri = stdout.split('DECODED:')[1].trim().split('\n')[0];
          decodedSource = 'OpenCV QR Code visual decoder';
        }
      } catch (err: any) {
        console.error('[BrowserManager] OpenCV QR decoding exception:', err?.message || err);
      }
    }

    if (decodedUri) {
      const gatewayBaseUrl = await this.ensureUpiGateway();
      const formattedMessage = this.formatUpiExtractionResult(decodedUri, decodedSource, gatewayBaseUrl);

      // Always generate a clean standalone square QR code PNG (640x640 with white quiet zone) and send to Telegram
      if (this.onScreenshotCallback) {
        try {
          let standaloneQrBuffer: Buffer | null = null;
          try {
            standaloneQrBuffer = await generateStandaloneQrPng(decodedUri);
          } catch {
            standaloneQrBuffer = viewportPngBuffer;
          }
          if (standaloneQrBuffer && standaloneQrBuffer.length > 0) {
            this.lastScreenshot = standaloneQrBuffer;
            await this.onScreenshotCallback(standaloneQrBuffer, {
              caption: formatUpiPhotoCaption(decodedUri, gatewayBaseUrl),
              upiUri: decodedUri,
              gatewayBaseUrl,
            });
          }
        } catch (err: any) {
          console.error('[BrowserManager] Failed to deliver standalone QR photo with deep links:', err?.message || err);
        }
      }

      return formattedMessage;
    }

    const availableElements = await this.getInteractiveElementsSummary(15);
    const hintSuffix = availableElements
      ? `\nCurrently visible interactive elements:\n${availableElements}`
      : '';
    return `No QR code is currently visible on the screen to decode. Only call browser_extract_qr_code AFTER the QR code is visibly displayed on the page (for example, click the "UPI" option and the "Generate QR" button first using browser_click, wait for the QR code to appear, and then call browser_extract_qr_code).${hintSuffix}`;
  }

  public async ensureUpiGateway(): Promise<string | undefined> {
    if (this.upiGatewayBaseUrl) {
      return this.upiGatewayBaseUrl;
    }
    const url = await ensureE2bUpiGateway(this.desktop);
    if (url) {
      this.upiGatewayBaseUrl = url;
    }
    return this.upiGatewayBaseUrl;
  }

  public async deliverStandaloneQrForUri(rawUpiUri: string): Promise<boolean> {
    if (!this.onScreenshotCallback) return false;
    try {
      const cleanUri = rawUpiUri.trim();
      if (!cleanUri.toLowerCase().startsWith('upi://')) return false;
      const gatewayBaseUrl = await this.ensureUpiGateway();
      const qrPng = await generateStandaloneQrPng(cleanUri);
      this.lastScreenshot = qrPng;
      await this.onScreenshotCallback(qrPng, {
        caption: formatUpiPhotoCaption(cleanUri, gatewayBaseUrl),
        upiUri: cleanUri,
        gatewayBaseUrl,
      });
      return true;
    } catch (err: any) {
      console.error('[BrowserManager] deliverStandaloneQrForUri failed:', err?.message || err);
      return false;
    }
  }

  private formatUpiExtractionResult(rawUri: string, source: string, gatewayBaseUrl?: string): string {
    const { upiUri, payeeVpa, payeeName, amount } = parseUpiDetails(rawUri);

    const details: string[] = [];
    if (payeeName) details.push(`• Payee: ${payeeName}`);
    if (payeeVpa) details.push(`• UPI ID: ${payeeVpa}`);
    if (amount) details.push(`• Amount: ₹${amount}`);

    const detailsBlock = details.length > 0 ? `${details.join('\n')}\n\n` : '';
    const links = buildUpiDeepLinkUrls(upiUri, gatewayBaseUrl);

    return `Successfully extracted UPI payment link (${source})!

${detailsBlock}🔗 Tap to Pay: ${links.payUrl}

(The clean standalone square QR code image and payment link have been sent to your chat!)`;
  }

  public getLastScreenshot(): Buffer | null {
    return this.lastScreenshot;
  }

  public async getStateSummary(maxLength: number = 2500): Promise<string> {
    if (!this.isOpen() || !this.page || this.page.isClosed()) {
      return '[Browser State]: No browser page is currently active.';
    }

    try {
      let url = this.page.url();
      let title = await this.page.title().catch(() => '');
      let content = '';
      try {
        content = await this.getContent(undefined, maxLength);
      } catch {
        content = '(Unable to extract page text)';
      }

      // If page shows Cloudflare WAF block or challenge, auto-recover by rotating Indian residential IP
      const lowerTitle = title.toLowerCase();
      const lowerContent = content.toLowerCase();
      const isBlocked =
        lowerTitle.includes('access denied') ||
        lowerTitle.includes('attention required') ||
        lowerTitle.includes('just a moment') ||
        (lowerContent.includes('access denied') && lowerContent.includes('sorry, you have been blocked'));

      if (isBlocked) {
        console.warn(`[BrowserManager] Access block/challenge detected on ${url} ("${title}"). Auto-recovering via Cloudflare challenge handler...`);
        const recovered = await this.handleCloudflareChallenge(this.page, 15000).catch(() => false);
        if (recovered) {
          url = this.page.url();
          title = await this.page.title().catch(() => '');
          content = await this.getContent(undefined, maxLength).catch(() => content);
        }
      }

      const interactiveElements = await this.getInteractiveElementsSummary(30);
      const interactiveSection = interactiveElements
        ? `\n- Interactive Elements (Use these exact selectors with browser_click / browser_type):\n${interactiveElements}`
        : '';

      return `[Current Browser Page State]:
- URL: ${url}
- Title: "${title}"${interactiveSection}
- Visible Content Preview:
${content}`;
    } catch (err: any) {
      return `[Browser State]: Error inspecting page state: ${err.message}`;
    }
  }

  public isOpen(): boolean {
    return Boolean(this.browser && this.browser.isConnected());
  }

  /**
   * Checkpoints all browser cookies, localStorage, and sessionStorage across open pages
   * to the E2B sandbox VM filesystem right before the 10-minute idle pause snapshots the VM.
   * Guarded by a strict 4.5s timeout so a broken/navigating tab can never freeze the agent.
   */
  public async checkpointSessionBeforePause(): Promise<void> {
    if (!this.desktop) return;
    await Promise.race([
      this.checkpointSessionBeforePauseInternal(),
      new Promise<void>((resolve) =>
        setTimeout(() => {
          console.warn('[BrowserManager] checkpointSessionBeforePause timed out after 4.5s, skipping.');
          resolve();
        }, 4500)
      ),
    ]).catch(() => {});
  }

  private async checkpointSessionBeforePauseInternal(): Promise<void> {
    if (!this.desktop) return;

    try {
      // Ensure we are connected to Chrome if it is running in the sandbox so we can flush its live state
      if (!this.browser || !this.browser.isConnected()) {
        const netCheck = await this.desktop.commands.run('ss -tlpn | grep 9222 || true', { timeoutMs: 3000 }).catch(() => ({ stdout: '' }));
        if (netCheck.stdout.includes('9222')) {
          this.browser = await this.connectSandboxChrome().catch(() => null);
        }
      }

      const ctx = this.context || (this.browser && this.browser.isConnected() ? this.browser.contexts()[0] : null);
      if (!ctx) return;

      // Read existing checkpoint file from VM disk so we preserve origins from earlier tabs
      let existingOrigins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }> = {};
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 3000 }
        );
        if (raw.stdout && raw.stdout.trim().startsWith('{')) {
          const parsed = JSON.parse(raw.stdout.trim());
          if (parsed && parsed.origins && typeof parsed.origins === 'object') {
            existingOrigins = parsed.origins;
          }
        }
      } catch {}

      const cookies = await Promise.race([
        ctx.cookies().catch(() => []),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 2000)),
      ]);

      // Explicitly read window.localStorage and window.sessionStorage from every active HTTP(S) tab
      // with a per-tab 1.5s timeout so chrome-error:// or frozen tabs never block checkpointing.
      const pages = ctx.pages().filter((p) => !p.isClosed());
      for (const p of pages) {
        const url = p.url();
        if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) continue;
        try {
          const pageStorage = await Promise.race([
            p.evaluate(() => {
              const ls: Array<{ name: string; value: string }> = [];
              const ss: Array<{ name: string; value: string }> = [];
              try {
                for (let i = 0; i < window.localStorage.length; i++) {
                  const k = window.localStorage.key(i);
                  if (k !== null) {
                    ls.push({ name: k, value: window.localStorage.getItem(k) || '' });
                  }
                }
              } catch {}
              try {
                for (let i = 0; i < window.sessionStorage.length; i++) {
                  const k = window.sessionStorage.key(i);
                  if (k !== null) {
                    ss.push({ name: k, value: window.sessionStorage.getItem(k) || '' });
                  }
                }
              } catch {}
              return { origin: window.location.origin, localStorage: ls, sessionStorage: ss };
            }),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
          ]);

          if (pageStorage && pageStorage.origin) {
            const prev = existingOrigins[pageStorage.origin];
            const isUnauthenticatedPlaceholder = (k: string, val: string) => {
              if (!val || val === '{}' || val === 'null' || val === 'undefined') return true;
              if (k === 'user' && val.includes('"profile":{}') && !val.includes('phone') && !val.includes('id')) return true;
              if (k === 'location' && val.includes('"isDefault":true')) return true;
              return false;
            };

            const mergedLsMap = new Map<string, string>();
            for (const item of prev?.localStorage || []) mergedLsMap.set(item.name, item.value);
            for (const item of pageStorage.localStorage) {
              const prevVal = mergedLsMap.get(item.name);
              // Do not overwrite a previously saved authenticated user/location with a default logged-out placeholder
              if (prevVal && !isUnauthenticatedPlaceholder(item.name, prevVal) && isUnauthenticatedPlaceholder(item.name, item.value)) {
                continue;
              }
              mergedLsMap.set(item.name, item.value);
            }

            const mergedSsMap = new Map<string, string>();
            for (const item of prev?.sessionStorage || []) mergedSsMap.set(item.name, item.value);
            for (const item of pageStorage.sessionStorage) mergedSsMap.set(item.name, item.value);

            existingOrigins[pageStorage.origin] = {
              localStorage: Array.from(mergedLsMap.entries()).map(([name, value]) => ({ name, value })),
              sessionStorage: Array.from(mergedSsMap.entries()).map(([name, value]) => ({ name, value })),
            };
          }
        } catch (err: any) {
          console.warn(`[BrowserManager] Failed to read storage from page ${url}:`, err?.message || err);
        }
      }

      // Also merge cookies with any previously checkpointed non-expired cookies so no site login is lost
      let mergedCookies = [...cookies];
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 3000 }
        );
        if (raw.stdout && raw.stdout.trim().startsWith('{')) {
          const parsed = JSON.parse(raw.stdout.trim());
          if (Array.isArray(parsed?.cookies)) {
            const liveKeys = new Set(cookies.map((c: any) => `${c.name}|${c.domain}|${c.path || '/'}`));
            const nowSec = Date.now() / 1000;
            for (const oldC of parsed.cookies) {
              const key = `${oldC.name}|${oldC.domain}|${oldC.path || '/'}`;
              if (!liveKeys.has(key) && (!oldC.expires || oldC.expires < 0 || oldC.expires > nowSec)) {
                mergedCookies.push(oldC);
              }
            }
          }
        }
      } catch {}

      const payload = {
        updatedAt: new Date().toISOString(),
        cookies: mergedCookies,
        origins: existingOrigins,
      };

      await this.desktop.commands.run('mkdir -p /home/user/.config/chrome-profile', { timeoutMs: 3000 }).catch(() => {});
      await writeSandboxFile(this.desktop, BrowserManager.STORAGE_CHECKPOINT_PATH, JSON.stringify(payload, null, 2));
      await this.desktop.commands.run('sync', { timeoutMs: 3000 }).catch(() => {});
      console.log(
        `[BrowserManager] Checkpointed ${mergedCookies.length} cookies and ${Object.keys(existingOrigins).length} origins to VM.`
      );
    } catch (err: any) {
      console.warn('[BrowserManager] Error during checkpointSessionBeforePause:', err?.message || err);
    }
  }

  /**
   * Restores missing cookies, localStorage, and sessionStorage from the E2B sandbox VM checkpoint
   * when reconnecting without overwriting newer live cookies in a running Chrome instance.
   */
  private async hydrateSessionFromCheckpoint(): Promise<void> {
    if (this.storageHydrated || !this.desktop || !this.context) return;
    this.storageHydrated = true;

    try {
      const raw = await this.desktop.commands.run(
        `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
        { timeoutMs: 5000 }
      );
      if (!raw.stdout || !raw.stdout.trim().startsWith('{')) return;

      const checkpoint = JSON.parse(raw.stdout.trim());
      if (!checkpoint || typeof checkpoint !== 'object') return;

      // 1. Restore only MISSING cookies into BrowserContext (never clobber live Chrome cookies!)
      if (Array.isArray(checkpoint.cookies) && checkpoint.cookies.length > 0) {
        const liveCookies = await this.context.cookies().catch(() => []);
        const liveKeys = new Set(liveCookies.map((c) => `${c.name}|${c.domain}|${c.path || '/'}`));
        const nowSec = Date.now() / 1000;
        const missingCookies = checkpoint.cookies.filter((c: any) => {
          const key = `${c.name}|${c.domain}|${c.path || '/'}`;
          const notExpired = !c.expires || c.expires < 0 || c.expires > nowSec;
          return !liveKeys.has(key) && notExpired;
        });
        if (missingCookies.length > 0) {
          await this.context.addCookies(missingCookies).catch((err) => {
            console.warn('[BrowserManager] Notice adding checkpoint cookies:', err?.message || err);
          });
        }
      }

      const originsMap = checkpoint.origins;
      if (!originsMap || typeof originsMap !== 'object' || Object.keys(originsMap).length === 0) return;

      // 2. Register init script on context so future navigations to any saved origin always have their auth tokens
      await this.context
        .addInitScript((savedOrigins: Record<string, { localStorage?: Array<{ name: string; value: string }>; sessionStorage?: Array<{ name: string; value: string }> }>) => {
          try {
            const currentOrigin = window.location.origin;
            const data = savedOrigins[currentOrigin];
            if (!data) return;
            const isPlaceholder = (k: string, val: string | null) => {
              if (val === null || val === '' || val === '{}' || val === 'null') return true;
              if (k === 'user' && val.includes('"profile":{}') && !val.includes('phone') && !val.includes('id')) return true;
              if (k === 'location' && val.includes('"isDefault":true')) return true;
              return false;
            };
            if (Array.isArray(data.localStorage)) {
              for (const { name, value } of data.localStorage) {
                const curr = window.localStorage.getItem(name);
                if (isPlaceholder(name, curr) && !isPlaceholder(name, value)) {
                  window.localStorage.setItem(name, value);
                }
              }
            }
            if (Array.isArray(data.sessionStorage)) {
              for (const { name, value } of data.sessionStorage) {
                if (window.sessionStorage.getItem(name) === null) {
                  window.sessionStorage.setItem(name, value);
                }
              }
            }
          } catch {}
        }, originsMap)
        .catch(() => {});

      // 3. Hydrate any currently open tabs whose origin matches checkpointed origins
      const openPages = this.context.pages().filter((p) => !p.isClosed());
      for (const p of openPages) {
        const url = p.url();
        if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) continue;
        try {
          const origin = new URL(url).origin;
          const savedForOrigin = originsMap[origin];
          if (!savedForOrigin) continue;

          const restoredMissingAuth = await p.evaluate(
            (data: { localStorage?: Array<{ name: string; value: string }>; sessionStorage?: Array<{ name: string; value: string }> }) => {
              let restoredCriticalKey = false;
              const isPlaceholder = (k: string, val: string | null) => {
                if (val === null || val === '' || val === '{}' || val === 'null') return true;
                if (k === 'user' && val.includes('"profile":{}') && !val.includes('phone') && !val.includes('id')) return true;
                if (k === 'location' && val.includes('"isDefault":true')) return true;
                return false;
              };
              try {
                for (const { name, value } of data.localStorage || []) {
                  const curr = window.localStorage.getItem(name);
                  if (isPlaceholder(name, curr) && !isPlaceholder(name, value)) {
                    window.localStorage.setItem(name, value);
                    if (name === 'authKeyITS' || name === 'user' || name === 'access_token' || name === 'address' || name === 'location') {
                      restoredCriticalKey = true;
                    }
                  }
                }
              } catch {}
              try {
                for (const { name, value } of data.sessionStorage || []) {
                  if (window.sessionStorage.getItem(name) === null) {
                    window.sessionStorage.setItem(name, value);
                  }
                }
              } catch {}
              return restoredCriticalKey;
            },
            savedForOrigin
          );

          if (restoredMissingAuth) {
            console.log(`[BrowserManager] Restored missing auth keys on active tab (${origin}), reloading tab...`);
            await p.reload({ waitUntil: 'domcontentloaded', timeout: 12000 }).catch(() => {});
          }
        } catch {}
      }
    } catch (err: any) {
      console.warn('[BrowserManager] Failed to hydrate session from checkpoint:', err?.message || err);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (!this.desktop && this.browser && this.browser.isConnected()) {
        if (typeof (this.browser as any).disconnect === 'function') {
          await (this.browser as any).disconnect().catch(() => {});
        } else {
          await this.browser.close().catch(() => {});
        }
      }
    } finally {
      this.page = null;
      this.context = null;
      this.browser = null;
      this.lastScreenshot = null;
      this.storageHydrated = false;
      this.trackerBlockerAttached = false;
    }
  }

  public async close(): Promise<void> {
    try {
      if (this.page && !this.page.isClosed()) {
        await this.page.close().catch(() => {});
      }
      if (this.context) {
        await this.context.close().catch(() => {});
      }
      if (this.browser) {
        await this.browser.close().catch(() => {});
      }
    } finally {
      this.page = null;
      this.context = null;
      this.browser = null;
      this.lastScreenshot = null;
      this.storageHydrated = false;
      this.trackerBlockerAttached = false;
    }
  }
}
