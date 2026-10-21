import puppeteer, { type Browser as PptrBrowser, type Page as PptrPage, type Frame as PptrFrame } from 'puppeteer-core';
import { chromium } from 'playwright';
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

export interface BatchActionStep {
  action: 'navigate' | 'click' | 'type' | 'press' | 'scroll' | 'wait' | 'eval' | 'extract_qr';
  url?: string;
  selector?: string;
  text?: string;
  pressEnter?: boolean;
  key?: string;
  direction?: 'down' | 'up' | 'top' | 'bottom';
  amount?: number;
  ms?: number;
  waitForText?: string;
  script?: string;
  optional?: boolean;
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
  private browser: any = null;
  private context: any = null;
  private page: any = null;
  private desktop?: Sandbox;
  private headless: boolean;
  private proxyConfig: OxylabsConfig;
  private explicitProxyOption?: OxylabsConfig;
  private onScreenshotCallback?: (buffer: Buffer, meta?: ScreenshotMeta) => Promise<void> | void;
  private lastScreenshot: Buffer | null = null;
  private upiGatewayBaseUrl?: string;
  private storageHydrated = false;

  constructor(options: BrowserManagerOptions = {}) {
    this.desktop = options.desktop;
    this.headless = options.headless ?? (process.env.BROWSER_HEADLESS !== 'false');
    this.explicitProxyOption = options.proxy;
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
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }
    return this.proxyConfig;
  }

  /**
   * Hot-reloads proxy configuration from environment variables and updates the sandbox proxy bridge on port 8888
   * if credentials or session parameters changed.
   */
  public async refreshProxyBridgeIfNeeded(): Promise<void> {
    if (!this.desktop) return;
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }
    if (!this.proxyConfig.enabled) return;

    const expectedProxyUser = buildOxylabsUsername(this.proxyConfig);
    const check = await this.desktop.commands
      .run(
        `(ss -tlpn 2>/dev/null | grep -q ":8888 " && grep -q "DIRECT_FALLBACK_V7" /home/user/e2b_proxy_bridge.py 2>/dev/null && grep -q "EXPECTED_USER=${expectedProxyUser}" /home/user/e2b_proxy_bridge.py 2>/dev/null) && echo "PROXY_OK" || true`,
        { timeoutMs: 4000 }
      )
      .catch(() => ({ stdout: '' }));

    if (!check.stdout.includes('PROXY_OK')) {
      console.log(`[BrowserManager] Updating Oxylabs proxy bridge V7 on port 8888 (${expectedProxyUser})...`);
      const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
      await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
      await this.desktop.commands.run(
        'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
      );
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  private async connectSandboxChrome(): Promise<PptrBrowser> {
    if (!this.desktop) {
      throw new Error('No desktop sandbox provided to connectSandboxChrome');
    }

    const desktop = this.desktop;
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }

    const expectedProxyUser = buildOxylabsUsername(this.proxyConfig);
    const netCheck = await desktop.commands.run(
      `ss -tlpn || true; (grep -q "DIRECT_FALLBACK_V7" /home/user/e2b_proxy_bridge.py 2>/dev/null && grep -q "EXPECTED_USER=${expectedProxyUser}" /home/user/e2b_proxy_bridge.py 2>/dev/null) && echo "PROXY_V7_OK" || true`
    );
    const hasChrome = netCheck.stdout.includes('9222');
    const hasProxy = !this.proxyConfig.enabled || (netCheck.stdout.includes('8888') && netCheck.stdout.includes('PROXY_V7_OK'));
    const hasCdpBridge = netCheck.stdout.includes('9223');

    // 1. Setup Oxylabs authenticated proxy bridge if enabled and not up-to-date
    if (this.proxyConfig.enabled && !hasProxy) {
      console.log(
        `[BrowserManager] Launching Oxylabs Residential Proxy bridge V7 on port 8888 (${this.proxyConfig.host}, user: ${expectedProxyUser})...`
      );
      const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
      await writeSandboxFile(desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
      await desktop.commands.run(
        'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
      );
      for (let i = 0; i < 15; i++) {
        const pCheck = await desktop.commands.run('ss -tlpn | grep 8888 || true');
        if (pCheck.stdout.includes('8888')) break;
        await new Promise((r) => setTimeout(r, 250));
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
  --disable-features=TrackingProtection3pcd,BlockThirdPartyCookies,SameSiteByDefaultCookies,CookiesWithoutSameSiteMustBeSecure \\
  --disable-site-isolation-trials \\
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
        await new Promise((r) => setTimeout(r, 400));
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
    s.listen(32)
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
        await new Promise((r) => setTimeout(r, 400));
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
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    if (!versionData || !versionData.webSocketDebuggerUrl) {
      throw new Error(`Failed to retrieve WebSocket debugger URL from sandbox host: ${host}`);
    }

    const wsDebuggerUrl = versionData.webSocketDebuggerUrl
      .replace('127.0.0.1:9222', host)
      .replace('ws://', 'wss://');

    console.log('[BrowserManager] Connecting via Puppeteer-core Direct CDP...');
    return await puppeteer.connect({
      browserWSEndpoint: wsDebuggerUrl,
      defaultViewport: { width: 1920, height: 1080 },
    });
  }

  private async injectStealthScripts(page: any): Promise<void> {
    const stealthFn = () => {
      if ('webdriver' in navigator) {
        try {
          const proto = Object.getPrototypeOf(navigator);
          if (proto && 'webdriver' in proto) {
            Object.defineProperty(proto, 'webdriver', { get: () => undefined });
          }
        } catch {}
      }
      try {
        Object.defineProperty(navigator, 'languages', {
          get: () => ['en-IN', 'en-GB', 'en-US', 'en'],
        });
      } catch {}
    };

    try {
      if (typeof page.evaluateOnNewDocument === 'function') {
        await page.evaluateOnNewDocument(stealthFn);
      } else if (typeof page.addInitScript === 'function') {
        await page.addInitScript(stealthFn);
      }
    } catch {}
  }

  public async handleCloudflareChallenge(page: any, maxWaitMs = 12000): Promise<boolean> {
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

    if ((await isWafIpBlocked()) && this.desktop && this.proxyConfig.enabled) {
      console.log('[BrowserManager] WAF IP block ("access denied") detected. Rotating residential proxy IP...');
      for (let attempt = 1; attempt <= 3; attempt++) {
        rotateOxylabsSession(this.proxyConfig);
        const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
        await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
        await this.desktop.commands.run(
          'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
        );
        await new Promise((r) => setTimeout(r, 800));
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 12000 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 600));
        if (!(await isWafIpBlocked())) {
          console.log(`[BrowserManager] WAF IP block resolved on attempt ${attempt}!`);
          break;
        }
      }
      if (!(await isChallengeActive())) {
        return true;
      }
    }

    console.log('[BrowserManager] Cloudflare challenge detected. Resolving...');
    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitMs) {
      await new Promise((r) => setTimeout(r, 1200));
      if (!(await isChallengeActive())) {
        return true;
      }
      try {
        const frames = page.frames();
        const cfFrame = frames.find(
          (f: any) => f.url().includes('cloudflare.com') || f.url().includes('turnstile')
        );
        if (cfFrame) {
          const box = await cfFrame.evaluate(() => {
            const el = document.querySelector('input[type="checkbox"], .ctp-checkbox-label, #cf-stage label, span.mark');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
          }).catch(() => null);
          if (box && page.mouse) {
            await page.mouse.click(box.x, box.y).catch(() => {});
          }
        }
      } catch {}
    }

    return !(await isChallengeActive());
  }

  public async ensurePage(): Promise<any> {
    if (this.desktop) {
      await this.refreshProxyBridgeIfNeeded().catch(() => {});
    }

    if (this.page && !this.page.isClosed()) {
      return this.page;
    }

    if (!this.isOpen()) {
      if (this.desktop) {
        this.browser = await this.connectSandboxChrome();
      } else {
        // Local mode (used by unit tests)
        const launchOptions: any = {
          headless: this.headless,
          args: [
            '--no-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-blink-features=AutomationControlled',
            '--disable-quic',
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

    let existingPages: any[] = [];
    if (typeof this.browser.pages === 'function') {
      existingPages = (await this.browser.pages()).filter((p: any) => !p.isClosed());
    } else if (typeof this.browser.contexts === 'function') {
      const contexts = this.browser.contexts();
      this.context = contexts.length > 0 ? contexts[0] : await this.browser.newContext({ viewport: { width: 1920, height: 1080 } });
      existingPages = this.context.pages().filter((p: any) => !p.isClosed());
    }

    const nonBlankPages = existingPages.filter((p: any) => {
      const u = p.url();
      return Boolean(u && u !== 'about:blank' && !u.startsWith('chrome://') && !u.startsWith('devtools://'));
    });

    if (nonBlankPages.length > 0) {
      const blinkitTab = nonBlankPages.find((p: any) => p.url().includes('blinkit.com'));
      this.page = blinkitTab || nonBlankPages[nonBlankPages.length - 1];
    } else if (existingPages.length > 0) {
      this.page = existingPages[existingPages.length - 1];
    } else if (typeof this.browser.newPage === 'function') {
      this.page = await this.browser.newPage();
    } else if (this.context) {
      this.page = await this.context.newPage();
    }

    await this.hydrateSessionFromCheckpoint();
    if (typeof this.page.setViewport === 'function') {
      await this.page.setViewport({ width: 1920, height: 1080 }).catch(() => {});
    } else if (typeof this.page.setViewportSize === 'function') {
      await this.page.setViewportSize({ width: 1920, height: 1080 }).catch(() => {});
    }
    await this.injectStealthScripts(this.page);
    return this.page;
  }

  private getActiveFrames(page: any): any[] {
    if (!page || typeof page.frames !== 'function') return [];
    const frames: any[] = page.frames();
    if (frames.length <= 1) return frames;
    const main = frames[0];
    const others = frames.slice(1).filter((f: any) => {
      try {
        const u = f.url() || '';
        // Skip empty tracking/facebook pixel about:blank frames and crashed chrome-error:// frames
        if (!u || u === 'about:blank' || u === ':' || u.startsWith('chrome-error://')) return false;
        return true;
      } catch {
        return false;
      }
    });
    return [main, ...others];
  }

  /**
   * Inspects whether the current page has an embedded payment gateway iframe (such as Blinkit's zpaykit/init
   * inside iframe[name="payment_widget"]) that failed to load (chrome-error://chromewebdata/ or empty DOM).
   * If broken, automatically recovers by reloading /checkout and, if needed, re-opening the Cart drawer
   * and clicking "Proceed to Pay" so a fresh signed POST request initializes the payment gateway.
   */
  public async recoverBrokenCheckoutIframe(page: any): Promise<boolean> {
    if (!page || page.isClosed()) return false;
    try {
      const currentUrl = page.url() || '';
      if (!currentUrl.includes('/checkout')) return false;

      const checkPaymentFrameHealth = async (): Promise<'healthy' | 'broken' | 'no_widget'> => {
        const urlNow = page.url() || '';
        const hasWidgetIframe = await page
          .evaluate(() => {
            return Boolean(
              document.querySelector('iframe[name="payment_widget"], iframe[src*="zpaykit"], iframe[id*="payment"]')
            );
          })
          .catch(() => false);

        if (!hasWidgetIframe) {
          return urlNow.includes('blinkit.com/checkout') ? 'broken' : 'no_widget';
        }

        const allFrames: any[] = typeof page.frames === 'function' ? page.frames() : [];
        for (const f of allFrames.slice(1)) {
          try {
            const fUrl = f.url() || '';
            const fName = typeof f.name === 'function' ? f.name() || '' : '';
            if (fUrl.startsWith('chrome-error://')) {
              return 'broken';
            }
            if (
              fName === 'payment_widget' ||
              fUrl.includes('zpaykit') ||
              fUrl.includes('zomato.com') ||
              fUrl.includes('razorpay') ||
              fUrl.includes('juspay')
            ) {
              const frameContent = await Promise.race([
                f.evaluate(() => {
                  const bodyText = (document.body?.innerText || '').trim();
                  const hasCanvasOrQr = Boolean(document.querySelector('canvas, img[src*="qr"], [data-upi]'));
                  return { len: bodyText.length, text: bodyText.slice(0, 300).toLowerCase(), hasCanvasOrQr };
                }),
                new Promise<{ len: number; text: string; hasCanvasOrQr: boolean }>((r) =>
                  setTimeout(() => r({ len: 0, text: '', hasCanvasOrQr: false }), 1500)
                ),
              ]);
              if (
                frameContent.text.includes('site can’t be reached') ||
                frameContent.text.includes('err_tunnel') ||
                frameContent.text.includes('err_connection') ||
                frameContent.text.includes('502 bad gateway')
              ) {
                return 'broken';
              }
              if (frameContent.len > 15 || frameContent.hasCanvasOrQr) {
                return 'healthy';
              }
            }
          } catch {}
        }

        return 'broken';
      };

      let status = await checkPaymentFrameHealth();
      if (status !== 'broken') return false;

      // Wait briefly in case the iframe POST is still in-flight
      await new Promise((r) => setTimeout(r, 1500));
      status = await checkPaymentFrameHealth();
      if (status !== 'broken') return false;

      console.log('[BrowserManager] Detected broken/unloaded payment_widget (zpaykit) iframe on /checkout. Auto-recovering...');
      await this.refreshProxyBridgeIfNeeded().catch(() => {});

      // Step 1: If there is an existing form targeting payment_widget in DOM, re-submit it directly
      const hasFormInDom = await page
        .evaluate(() => {
          const form = document.querySelector('form[target="payment_widget"], form[action*="zpaykit"]') as HTMLFormElement | null;
          if (form) {
            try {
              form.submit();
              return true;
            } catch {}
          }
          return false;
        })
        .catch(() => false);

      if (hasFormInDom) {
        for (let i = 0; i < 6; i++) {
          await new Promise((r) => setTimeout(r, 600));
          if ((await checkPaymentFrameHealth()) === 'healthy') {
            console.log('[BrowserManager] Payment gateway iframe (zpaykit) recovered after form re-submit!');
            return true;
          }
        }
      }

      // Step 2: Re-open Cart drawer on blinkit.com and click "Proceed to Pay" to initialize a fresh checkout session
      console.log('[BrowserManager] Re-submitting "Proceed to Pay" from Cart drawer to re-initialize zpaykit...');
      await page.goto('https://blinkit.com/', { waitUntil: 'domcontentloaded', timeout: 12000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 1400));

      // Click Cart button once to open slide-over Cart drawer
      await page
        .evaluate(() => {
          const cartBtn = document.querySelector(
            'div[class*="CartButton__Button"], div[class*="CartButton__Container"], [data-testid*="cart"]'
          ) as HTMLElement | null;
          if (cartBtn) {
            cartBtn.click();
            return;
          }
          const candidates = Array.from(document.querySelectorAll('div, button, a')) as HTMLElement[];
          const match = candidates.find((el) => {
            if (el.children.length > 4) return false;
            const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
            return /^\d+\s+items?\b/i.test(t) || /^my cart$/i.test(t);
          });
          if (match) match.click();
        })
        .catch(() => {});

      // Poll up to 4 seconds for "Proceed to Pay" inside the Cart drawer and click it once
      for (let waitStep = 0; waitStep < 8; waitStep++) {
        await new Promise((r) => setTimeout(r, 500));
        const clickedProceed = await page
          .evaluate(() => {
            const candidates = Array.from(document.querySelectorAll('div, button, a, span')) as HTMLElement[];
            const proceedBtn = candidates
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width < 30 || r.height < 15) return false;
                const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
                return /^proceed to pay$/i.test(t) || (/proceed to pay/i.test(t) && t.length < 45);
              })
              .sort((a, b) => a.children.length - b.children.length)[0];
            if (proceedBtn) {
              proceedBtn.click();
              return true;
            }
            return false;
          })
          .catch(() => false);
        if (clickedProceed) break;
      }

      // If an address selection modal popped up in the drawer, select the first saved address and click Proceed to Pay again
      await new Promise((r) => setTimeout(r, 1000));
      if (!(page.url() || '').includes('/checkout')) {
        await page
          .evaluate(() => {
            const allDivs = Array.from(document.querySelectorAll('div, button, span')) as HTMLElement[];
            const addrCard = allDivs.find((el) => {
              const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
              return /^(home|work|other)\b/i.test(t) && t.length > 15 && t.length < 200 && el.children.length <= 6;
            });
            if (addrCard) addrCard.click();
          })
          .catch(() => {});
        await new Promise((r) => setTimeout(r, 900));
        await page
          .evaluate(() => {
            const candidates = Array.from(document.querySelectorAll('div, button, a, span')) as HTMLElement[];
            const proceedBtn = candidates
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width < 30 || r.height < 15) return false;
                const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
                return /proceed to pay/i.test(t) && t.length < 45;
              })
              .sort((a, b) => a.children.length - b.children.length)[0];
            if (proceedBtn) proceedBtn.click();
          })
          .catch(() => {});
      }

      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 650));
        const s = await checkPaymentFrameHealth();
        if (s === 'healthy') {
          console.log('[BrowserManager] Payment gateway iframe (zpaykit) recovered after Proceed to Pay re-submission!');
          return true;
        }
      }

      return false;
    } catch (err: any) {
      console.warn('[BrowserManager] Error in recoverBrokenCheckoutIframe:', err?.message || err);
      return false;
    }
  }

  public async navigate(url: string): Promise<string> {
    let page = await this.ensurePage();
    let targetUrl = url.trim();
    if (!/^(https?|file):\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    try {
      await page.goto(targetUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 12000,
      });
      await new Promise((r) => setTimeout(r, 450));
    } catch (e: any) {
      const errMsg = String(e?.message || e || '');
      if (errMsg.includes('Timeout') || errMsg.includes(' Navigation timeout')) {
        console.warn(`[BrowserManager] page.goto timed out on ${targetUrl}, proceeding with loaded DOM state.`);
      } else if (
        errMsg.includes('Target closed') ||
        errMsg.includes('Session closed') ||
        errMsg.includes('has been closed') ||
        errMsg.includes(' detached')
      ) {
        this.page = null;
        this.context = null;
        this.browser = null;
        page = await this.ensurePage();
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 12000 });
      } else if (
        errMsg.includes('ERR_TUNNEL_CONNECTION_FAILED') ||
        errMsg.includes('ERR_PROXY_') ||
        errMsg.includes('ERR_SOCKS_') ||
        errMsg.includes('ERR_CONNECTION_CLOSED') ||
        errMsg.includes('ERR_CONNECTION_RESET')
      ) {
        console.warn(`[BrowserManager] Proxy/tunnel error on ${targetUrl} (${errMsg}). Refreshing proxy session...`);
        rotateOxylabsSession(this.proxyConfig);
        if (this.desktop) {
          const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
          await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
          await this.desktop.commands.run(
            'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
          );
          await new Promise((r) => setTimeout(r, 600));
          try {
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 12000 });
          } catch (retryErr: any) {
            const proxyLog = await this.desktop.commands.run('cat /home/user/proxy.log 2>/dev/null || true');
            if (proxyLog.stdout.includes('traffic limit reached') || proxyLog.stdout.includes('407 Proxy Authentication')) {
              throw new Error(
                'Oxylabs Proxy Error: Residential bandwidth limit reached or credentials rejected (407). Please update PROXY_USERNAME/PROXY_PASSWORD in .env.'
              );
            }
            throw retryErr;
          }
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }

    await this.handleCloudflareChallenge(page);
    if ((page.url() || '').includes('/checkout')) {
      await this.recoverBrokenCheckoutIframe(page).catch(() => {});
    }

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

      const frames = this.getActiveFrames(this.page);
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
                if (rect.width < 6 || rect.height < 6) continue;
                if (rect.bottom < 0 || rect.top > (window.innerHeight || 1080) + 400) continue;

                const style = window.getComputedStyle(htmlEl);
                if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') < 0.05) {
                  continue;
                }

                const tag = htmlEl.tagName.toLowerCase();
                const id = htmlEl.id ? cssEscape(htmlEl.id) : '';
                const name = htmlEl.getAttribute('name') ? cssEscape(htmlEl.getAttribute('name')!) : '';
                const placeholder = htmlEl.getAttribute('placeholder') ? cssEscape(htmlEl.getAttribute('placeholder')!) : '';
                const ariaLabel = htmlEl.getAttribute('aria-label') ? cssEscape(htmlEl.getAttribute('aria-label')!) : '';
                const role = htmlEl.getAttribute('role') || '';
                const typeAttr = htmlEl.getAttribute('type') || '';
                const testId = htmlEl.getAttribute('data-testid') || htmlEl.getAttribute('data-test-id') || '';
                const rawText = (htmlEl.innerText || htmlEl.textContent || '').replace(/\s+/g, ' ').trim();
                const shortText = rawText.length > 42 ? rawText.slice(0, 42) + '...' : rawText;

                let selector = '';
                if (id && !/^\d/.test(id) && !id.includes(' ') && !id.includes(':')) {
                  selector = `#${id}`;
                } else if (testId) {
                  selector = `[data-testid="${cssEscape(testId)}"]`;
                } else if (placeholder) {
                  selector = `${tag}[placeholder="${placeholder}"]`;
                } else if (name && (tag === 'input' || tag === 'textarea' || tag === 'select')) {
                  selector = `${tag}[name="${name}"]`;
                } else if (ariaLabel && ariaLabel.length <= 45) {
                  selector = `${tag}[aria-label="${ariaLabel}"]`;
                } else if (rawText && rawText.length >= 2 && rawText.length <= 45) {
                  const cleanQuoteText = cssEscape(rawText.slice(0, 40));
                  if (tag === 'button' || tag === 'a' || role === 'button') {
                    selector = `${tag}:has-text("${cleanQuoteText}")`;
                  } else {
                    selector = `text="${cleanQuoteText}"`;
                  }
                } else if (typeAttr && tag === 'input') {
                  selector = `input[type="${cssEscape(typeAttr)}"]`;
                } else {
                  continue;
                }

                if (seenInFrame.has(selector)) continue;
                seenInFrame.add(selector);

                const descParts: string[] = [`<${tag}>`];
                if (shortText) descParts.push(`"${shortText}"`);
                else if (placeholder) descParts.push(`placeholder="${placeholder}"`);
                else if (ariaLabel) descParts.push(`aria-label="${ariaLabel}"`);

                results.push(`  • ${selector}  — ${descParts.join(' ')}`);
              }
              return results;
            }, maxItems - allResults.length),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 1200)),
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

  /**
   * High-speed zero-wait click using direct DOM resolution + CDP mouse dispatch across all active frames.
   * Completes in ~50-150ms instead of Playwright's multi-second locator auto-waits.
   */
  public async click(selector: string): Promise<string> {
    const page = await this.ensurePage();
    const trimmed = selector.trim();
    const textHint = this.extractTextHintFromSelector(trimmed);

    const frames = this.getActiveFrames(page);
    for (let fIdx = 0; fIdx < frames.length; fIdx++) {
      const frame = frames[fIdx];
      try {
        const clickResult = await Promise.race([
          frame.evaluate(
            ({ sel, hint }: { sel: string; hint: string | null }) => {
              const isVisible = (el: Element): boolean => {
                const htmlEl = el as HTMLElement;
                const r = htmlEl.getBoundingClientRect();
                if (r.width < 2 || r.height < 2) return false;
                const style = window.getComputedStyle(htmlEl);
                return style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity || '1') > 0.02;
              };

              const triggerDomClick = (el: HTMLElement) => {
                el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2;
                const cy = r.top + r.height / 2;
                el.click();
                return {
                  found: true,
                  x: cx,
                  y: cy,
                  tag: el.tagName.toLowerCase(),
                  text: (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50),
                };
              };

              // 1. Parse Playwright-style :has-text() or text= selectors natively
              const hasTextMatch = sel.match(/^([a-zA-Z0-9_-]+)?\s*:has-text\(["']([^"']+)["']\)$/i);
              if (hasTextMatch) {
                const tagFilter = (hasTextMatch[1] || '*').toLowerCase();
                const needle = hasTextMatch[2].toLowerCase().trim();
                const els = Array.from(document.querySelectorAll(tagFilter)).filter(isVisible) as HTMLElement[];
                // Prefer exact match first, then tightest inner element containing needle
                const exact = els.find((e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() === needle);
                if (exact) return triggerDomClick(exact);
                const partial = els
                  .filter((e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(needle))
                  .sort((a, b) => (a.innerText?.length || 999) - (b.innerText?.length || 999));
                if (partial.length > 0) return triggerDomClick(partial[0]);
              }

              // 2. Standard CSS selector
              if (!sel.startsWith('text=') && !sel.includes(':has-text(') && !sel.startsWith('//')) {
                try {
                  const matches = Array.from(document.querySelectorAll(sel)) as HTMLElement[];
                  const vis = matches.find(isVisible) || matches[0];
                  if (vis) return triggerDomClick(vis);
                } catch {}
              }

              // 3. XPath selector
              if (sel.startsWith('//') || sel.startsWith('(//')) {
                try {
                  const xr = document.evaluate(sel, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
                  if (xr.singleNodeValue && xr.singleNodeValue instanceof HTMLElement) {
                    return triggerDomClick(xr.singleNodeValue);
                  }
                } catch {}
              }

              // 4. Smart text / placeholder / aria-label fallback
              if (hint) {
                const lower = hint.toLowerCase();
                const all = Array.from(
                  document.querySelectorAll(
                    'button, a, input, [role="button"], [role="link"], [role="radio"], [role="tab"], [role="option"], label, li, div, span'
                  )
                ).filter(isVisible) as HTMLElement[];

                // Pass A: Exact text / aria-label / placeholder match
                for (const el of all) {
                  const txt = (
                    el.innerText ||
                    el.getAttribute('aria-label') ||
                    el.getAttribute('placeholder') ||
                    el.getAttribute('title') ||
                    (el as HTMLInputElement).value ||
                    ''
                  )
                    .replace(/\s+/g, ' ')
                    .trim()
                    .toLowerCase();
                  if (txt === lower) {
                    return triggerDomClick(el);
                  }
                }

                // Pass B: Substring match on compact interactive elements
                const substringCandidates = all
                  .filter((el) => {
                    const txt = (
                      el.innerText ||
                      el.getAttribute('aria-label') ||
                      el.getAttribute('placeholder') ||
                      ''
                    )
                      .replace(/\s+/g, ' ')
                      .trim()
                      .toLowerCase();
                    return txt.length > 0 && txt.length <= 75 && txt.includes(lower);
                  })
                  .sort((a, b) => (a.innerText?.length || 999) - (b.innerText?.length || 999));

                if (substringCandidates.length > 0) {
                  return triggerDomClick(substringCandidates[0]);
                }
              }

              return { found: false };
            },
            { sel: trimmed, hint: textHint }
          ),
          new Promise<{ found: boolean }>((r) => setTimeout(() => r({ found: false }), 1800)),
        ]);

        if (clickResult && clickResult.found) {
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

  /**
   * High-speed text entry using direct React-compatible value setter + keyboard dispatch.
   */
  public async type(selector: string, text: string, pressEnter: boolean = false): Promise<string> {
    const page = await this.ensurePage();
    const trimmed = selector.trim();
    const textHint = this.extractTextHintFromSelector(trimmed);

    let typedSuccessfully = false;
    const frames = this.getActiveFrames(page);

    for (const frame of frames) {
      if (typedSuccessfully) break;
      try {
        const res = await Promise.race([
          frame.evaluate(
            ({ sel, hint, val }: { sel: string; hint: string | null; val: string }) => {
              const isVisible = (el: Element): boolean => {
                const htmlEl = el as HTMLElement;
                const r = htmlEl.getBoundingClientRect();
                if (r.width < 2 || r.height < 2) return false;
                const style = window.getComputedStyle(htmlEl);
                return style.display !== 'none' && style.visibility !== 'hidden';
              };

              const setReactValue = (el: HTMLElement, value: string) => {
                el.scrollIntoView({ block: 'center', behavior: 'instant' });
                el.focus();
                el.click();
                const tag = el.tagName.toLowerCase();
                if (tag === 'input' || tag === 'textarea') {
                  const proto = tag === 'textarea' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
                  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                  if (nativeSetter) {
                    nativeSetter.call(el, value);
                  } else {
                    (el as HTMLInputElement).value = value;
                  }
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  return true;
                } else if (el.isContentEditable) {
                  el.innerText = value;
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  return true;
                }
                return false;
              };

              // 1. Direct CSS selector
              if (!sel.startsWith('text=') && !sel.includes(':has-text(')) {
                try {
                  const matches = Array.from(document.querySelectorAll(sel)).filter(isVisible) as HTMLElement[];
                  for (const m of matches) {
                    if (setReactValue(m, val)) return true;
                    const childInput = m.querySelector('input, textarea, [contenteditable="true"]') as HTMLElement | null;
                    if (childInput && setReactValue(childInput, val)) return true;
                  }
                } catch {}
              }

              // 2. Hint match on placeholder, aria-label, name
              if (hint) {
                const lower = hint.toLowerCase();
                const inputs = Array.from(
                  document.querySelectorAll('input, textarea, [contenteditable="true"]')
                ).filter(isVisible) as HTMLElement[];
                for (const inp of inputs) {
                  const attrs = [
                    inp.getAttribute('placeholder') || '',
                    inp.getAttribute('aria-label') || '',
                    inp.getAttribute('name') || '',
                    inp.id || '',
                  ]
                    .join(' ')
                    .toLowerCase();
                  if (attrs.includes(lower)) {
                    if (setReactValue(inp, val)) return true;
                  }
                }
              }

              return false;
            },
            { sel: trimmed, hint: textHint, val: text }
          ),
          new Promise<boolean>((r) => setTimeout(() => r(false), 1800)),
        ]);

        if (res) {
          typedSuccessfully = true;
        }
      } catch {}
    }

    // Stage 2: Click element first (mounts dynamic search input on SPAs like Blinkit) then fill active/first visible input
    if (!typedSuccessfully) {
      try {
        await this.click(trimmed).catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        typedSuccessfully = await page
          .evaluate((val: string) => {
            const setInput = (el: HTMLElement) => {
              el.focus();
              const tag = el.tagName.toLowerCase();
              if (tag === 'input' || tag === 'textarea') {
                const proto = tag === 'textarea' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
                const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                if (nativeSetter) nativeSetter.call(el, val);
                else (el as HTMLInputElement).value = val;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
              }
              return false;
            };
            const active = document.activeElement as HTMLElement | null;
            if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
              return setInput(active);
            }
            const firstVis = Array.from(
              document.querySelectorAll(
                'input[type="search"], input[placeholder*="Search" i], input[type="text"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea'
              )
            ).find((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 10 && r.height > 10;
            }) as HTMLElement | undefined;
            if (firstVis) return setInput(firstVis);
            return false;
          }, text)
          .catch(() => false);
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
      try {
        await page.keyboard.press('Enter');
      } catch {}
      await new Promise((r) => setTimeout(r, 350));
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
    const frames = this.getActiveFrames(page);

    if (selector) {
      for (const frame of frames) {
        try {
          const frameText = await Promise.race([
            frame.evaluate((sel: string) => {
              const el = document.querySelector(sel) as HTMLElement | null;
              return el ? el.innerText || el.textContent || '' : '';
            }, selector),
            new Promise<string>((r) => setTimeout(() => r(''), 1500)),
          ]);
          if (frameText && frameText.trim()) {
            text = frameText;
            break;
          }
        } catch {}
      }
    } else {
      const parts: string[] = [];
      for (const frame of frames) {
        try {
          const frameText = await Promise.race([
            frame.evaluate(() => (document.body ? document.body.innerText || '' : '')),
            new Promise<string>((r) => setTimeout(() => r(''), 1800)),
          ]);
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
        const scrolled = await page.evaluate((sel: string) => {
          const el = document.querySelector(sel) as HTMLElement | null;
          if (!el) return false;
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          return true;
        }, options.selector);
        if (scrolled) {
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
    await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: 'instant' }), deltaY);
    return `Scrolled ${direction} by ${amount}px.`;
  }

  public async takeScreenshot(fullPage: boolean = false, selector?: string, notifyCallback: boolean = true): Promise<Buffer> {
    const page = await this.ensurePage();

    await Promise.race([
      page.evaluate(() => document.fonts.ready).catch(() => {}),
      new Promise((r) => setTimeout(r, 1200)),
    ]);

    let rawShot: Buffer | Uint8Array | string;
    const screenshotOptions: any = {
      type: 'jpeg',
      quality: 88,
    };

    try {
      if (selector) {
        const el = await page.$(selector);
        if (el) {
          rawShot = await el.screenshot(screenshotOptions);
        } else {
          rawShot = await page.screenshot({ ...screenshotOptions, fullPage: false });
        }
      } else if (fullPage) {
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
          rawShot = await page.screenshot({
            ...screenshotOptions,
            clip: {
              x: 0,
              y: 0,
              width: Math.min(dims.w, 1920),
              height: Math.min(dims.h, 4320),
            },
          });
        } else {
          rawShot = await page.screenshot({ ...screenshotOptions, fullPage: true });
        }
      } else {
        rawShot = await page.screenshot({ ...screenshotOptions, fullPage: false });
      }
    } catch {
      rawShot = await page.screenshot({
        ...screenshotOptions,
        fullPage: false,
      });
    }

    const buffer = Buffer.isBuffer(rawShot) ? rawShot : Buffer.from(rawShot as any);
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

  /**
   * Compound Macro Executor: Runs an ordered batch of browser actions in a single LLM turn.
   * Automatically checks if a UPI QR code has appeared when stopOnQrFound is enabled.
   */
  public async batchActions(steps: BatchActionStep[], stopOnQrFound: boolean = true): Promise<string> {
    const logs: string[] = [];
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepLabel = `Step ${i + 1} (${step.action})`;
      try {
        switch (step.action) {
          case 'navigate': {
            if (!step.url) throw new Error('Missing url for navigate step');
            const res = await this.navigate(step.url);
            logs.push(`✅ ${stepLabel}: ${res}`);
            break;
          }
          case 'click': {
            if (!step.selector) throw new Error('Missing selector for click step');
            const res = await this.click(step.selector);
            logs.push(`✅ ${stepLabel}: ${res}`);
            break;
          }
          case 'type': {
            if (!step.selector || step.text === undefined) throw new Error('Missing selector or text for type step');
            const res = await this.type(step.selector, step.text, Boolean(step.pressEnter));
            logs.push(`✅ ${stepLabel}: ${res}`);
            break;
          }
          case 'press': {
            if (!step.key) throw new Error('Missing key for press step');
            const res = await this.pressKey(step.key);
            logs.push(`✅ ${stepLabel}: ${res}`);
            break;
          }
          case 'scroll': {
            const res = await this.scroll({
              direction: step.direction,
              amount: step.amount,
              selector: step.selector,
            });
            logs.push(`✅ ${stepLabel}: ${res}`);
            break;
          }
          case 'wait': {
            const waitMs = Math.min(Math.max(step.ms ?? 1000, 100), 8000);
            if (step.waitForText) {
              const page = await this.ensurePage();
              const targetTxt = step.waitForText.toLowerCase();
              const t0 = Date.now();
              let matched = false;
              while (Date.now() - t0 < waitMs) {
                const content = await this.getContent(undefined, 6000).catch(() => '');
                if (content.toLowerCase().includes(targetTxt)) {
                  matched = true;
                  break;
                }
                await new Promise((r) => setTimeout(r, 350));
              }
              logs.push(`✅ ${stepLabel}: Waited for "${step.waitForText}" (${matched ? 'found' : 'timeout elapsed'})`);
            } else {
              await new Promise((r) => setTimeout(r, waitMs));
              logs.push(`✅ ${stepLabel}: Waited ${waitMs}ms`);
            }
            break;
          }
          case 'eval': {
            if (!step.script) throw new Error('Missing script for eval step');
            const res = await this.evaluate(step.script);
            logs.push(`✅ ${stepLabel}: ${res.slice(0, 300)}`);
            break;
          }
          case 'extract_qr': {
            const qrRes = await this.extractQrCode(step.selector);
            logs.push(`✅ ${stepLabel}: ${qrRes}`);
            if (qrRes.includes('Successfully extracted UPI payment link')) {
              return logs.join('\n');
            }
            break;
          }
        }
      } catch (err: any) {
        if (step.optional) {
          logs.push(`⚠️ ${stepLabel} (optional skipped): ${err.message.split('\n')[0]}`);
        } else {
          logs.push(`❌ ${stepLabel} failed: ${err.message.split('\n')[0]}`);
          break;
        }
      }

      // Brief settle between batched steps
      await new Promise((r) => setTimeout(r, 350));

      if (stopOnQrFound && step.action !== 'extract_qr' && step.action !== 'navigate') {
        const quickQr = await this.tryFastScanUpiUri();
        if (quickQr) {
          const fullQrResult = await this.extractQrCode();
          logs.push(`🎯 Auto-detected UPI QR after ${stepLabel}:\n${fullQrResult}`);
          return logs.join('\n');
        }
      }
    }

    const stateSummary = await this.getStateSummary(2000);
    return `${logs.join('\n')}\n\n${stateSummary}`;
  }

  /**
   * Autonomous Checkout & Payment QR Poller:
   * Automatically progresses from Cart / Checkout / Payment Gateway Iframe (zpaykit, Razorpay, PayU, Juspay),
   * recovers broken payment iframes via reload + Proceed to Pay, selects UPI / QR Code option,
   * clicks Generate QR / Pay Now if needed, and polls until the QR code is decoded.
   */
  public async checkoutAndExtractQr(timeoutMs: number = 18000): Promise<string> {
    const page = await this.ensurePage();
    const startTime = Date.now();
    const actionNotes: string[] = [];

    // 0. If on /checkout and the payment_widget (zpaykit) iframe is crashed/blank, auto-recover first
    const recovered = await this.recoverBrokenCheckoutIframe(page).catch(() => false);
    if (recovered) {
      actionNotes.push('Auto-recovered Zomato payment gateway iframe');
    }

    while (Date.now() - startTime < timeoutMs) {
      // 1. Check if a QR code or upi://pay link is ALREADY visible in any frame
      const existingResult = await this.extractQrCode();
      if (existingResult.includes('Successfully extracted UPI payment link')) {
        return actionNotes.length > 0
          ? `Checkout actions performed: ${actionNotes.join(' -> ')}\n\n${existingResult}`
          : existingResult;
      }

      // 2. Inspect main page and all payment iframes to progress Cart -> Checkout -> UPI -> QR generation
      const frames = this.getActiveFrames(page);
      let clickedSomething = false;

      for (const frame of frames) {
        try {
          const stepAction = await Promise.race([
            frame.evaluate(() => {
              const isVisible = (el: Element): boolean => {
                const htmlEl = el as HTMLElement;
                const r = htmlEl.getBoundingClientRect();
                if (r.width < 8 || r.height < 8) return false;
                const s = window.getComputedStyle(htmlEl);
                return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity || '1') > 0.05;
              };

              const clickOnce = (el: HTMLElement, label: string) => {
                el.setAttribute('data-agent-clicked', 'true');
                el.scrollIntoView({ block: 'center', behavior: 'instant' });
                el.click();
                return label;
              };

              const candidates = Array.from(
                document.querySelectorAll('button, a, [role="button"], [role="radio"], [role="tab"], label, div, span, li, section')
              ).filter(isVisible) as HTMLElement[];

              // Priority 1: "Generate QR", "Generate QR code", "Show QR", "Scan & Pay", "UPI QR", "Pay via QR"
              for (const el of candidates) {
                if (el.getAttribute('data-agent-clicked') === 'true') continue;
                if (el.children.length > 6) continue;
                const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                if (/^(generate qr|generate qr code|show qr|scan\s*&\s*pay|scan qr|upi qr|view qr|click to show qr|pay via qr|generate upi qr)/i.test(txt)) {
                  return clickOnce(el, `Clicked "${txt.slice(0, 35)}"`);
                }
              }

              // Priority 2: Enabled "Proceed to Pay" / "Proceed" / "Pay Now" button
              for (const el of candidates) {
                if (el.getAttribute('data-agent-clicked') === 'true') continue;
                const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                const isDisabled =
                  (el as HTMLButtonElement).disabled ||
                  el.getAttribute('disabled') !== null ||
                  el.getAttribute('aria-disabled') === 'true' ||
                  window.getComputedStyle(el).cursor === 'not-allowed';
                if (
                  !isDisabled &&
                  /proceed to pay|proceed|pay now|pay ₹|select address to proceed|add address to proceed|login to proceed/i.test(txt) &&
                  txt.length < 50
                ) {
                  // Prefer inner interactive element over huge wrapper
                  if (el.children.length > 8) continue;
                  return clickOnce(el, `Clicked "${txt.slice(0, 35)}"`);
                }
              }

              // Priority 3: Select "UPI" / "Pay via UPI" / "QR" section in payment gateway (e.g. Zomato zpaykit)
              // Marked with data-agent-clicked="true" so we never collapse an open accordion on subsequent ticks
              for (const el of candidates) {
                if (el.getAttribute('data-agent-clicked') === 'true') continue;
                if (el.children.length > 5) continue;
                const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                if (/^(upi|pay via upi|upi \/ qr|bhim upi|pay by any upi app|upi qr code|add new upi id)$/i.test(txt)) {
                  return clickOnce(el, `Selected "${txt.slice(0, 35)}"`);
                }
              }

              // Priority 4: If on main store page and Cart drawer isn't open yet, click Cart button once
              if (window === window.top && !window.location.href.includes('/checkout')) {
                const cartBtn = document.querySelector(
                  'div[class*="CartButton__Button"], div[class*="CartButton__Container"], [data-testid*="cart"]'
                ) as HTMLElement | null;
                if (cartBtn && cartBtn.getAttribute('data-agent-clicked') !== 'true' && isVisible(cartBtn)) {
                  return clickOnce(cartBtn, 'Opened Cart drawer');
                }
              }

              return null;
            }),
            new Promise<string | null>((r) => setTimeout(() => r(null), 1200)),
          ]);

          if (stepAction) {
            if (!actionNotes.includes(stepAction)) {
              actionNotes.push(stepAction);
            }
            clickedSomething = true;
          }
        } catch {}
      }

      await new Promise((r) => setTimeout(r, clickedSomething ? 950 : 700));
    }

    // Final extraction attempt after polling loop
    const finalAttempt = await this.extractQrCode();
    if (finalAttempt.includes('Successfully extracted UPI payment link')) {
      return finalAttempt;
    }

    const stateSummary = await this.getStateSummary(2000);
    return `Checkout polling completed (${actionNotes.join(', ') || 'waited for payment gateway'}), but QR code is not yet visible.\n\n${stateSummary}`;
  }

  private async tryFastScanUpiUri(): Promise<string | null> {
    if (!this.page || this.page.isClosed()) return null;
    const frames = this.getActiveFrames(this.page);
    for (const frame of frames) {
      try {
        const uri = await Promise.race([
          frame.evaluate(() => {
            const html = document.documentElement?.innerHTML || '';
            const m = html.match(/(upi:\/\/pay\?[^\s"'>\\]+)/i);
            return m?.[1] ? m[1].trim() : null;
          }),
          new Promise<null>((r) => setTimeout(() => r(null), 600)),
        ]);
        if (uri) return uri;
      } catch {}
    }
    return null;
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
        out.fill(255);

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
    for (const frame of this.getActiveFrames(page)) {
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

    // 2. Capture viewport PNG and decode with jsQR
    let viewportPngBuffer: Buffer | null = null;
    if (!decodedUri) {
      try {
        if (typeof page.screenshot === 'function') {
          const raw = await page.screenshot({
            type: 'png',
            fullPage: false,
          });
          viewportPngBuffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as any);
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

    // 3. Fallback: E2B Sandbox OpenCV multi-scale & adaptive threshold decoder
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
    return `No QR code is currently visible on the screen to decode. Use browser_checkout_and_extract_qr or click the "UPI" / "Generate QR" option first.${hintSuffix}`;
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
    if (payeeVpa) details.push(`• VPA / UPI ID: ${payeeVpa}`);
    if (amount) details.push(`• Amount: ₹${amount}`);

    const detailsBlock = details.length > 0 ? `${details.join('\n')}\n\n` : '';
    const links = buildUpiDeepLinkUrls(upiUri, gatewayBaseUrl);

    return `Successfully extracted UPI payment link (${source})!

${detailsBlock}🔗 Tap to Pay on Mobile: ${links.payUrl}
• Google Pay: ${links.gpayUrl}
• PhonePe: ${links.phonepeUrl}
• Paytm: ${links.paytmUrl}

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
      if (url.includes('/checkout')) {
        await this.recoverBrokenCheckoutIframe(this.page).catch(() => {});
        url = this.page.url();
      }
      let title = await this.page.title().catch(() => '');
      let content = '';
      try {
        content = await this.getContent(undefined, maxLength);
      } catch {
        content = '(Unable to extract page text)';
      }

      const lowerTitle = title.toLowerCase();
      const lowerContent = content.toLowerCase();
      const isBlocked =
        lowerTitle.includes('access denied') ||
        lowerTitle.includes('attention required') ||
        lowerTitle.includes('just a moment') ||
        (lowerContent.includes('access denied') && lowerContent.includes('sorry, you have been blocked'));

      if (isBlocked) {
        console.warn(`[BrowserManager] Access block/challenge detected on ${url} ("${title}"). Auto-recovering...`);
        const recovered = await this.handleCloudflareChallenge(this.page, 12000).catch(() => false);
        if (recovered) {
          url = this.page.url();
          title = await this.page.title().catch(() => '');
          content = await this.getContent(undefined, maxLength).catch(() => content);
        }
      }

      const interactiveElements = await this.getInteractiveElementsSummary(30);
      const interactiveSection = interactiveElements
        ? `\n- Interactive Elements (Use these exact selectors with browser_click / browser_type / browser_batch_actions):\n${interactiveElements}`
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
    if (!this.browser) return false;
    if (typeof this.browser.isConnected === 'function') {
      return Boolean(this.browser.isConnected());
    }
    return Boolean((this.browser as any).connected);
  }

  private async getAllCookiesViaCdp(): Promise<any[]> {
    if (!this.page || this.page.isClosed()) return [];
    try {
      if (typeof this.page.createCDPSession === 'function') {
        const client = await this.page.createCDPSession();
        const res = await client.send('Network.getAllCookies');
        await client.detach().catch(() => {});
        return Array.isArray(res?.cookies) ? res.cookies : [];
      } else if (this.context && typeof this.context.cookies === 'function') {
        return await this.context.cookies();
      }
    } catch {}
    return [];
  }

  private async setCookiesViaCdp(cookies: any[]): Promise<void> {
    if (!cookies.length || !this.page || this.page.isClosed()) return;
    try {
      if (typeof this.page.createCDPSession === 'function') {
        const client = await this.page.createCDPSession();
        await client.send('Network.setCookies', { cookies });
        await client.detach().catch(() => {});
      } else if (this.context && typeof this.context.addCookies === 'function') {
        await this.context.addCookies(cookies);
      }
    } catch {}
  }

  public async checkpointSessionBeforePause(): Promise<void> {
    if (!this.desktop) return;
    await Promise.race([
      this.checkpointSessionBeforePauseInternal(),
      new Promise<void>((resolve) =>
        setTimeout(() => {
          console.warn('[BrowserManager] checkpointSessionBeforePause timed out after 4s, skipping.');
          resolve();
        }, 4000)
      ),
    ]).catch(() => {});
  }

  private async checkpointSessionBeforePauseInternal(): Promise<void> {
    if (!this.desktop) return;

    try {
      if (!this.isOpen()) {
        const netCheck = await this.desktop.commands.run('ss -tlpn | grep 9222 || true', { timeoutMs: 2500 }).catch(() => ({ stdout: '' }));
        if (netCheck.stdout.includes('9222')) {
          this.browser = await this.connectSandboxChrome().catch(() => null);
        }
      }
      if (!this.isOpen()) return;

      let existingOrigins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }> = {};
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 2500 }
        );
        if (raw.stdout && raw.stdout.trim().startsWith('{')) {
          const parsed = JSON.parse(raw.stdout.trim());
          if (parsed && parsed.origins && typeof parsed.origins === 'object') {
            existingOrigins = parsed.origins;
          }
        }
      } catch {}

      const cookies = await Promise.race([
        this.getAllCookiesViaCdp(),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 1500)),
      ]);

      let pages: any[] = [];
      if (typeof this.browser.pages === 'function') {
        pages = (await this.browser.pages()).filter((p: any) => !p.isClosed());
      } else if (this.context) {
        pages = this.context.pages().filter((p: any) => !p.isClosed());
      }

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
                  if (k !== null) ls.push({ name: k, value: window.localStorage.getItem(k) || '' });
                }
              } catch {}
              try {
                for (let i = 0; i < window.sessionStorage.length; i++) {
                  const k = window.sessionStorage.key(i);
                  if (k !== null) ss.push({ name: k, value: window.sessionStorage.getItem(k) || '' });
                }
              } catch {}
              return { origin: window.location.origin, localStorage: ls, sessionStorage: ss };
            }),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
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
        } catch {}
      }

      let mergedCookies = [...cookies];
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 2500 }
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

      await this.desktop.commands.run('mkdir -p /home/user/.config/chrome-profile', { timeoutMs: 2500 }).catch(() => {});
      await writeSandboxFile(this.desktop, BrowserManager.STORAGE_CHECKPOINT_PATH, JSON.stringify(payload, null, 2));
      await this.desktop.commands.run('sync', { timeoutMs: 2500 }).catch(() => {});
      console.log(
        `[BrowserManager] Checkpointed ${mergedCookies.length} cookies and ${Object.keys(existingOrigins).length} origins to VM.`
      );
    } catch (err: any) {
      console.warn('[BrowserManager] Error during checkpointSessionBeforePause:', err?.message || err);
    }
  }

  private async hydrateSessionFromCheckpoint(): Promise<void> {
    if (this.storageHydrated || !this.desktop || !this.page) return;
    this.storageHydrated = true;

    try {
      const raw = await this.desktop.commands.run(
        `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
        { timeoutMs: 4000 }
      );
      if (!raw.stdout || !raw.stdout.trim().startsWith('{')) return;

      const checkpoint = JSON.parse(raw.stdout.trim());
      if (!checkpoint || typeof checkpoint !== 'object') return;

      if (Array.isArray(checkpoint.cookies) && checkpoint.cookies.length > 0) {
        const liveCookies = await this.getAllCookiesViaCdp();
        const liveKeys = new Set(liveCookies.map((c: any) => `${c.name}|${c.domain}|${c.path || '/'}`));
        const nowSec = Date.now() / 1000;
        const missingCookies = checkpoint.cookies.filter((c: any) => {
          const key = `${c.name}|${c.domain}|${c.path || '/'}`;
          const notExpired = !c.expires || c.expires < 0 || c.expires > nowSec;
          return !liveKeys.has(key) && notExpired;
        });
        if (missingCookies.length > 0) {
          await this.setCookiesViaCdp(missingCookies);
        }
      }

      const originsMap = checkpoint.origins;
      if (!originsMap || typeof originsMap !== 'object' || Object.keys(originsMap).length === 0) return;

      if (typeof this.page.evaluateOnNewDocument === 'function') {
        await this.page
          .evaluateOnNewDocument((savedOrigins: any) => {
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
      }
    } catch (err: any) {
      console.warn('[BrowserManager] Failed to hydrate session from checkpoint:', err?.message || err);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.browser && this.isOpen()) {
        if (typeof this.browser.disconnect === 'function') {
          await this.browser.disconnect().catch(() => {});
        } else if (!this.desktop) {
          await this.browser.close().catch(() => {});
        }
      }
    } finally {
      this.page = null;
      this.context = null;
      this.browser = null;
      this.lastScreenshot = null;
      this.storageHydrated = false;
    }
  }

  public async close(): Promise<void> {
    try {
      if (this.desktop && this.browser && typeof this.browser.disconnect === 'function') {
        // On E2B sandbox, disconnect CDP session without killing the persistent Chrome process
        await this.browser.disconnect().catch(() => {});
      } else {
        if (this.page && !this.page.isClosed()) {
          await this.page.close().catch(() => {});
        }
        if (this.context) {
          await this.context.close().catch(() => {});
        }
        if (this.browser) {
          await this.browser.close().catch(() => {});
        }
      }
    } finally {
      this.page = null;
      this.context = null;
      this.browser = null;
      this.lastScreenshot = null;
      this.storageHydrated = false;
    }
  }
}
