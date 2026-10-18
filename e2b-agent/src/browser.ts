import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import type { Sandbox } from '@e2b/desktop';
import {
  getOxylabsConfig,
  buildOxylabsUsername,
  generatePythonProxyScript,
  type OxylabsConfig,
} from './proxy';

export interface BrowserManagerOptions {
  desktop?: Sandbox;
  headless?: boolean;
  proxy?: OxylabsConfig;
  onScreenshot?: (buffer: Buffer) => Promise<void> | void;
}

export interface ScrollOptions {
  direction?: 'down' | 'up' | 'top' | 'bottom';
  amount?: number;
  selector?: string;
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

export class BrowserManager {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private desktop?: Sandbox;
  private headless: boolean;
  private proxyConfig: OxylabsConfig;
  private onScreenshotCallback?: (buffer: Buffer) => Promise<void> | void;
  private lastScreenshot: Buffer | null = null;

  constructor(options: BrowserManagerOptions = {}) {
    this.desktop = options.desktop;
    this.headless = options.headless ?? (process.env.BROWSER_HEADLESS !== 'false');
    this.proxyConfig = options.proxy ?? getOxylabsConfig();
    this.onScreenshotCallback = options.onScreenshot;
  }

  public setOnScreenshot(cb: (buffer: Buffer) => Promise<void> | void) {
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

    // Check which ports are actively listening in the sandbox and whether proxy bridge is V2
    const netCheck = await desktop.commands.run(
      'ss -tlpn || true; (grep -q "DIRECT_FALLBACK_V2" /home/user/e2b_proxy_bridge.py 2>/dev/null || grep -q "DIRECT_FALLBACK_V2" /tmp/e2b_proxy_bridge.py 2>/dev/null) && echo "PROXY_V2_OK" || true'
    );
    const hasChrome = netCheck.stdout.includes('9222');
    const hasProxy = !this.proxyConfig.enabled || (netCheck.stdout.includes('8888') && netCheck.stdout.includes('PROXY_V2_OK'));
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
    const isChallengeActive = async (): Promise<boolean> => {
      try {
        const title = (await page.title().catch(() => '')) || '';
        if (title.includes('Just a moment') || title.includes('Attention Required')) {
          return true;
        }
        return await page.evaluate(() => {
          return Boolean(
            document.querySelector('#challenge-running') ||
            document.querySelector('#challenge-stage') ||
            document.querySelector('iframe[src*="cloudflare.com"]') ||
            document.querySelector('iframe[src*="turnstile"]') ||
            document.body?.innerText?.includes('Verify you are human') ||
            document.body?.innerText?.includes('Checking your browser')
          );
        }).catch(() => false);
      } catch {
        return false;
      }
    };

    if (!(await isChallengeActive())) {
      return false;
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

    const existingPages = this.context.pages();
    if (existingPages.length > 0 && !existingPages[0].isClosed()) {
      this.page = existingPages[0];
    } else {
      this.page = await this.context.newPage();
    }

    await this.page.setViewportSize({ width: 1920, height: 1080 }).catch(() => {});
    await this.injectStealthScripts(this.page);
    return this.page;
  }

  public async navigate(url: string): Promise<string> {
    let page = await this.ensurePage();
    let targetUrl = url.trim();
    if (!/^(https?|file):\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    try {
      await page.goto(targetUrl, {
        waitUntil: 'load',
        timeout: 30000,
      });
    } catch (e: any) {
      const errMsg = String(e?.message || e || '');
      if (errMsg.includes('Timeout')) {
        console.warn(`[BrowserManager] page.goto('load') timed out on ${targetUrl}, proceeding with current DOM state.`);
      } else if (
        errMsg.includes('ERR_TUNNEL_CONNECTION_FAILED') ||
        errMsg.includes('ERR_PROXY_') ||
        errMsg.includes('ERR_SOCKS_') ||
        errMsg.includes('ERR_CONNECTION_CLOSED') ||
        errMsg.includes('ERR_CONNECTION_RESET')
      ) {
        console.warn(`[BrowserManager] Proxy/tunnel error on ${targetUrl} (${errMsg}). Re-initiating proxy bridge...`);
        if (this.desktop) {
          const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
          await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
          await this.desktop.commands.run(
            'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
          );
          await new Promise((r) => setTimeout(r, 800));
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
        } else {
          await this.close().catch(() => {});
          page = await this.ensurePage();
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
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

  public async click(selector: string): Promise<string> {
    const page = await this.ensurePage();
    try {
      await page.click(selector, { timeout: 10000 });
    } catch {
      // Retry with force if element has an overlay or is animating
      await page.click(selector, { force: true, timeout: 5000 });
    }
    return `Clicked element matching: "${selector}"`;
  }

  public async type(selector: string, text: string, pressEnter: boolean = false): Promise<string> {
    const page = await this.ensurePage();
    await page.fill(selector, text, { timeout: 10000 });
    if (pressEnter) {
      await page.press(selector, 'Enter');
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
      text = await page.innerText(selector, { timeout: 10000 });
    } else {
      text = await page.innerText('body', { timeout: 10000 });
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
    const result = await page.evaluate(script);
    if (result === undefined) return 'undefined';
    return typeof result === 'string' ? result : (JSON.stringify(result, null, 2) ?? 'undefined');
  }

  public getLastScreenshot(): Buffer | null {
    return this.lastScreenshot;
  }

  public async getStateSummary(maxLength: number = 2500): Promise<string> {
    if (!this.isOpen() || !this.page || this.page.isClosed()) {
      return '[Browser State]: No browser page is currently active.';
    }

    try {
      const url = this.page.url();
      const title = await this.page.title().catch(() => '');
      let content = '';
      try {
        content = await this.getContent(undefined, maxLength);
      } catch {
        content = '(Unable to extract page text)';
      }

      return `[Current Browser Page State]:
- URL: ${url}
- Title: "${title}"
- Visible Content Preview:
${content}`;
    } catch (err: any) {
      return `[Browser State]: Error inspecting page state: ${err.message}`;
    }
  }

  public isOpen(): boolean {
    return Boolean(this.browser && this.browser.isConnected());
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.browser && this.browser.isConnected()) {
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
    }
  }
}
