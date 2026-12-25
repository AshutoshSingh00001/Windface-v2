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
  getTailscaleProxyConfig,
  generateTailscaleBootstrapScript,
  type OxylabsConfig,
  type TailscaleProxyConfig,
} from './proxy';
import { buildE2bUpiGatewayPy } from './upi_page';
import {
  saveHostBrowserCheckpoint,
  getHostBrowserCheckpoint,
  isDomainRevoked,
  getRevokedDomains,
  normalizeBaseDomain,
  inspectOriginAuthStorage,
  isGenuineAuthCookie,
} from './dashboard_store';

export interface ScreenshotMeta {
  caption?: string;
  upiUri?: string;
  gatewayBaseUrl?: string;
}

export interface ViewportConfig {
  mode: 'desktop' | 'mobile';
  width: number;
  height: number;
  deviceScaleFactor: number;
  isMobile: boolean;
  hasTouch: boolean;
}

export const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36';
export const MOBILE_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Mobile Safari/537.36';

export function normalizeViewportConfig(
  input?:
    | string
    | {
        mode?: string;
        width?: number | string;
        height?: number | string;
        deviceScaleFactor?: number;
        isMobile?: boolean;
        hasTouch?: boolean;
      }
): ViewportConfig {
  if (typeof input === 'string') {
    const clean = input.trim().toLowerCase();
    if (clean === 'mobile' || clean === 'phone') {
      return {
        mode: 'mobile',
        width: 430,
        height: 900,
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      };
    }
    return {
      mode: 'desktop',
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      isMobile: false,
      hasTouch: false,
    };
  }
  const rawMode = String(input?.mode || '').trim().toLowerCase();
  const isMobile =
    rawMode === 'mobile' ||
    rawMode === 'phone' ||
    (rawMode !== 'desktop' && Boolean(input?.isMobile));
  const mode: 'desktop' | 'mobile' = isMobile ? 'mobile' : 'desktop';
  const defaultWidth = isMobile ? 430 : 1920;
  const defaultHeight = isMobile ? 900 : 1080;
  const parsedWidth = Number(input?.width);
  const parsedHeight = Number(input?.height);
  const width =
    Number.isFinite(parsedWidth) && parsedWidth > 0
      ? Math.max(280, Math.min(2560, Math.round(parsedWidth)))
      : defaultWidth;
  const height =
    Number.isFinite(parsedHeight) && parsedHeight > 0
      ? Math.max(480, Math.min(2560, Math.round(parsedHeight)))
      : defaultHeight;
  const rawDsf = Number(input?.deviceScaleFactor);
  const deviceScaleFactor =
    Number.isFinite(rawDsf) && rawDsf >= 1 && rawDsf <= 3
      ? Math.round(rawDsf * 10) / 10
      : isMobile
      ? 2
      : 1;
  return {
    mode,
    width,
    height,
    deviceScaleFactor,
    isMobile,
    hasTouch: typeof input?.hasTouch === 'boolean' ? input.hasTouch : isMobile,
  };
}

export async function resizeSandboxX11Display(
  desktop: Sandbox | undefined,
  width: number,
  height: number
): Promise<boolean> {
  if (!desktop || !desktop.commands?.run) return false;
  // Strictly integer-clamped dimensions prevent any shell injection
  const safeW = Math.max(280, Math.min(2560, Math.round(Number(width) || 1920)));
  const safeH = Math.max(480, Math.min(2560, Math.round(Number(height) || 1080)));
  const modeName = `WF_${safeW}x${safeH}`;
  const script = `
DISPLAY_TO_USE=\${DISPLAY:-:99}
if [ ! -e "/tmp/.X11-unix/X\${DISPLAY_TO_USE#:}" ]; then
  DETECTED_X=\$(ls /tmp/.X11-unix/ 2>/dev/null | sed 's/^X/:/' | head -n 1)
  if [ -n "\$DETECTED_X" ]; then DISPLAY_TO_USE="\$DETECTED_X"; fi
fi
export DISPLAY=\$DISPLAY_TO_USE
if command -v xrandr >/dev/null 2>&1; then
  OUTPUT=\$(xrandr --query 2>/dev/null | awk '/ connected/{print \$1; exit}')
  if [ -n "\$OUTPUT" ]; then
    if ! xrandr --query 2>/dev/null | grep -q "${modeName}"; then
      if command -v cvt >/dev/null 2>&1; then
        MODELINE=\$(cvt ${safeW} ${safeH} 60 2>/dev/null | awk '/Modeline/{sub(/^Modeline "[^"]*" /,""); print; exit}')
        if [ -n "\$MODELINE" ]; then
          xrandr --newmode "${modeName}" \$MODELINE 2>/dev/null || true
          xrandr --addmode "\$OUTPUT" "${modeName}" 2>/dev/null || true
        fi
      fi
    fi
    xrandr --output "\$OUTPUT" --mode "${modeName}" 2>/dev/null || xrandr --fb ${safeW}x${safeH} 2>/dev/null || true
  fi
fi
if command -v xdotool >/dev/null 2>&1; then
  for WID in \$(xdotool search --onlyvisible --class "chrome" 2>/dev/null || true); do
    xdotool windowmove "\$WID" 0 0 2>/dev/null || true
    xdotool windowsize "\$WID" ${safeW} ${safeH} 2>/dev/null || true
  done
fi
echo "RESIZED_${safeW}x${safeH}"
`;
  try {
    const res = await desktop.commands.run(`bash -c '${script}'`, { timeoutMs: 4500 });
    return Boolean(res?.stdout?.includes(`RESIZED_${safeW}x${safeH}`));
  } catch {
    return false;
  }
}

export interface BrowserManagerOptions {
  desktop?: Sandbox;
  headless?: boolean;
  proxy?: OxylabsConfig;
  viewport?: ViewportConfig;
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
    await desktop.commands.run(`rm -f ${filePath} 2>/dev/null || true`, { timeoutMs: 5000 });
    await Promise.race([
      desktop.files.write(filePath, content),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`files.write timeout for ${filePath}`)), 6000)),
    ]);
  } catch (err: any) {
    console.warn(`[BrowserManager] files.write failed for ${filePath} (${err?.message || err}), using base64 write fallback...`);
    const b64 = Buffer.from(content).toString('base64');
    await desktop.commands.run(`echo "${b64}" | base64 -d > ${filePath}`, { timeoutMs: 8000 });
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
      '(ss -tlpn 2>/dev/null | grep -q ":8090 " && grep -q "UPI_GATEWAY_V6" /home/user/e2b_upi_gateway.py 2>/dev/null) && echo "GATEWAY_OK" || true',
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
  private ensurePageInFlight: Promise<any> | null = null;
  private cachedPageUrl = '';
  private cachedPageTitle = '';
  private cachedPageSnippet = '';
  private lastStateSummaryCache: { text: string; url: string; capturedAt: number } | null = null;
  private proxyVerifiedAt = 0;
  private proxyVerifiedUser = '';
  private lastOriginCaptureAt = 0;
  private lastOriginCaptureOrigin = '';
  private viewportConfig: ViewportConfig;
  private lastAppliedViewportKey = '';
  private lastConnectWasWarm = false;
  private hasHydratedCheckpoint = false;
  private capturedOriginsCache = new Map<
    string,
    { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }
  >();

  constructor(options: BrowserManagerOptions = {}) {
    this.desktop = options.desktop;
    this.headless = options.headless ?? (process.env.BROWSER_HEADLESS !== 'false');
    this.explicitProxyOption = options.proxy;
    this.proxyConfig = options.proxy ?? getOxylabsConfig();
    this.viewportConfig = normalizeViewportConfig(options.viewport);
    this.onScreenshotCallback = options.onScreenshot;
  }

  private getViewportKey(vp: ViewportConfig): string {
    return `${vp.mode}:${vp.width}x${vp.height}:${vp.deviceScaleFactor}:${vp.isMobile ? 1 : 0}:${vp.hasTouch ? 1 : 0}`;
  }

  public getViewportConfig(): ViewportConfig {
    return { ...this.viewportConfig };
  }

  public async setViewportConfig(
    input: Parameters<typeof normalizeViewportConfig>[0],
    applyLive = true,
    resizeX11 = false
  ): Promise<{ viewport: ViewportConfig; appliedLive: boolean }> {
    const nextVp = normalizeViewportConfig(input);
    const nextKey = this.getViewportKey(nextVp);
    const sameConfig = nextKey === this.getViewportKey(this.viewportConfig);
    this.viewportConfig = nextVp;

    // 0ms no-op if this exact viewport is already applied on the live page
    if (sameConfig && this.lastAppliedViewportKey === nextKey && !resizeX11) {
      return { viewport: this.getViewportConfig(), appliedLive: true };
    }

    let appliedLive = false;
    if (applyLive) {
      if (resizeX11 && this.desktop) {
        await resizeSandboxX11Display(
          this.desktop,
          this.viewportConfig.width,
          this.viewportConfig.height
        ).catch(() => false);
      }
      if (this.page && !this.page.isClosed()) {
        appliedLive = await this.applyViewportToActivePage(this.page);
      }
    }
    return { viewport: this.getViewportConfig(), appliedLive };
  }

  public async applyViewportToActivePage(targetPage?: any): Promise<boolean> {
    const page = targetPage || this.page;
    if (!page || page.isClosed?.()) return false;
    const vp = this.viewportConfig;
    const ua = vp.isMobile ? MOBILE_USER_AGENT : DESKTOP_USER_AGENT;
    let applied = false;
    try {
      if (typeof page.setViewport === 'function') {
        await page
          .setViewport({
            width: vp.width,
            height: vp.height,
            deviceScaleFactor: vp.deviceScaleFactor,
            isMobile: vp.isMobile,
            hasTouch: vp.hasTouch,
          })
          .catch(() => {});
        applied = true;
      } else if (typeof page.setViewportSize === 'function') {
        await page.setViewportSize({ width: vp.width, height: vp.height }).catch(() => {});
        applied = true;
      }
      if (typeof page.setUserAgent === 'function') {
        await page.setUserAgent(ua).catch(() => {});
      }
      if (typeof page.createCDPSession === 'function') {
        const cdp = await page.createCDPSession().catch(() => null);
        if (cdp) {
          try {
            await cdp
              .send('Emulation.setDeviceMetricsOverride', {
                width: vp.width,
                height: vp.height,
                deviceScaleFactor: vp.deviceScaleFactor,
                mobile: vp.isMobile,
                screenWidth: vp.width,
                screenHeight: vp.height,
              })
              .catch(() => {});
            await cdp
              .send('Emulation.setTouchEmulationEnabled', {
                enabled: vp.hasTouch,
                maxTouchPoints: vp.hasTouch ? 5 : 0,
              })
              .catch(() => {});
            await cdp
              .send('Emulation.setUserAgentOverride', {
                userAgent: ua,
                platform: vp.isMobile ? 'Linux armv8l' : 'Linux x86_64',
              })
              .catch(() => {});
            const win = await cdp.send('Browser.getWindowForTarget').catch(() => null);
            if (win && typeof win.windowId === 'number') {
              await cdp
                .send('Browser.setWindowBounds', {
                  windowId: win.windowId,
                  bounds: {
                    left: 0,
                    top: 0,
                    width: vp.width,
                    height: vp.height,
                    windowState: 'normal',
                  },
                })
                .catch(() => {});
            }
            applied = true;
          } finally {
            await cdp.detach().catch(() => {});
          }
        }
      }
      if (applied) {
        this.lastAppliedViewportKey = this.getViewportKey(vp);
      }
    } catch {}
    return applied;
  }

  public setOnScreenshot(cb: (buffer: Buffer, meta?: ScreenshotMeta) => Promise<void> | void) {
    this.onScreenshotCallback = cb;
  }

  public hasScreenshotDelivery(): boolean {
    return Boolean(this.onScreenshotCallback);
  }

  public setDesktop(desktop: Sandbox) {
    if (this.desktop && this.desktop !== desktop) {
      const sameId = this.desktop.sandboxId && this.desktop.sandboxId === desktop.sandboxId;
      if (!sameId) {
        this.browser = null;
        this.context = null;
        this.page = null;
        this.storageHydrated = false;
        this.ensurePageInFlight = null;
        this.upiGatewayBaseUrl = undefined;
        this.proxyVerifiedAt = 0;
        this.proxyVerifiedUser = '';
        this.lastStateSummaryCache = null;
      }
    }
    this.desktop = desktop;
  }

  public prewarmInBackground(): void {
    if (!this.desktop || this.isOpen() || this.ensurePageInFlight) return;
    void this.ensurePage().catch(() => {});
  }

  public getRecentStateSummary(maxAgeMs = 1500): string | null {
    if (!this.lastStateSummaryCache || !this.isOpen() || !this.page || this.page.isClosed()) {
      return null;
    }
    if (Date.now() - this.lastStateSummaryCache.capturedAt > maxAgeMs) {
      return null;
    }
    const currentUrl = this.getCurrentUrl();
    if (currentUrl && this.lastStateSummaryCache.url && currentUrl !== this.lastStateSummaryCache.url) {
      return null;
    }
    return this.lastStateSummaryCache.text;
  }

  public invalidateStateSummaryCache(): void {
    this.lastStateSummaryCache = null;
  }

  public getProxyConfig(): OxylabsConfig {
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }
    return this.proxyConfig;
  }

  private async ensureTailscaleProxyReady(
    desktop: Sandbox,
    tsConfig: TailscaleProxyConfig
  ): Promise<boolean> {
    const scriptPath = '/home/user/.tailscale_bootstrap.sh';
    try {
      console.log(`[BrowserManager] Starting Tailscale Exit Node proxy on 127.0.0.1:8888 (exit: ${tsConfig.exitNode})...`);
      const script = generateTailscaleBootstrapScript(tsConfig, 8888);
      await writeSandboxFile(desktop, scriptPath, script);
      const res = await desktop.commands
        .run(`chmod 600 ${scriptPath} && bash ${scriptPath}; EC=$?; rm -f ${scriptPath}; exit $EC`, {
          timeoutMs: 45000,
        })
        .catch((err: any) => ({
          stdout: String(err?.result?.stdout || ''),
          stderr: String(err?.result?.stderr || err?.message || ''),
        }));
      const out = `${res?.stdout || ''}\n${res?.stderr || ''}`.trim();
      const readyMatch = out.match(/TAILSCALE_PROXY_READY\s+IP=([^\s]+)/);
      if (readyMatch) {
        console.log(
          `[BrowserManager] Tailscale Exit Node proxy READY on 127.0.0.1:8888 (exit: ${tsConfig.exitNode}, outbound IP: ${readyMatch[1]}).`
        );
        return true;
      }
      console.warn(
        `[BrowserManager] Tailscale Exit Node (${tsConfig.exitNode}) not reachable (${out.replace(/\s+/g, ' ').slice(0, 240)}). Falling back to backup proxy if configured.`
      );
      return false;
    } catch (err: any) {
      await desktop.commands.run(`rm -f ${scriptPath}`, { timeoutMs: 3000 }).catch(() => {});
      console.warn('[BrowserManager] Tailscale bootstrap error:', err?.message || err);
      return false;
    }
  }

  /**
   * Hot-reloads proxy configuration from environment variables and updates the sandbox proxy bridge on port 8888
   * if credentials or session parameters changed. Prefers Tailscale Exit Node when configured.
   */
  public async refreshProxyBridgeIfNeeded(force = false): Promise<void> {
    if (!this.desktop) return;
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }

    const tsConfig = getTailscaleProxyConfig();
    if (!tsConfig.enabled && !this.proxyConfig.enabled) {
      this.proxyVerifiedAt = 0;
      this.proxyVerifiedUser = '';
      return;
    }

    if (tsConfig.enabled) {
      const expectedTsKey = `tailscale:${tsConfig.exitNode}`;
      if (
        !force &&
        this.proxyVerifiedAt > 0 &&
        this.proxyVerifiedUser === expectedTsKey &&
        Date.now() - this.proxyVerifiedAt < 60_000
      ) {
        return;
      }
      const tsCheck = await this.desktop.commands
        .run(
          `(ss -tlpn 2>/dev/null | grep -q ":8888 " && pgrep -x tailscaled >/dev/null 2>&1 && ( /home/user/.tailscale-bin/tailscale --socket=/home/user/.tailscale/tailscaled.sock status --json 2>/dev/null || tailscale --socket=/home/user/.tailscale/tailscaled.sock status --json 2>/dev/null ) | grep -qE '"BackendState"[[:space:]]*:[[:space:]]*"Running"') && echo "TS_PROXY_OK" || true`,
          { timeoutMs: 4000 }
        )
        .catch(() => ({ stdout: '' }));
      if (tsCheck.stdout.includes('TS_PROXY_OK')) {
        this.proxyVerifiedAt = Date.now();
        this.proxyVerifiedUser = expectedTsKey;
        return;
      }
      const tsReady = await this.ensureTailscaleProxyReady(this.desktop, tsConfig);
      if (tsReady) {
        this.proxyVerifiedAt = Date.now();
        this.proxyVerifiedUser = expectedTsKey;
        return;
      }
    }

    if (!this.proxyConfig.enabled) return;

    const expectedProxyUser = buildOxylabsUsername(this.proxyConfig);
    if (
      !force &&
      this.proxyVerifiedAt > 0 &&
      this.proxyVerifiedUser === expectedProxyUser &&
      Date.now() - this.proxyVerifiedAt < 60_000
    ) {
      return;
    }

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
        'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &',
        { timeoutMs: 5000 }
      );
      await new Promise((r) => setTimeout(r, 250));
    }
    this.proxyVerifiedAt = Date.now();
    this.proxyVerifiedUser = expectedProxyUser;
  }

  private async connectSandboxChrome(): Promise<PptrBrowser> {
    if (!this.desktop) {
      throw new Error('No desktop sandbox provided to connectSandboxChrome');
    }

    const desktop = this.desktop;
    if (!this.explicitProxyOption) {
      this.proxyConfig = getOxylabsConfig();
    }
    const tsConfig = getTailscaleProxyConfig();

    const expectedProxyUser = buildOxylabsUsername(this.proxyConfig);
    const netCheck = await desktop.commands
      .run(
        `ss -tlpn || true; (curl -sf --max-time 2 http://127.0.0.1:9222/json/version >/dev/null 2>&1 && echo "CHROME_CDP_OK" || true); CHROME_CMDLINE="$(for p in $(pgrep -x chrome 2>/dev/null || true); do tr '\\0' ' ' < "/proc/$p/cmdline" 2>/dev/null; echo; done | grep -v -- "--type=" | head -n 1)"; case "$CHROME_CMDLINE" in *"--proxy-server="*) echo "CHROME_HAS_PROXY" ;; esac; (pgrep -x tailscaled >/dev/null 2>&1 && ( /home/user/.tailscale-bin/tailscale --socket=/home/user/.tailscale/tailscaled.sock status --json 2>/dev/null || tailscale --socket=/home/user/.tailscale/tailscaled.sock status --json 2>/dev/null ) | grep -qE '"BackendState"[[:space:]]*:[[:space:]]*"Running"') && echo "TS_PROXY_OK" || true; (grep -q "DIRECT_FALLBACK_V7" /home/user/e2b_proxy_bridge.py 2>/dev/null && grep -q "EXPECTED_USER=${expectedProxyUser}" /home/user/e2b_proxy_bridge.py 2>/dev/null) && echo "PROXY_V7_OK" || true`,
        { timeoutMs: 6000 }
      )
      .catch(() => ({ stdout: '' }));
    const hasChromePort = netCheck.stdout.includes('9222');
    const hasHealthyChrome = hasChromePort && netCheck.stdout.includes('CHROME_CDP_OK');
    const chromeHasProxy = netCheck.stdout.includes('CHROME_HAS_PROXY');
    const hasPort8888 = netCheck.stdout.includes('8888');
    const hasTailscaleProxy = hasPort8888 && netCheck.stdout.includes('TS_PROXY_OK');
    const hasOxylabsProxy = hasPort8888 && netCheck.stdout.includes('PROXY_V7_OK');
    const hasCdpBridge = netCheck.stdout.includes('9223');

    let usingTailscaleProxy = false;
    if (tsConfig.enabled) {
      if (hasTailscaleProxy) {
        usingTailscaleProxy = true;
      } else {
        usingTailscaleProxy = await this.ensureTailscaleProxyReady(desktop, tsConfig);
      }
      if (!usingTailscaleProxy && !this.proxyConfig.enabled) {
        console.warn('[BrowserManager] Tailscale unavailable and backup proxy disabled. Running Chrome in DIRECT mode.');
      }
    }

    const anyProxyEnabled = usingTailscaleProxy || this.proxyConfig.enabled;
    const chromeProxyMismatch = hasHealthyChrome && chromeHasProxy !== anyProxyEnabled;
    const needProxyStart = !usingTailscaleProxy && this.proxyConfig.enabled && !hasOxylabsProxy;
    const needChromeStart = !hasHealthyChrome || chromeProxyMismatch;
    const needCdpStart = !hasCdpBridge;
    this.lastConnectWasWarm = hasHealthyChrome && !needChromeStart;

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

    // Stage any required helper scripts in parallel before the single one-shot bootstrap command
    const prepWrites: Promise<any>[] = [];
    if (needProxyStart) {
      console.log(
        `[BrowserManager] Preparing Oxylabs Residential Proxy bridge V7 on port 8888 (${this.proxyConfig.host}, user: ${expectedProxyUser})...`
      );
      const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
      prepWrites.push(writeSandboxFile(desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript));
    }
    if (needCdpStart) {
      prepWrites.push(writeSandboxFile(desktop, '/home/user/e2b_cdp_bridge.py', cdpForwarderScript));
    }
    if (prepWrites.length > 0) {
      await Promise.all(prepWrites);
    }

    if (needProxyStart || needChromeStart || needCdpStart) {
      let proxyFlags = '';
      if (anyProxyEnabled) {
        proxyFlags =
          '--proxy-server="http://127.0.0.1:8888" ' +
          '--proxy-bypass-list="<-loopback>;127.0.0.1;localhost;*.e2b.app;*.e2b.dev"';
      }
      const launchUa = this.viewportConfig.isMobile ? MOBILE_USER_AGENT : DESKTOP_USER_AGENT;
      const bootstrapParts: string[] = [];

      if ((hasChromePort && !hasHealthyChrome) || chromeProxyMismatch) {
        if (chromeProxyMismatch) {
          console.log(
            `[BrowserManager] Chrome proxy mode changed (was ${chromeHasProxy ? 'PROXY' : 'DIRECT'}, now ${anyProxyEnabled ? 'PROXY' : 'DIRECT'}). Restarting Chrome cleanly (profile preserved)...`
          );
        } else {
          console.warn('[BrowserManager] Detected zombie/unresponsive Chrome on port 9222. Restarting Chrome cleanly...');
        }
        bootstrapParts.push('pkill -9 -f google-chrome >/dev/null 2>&1 || fuser -k 9222/tcp >/dev/null 2>&1 || true');
        bootstrapParts.push('for i in $(seq 1 20); do ss -tlpn 2>/dev/null | grep -q ":9222 " || break; sleep 0.1; done');
      }

      if (needProxyStart) {
        bootstrapParts.push(
          'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &'
        );
        bootstrapParts.push(
          'for i in $(seq 1 30); do ss -tlpn 2>/dev/null | grep -q ":8888 " && break; sleep 0.1; done'
        );
      }

      if (needChromeStart) {
        console.log(
          `[BrowserManager] Launching Chrome (${anyProxyEnabled ? 'PROXY http://127.0.0.1:8888' : 'DIRECT'})...`
        );
        bootstrapParts.push(`
rm -f /home/user/.config/chrome-profile/Singleton* 2>/dev/null || true
DISPLAY_TO_USE=\${DISPLAY:-:99}
if [ ! -e "/tmp/.X11-unix/X\${DISPLAY_TO_USE#:}" ]; then
  DETECTED_X=\$(ls /tmp/.X11-unix/ 2>/dev/null | sed 's/^X/:/' | head -n 1)
  if [ -n "\$DETECTED_X" ]; then DISPLAY_TO_USE="\$DETECTED_X"; fi
fi
DISPLAY=\$DISPLAY_TO_USE nohup google-chrome \\
  --no-sandbox \\
  --no-first-run \\
  --no-default-browser-check \\
  --disable-dev-shm-usage \\
  --disable-blink-features=AutomationControlled \\
  --disable-features=TrackingProtection3pcd,BlockThirdPartyCookies,SameSiteByDefaultCookies,CookiesWithoutSameSiteMustBeSecure \\
  --disable-site-isolation-trials \\
  --disable-quic \\
  --webrtc-ip-handling-policy=disable_non_proxied_udp \\
  --enforce-webrtc-ip-permission-check \\
  --force-webrtc-ip-handling-policy \\
  --window-position=0,0 \\
  --window-size=${this.viewportConfig.width},${this.viewportConfig.height} \\
  --user-agent="${launchUa}" \\
  --user-data-dir=/home/user/.config/chrome-profile \\
  --remote-debugging-port=9222 \\
  --remote-allow-origins="*" \\
  ${proxyFlags ? `${proxyFlags} \\` : ''}
  about:blank </dev/null >/tmp/chrome.log 2>&1 &`);
      } else {
        console.log('[BrowserManager] Found existing Chrome process running. Preserving active browser tabs!');
      }

      if (needCdpStart) {
        bootstrapParts.push(
          'fuser -k 9223/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_cdp_bridge.py </dev/null >/home/user/forwarder.log 2>&1 &'
        );
      }

      // Wait locally inside the VM (100ms ticks, zero remote RPC polling overhead!) until 9222 + 9223 respond
      bootstrapParts.push(
        'for i in $(seq 1 80); do if curl -sf --max-time 1 http://127.0.0.1:9222/json/version >/dev/null 2>&1 && ss -tlpn 2>/dev/null | grep -q ":9223 "; then echo "BOOTSTRAP_READY"; break; fi; sleep 0.1; done'
      );

      await desktop.commands.run(`bash -c '${bootstrapParts.join('\n')}'`, { timeoutMs: 14000 }).catch(() => {});
    } else {
      console.log(
        `[BrowserManager] Existing Chrome (${anyProxyEnabled ? 'PROXY' : 'DIRECT'}) and CDP bridge are warm. Connecting immediately!`
      );
    }

    if (usingTailscaleProxy) {
      this.proxyVerifiedAt = Date.now();
      this.proxyVerifiedUser = `tailscale:${tsConfig.exitNode}`;
    } else if (this.proxyConfig.enabled) {
      this.proxyVerifiedAt = Date.now();
      this.proxyVerifiedUser = expectedProxyUser;
    } else {
      this.proxyVerifiedAt = 0;
      this.proxyVerifiedUser = '';
    }

    const restartCdpBridge = async () => {
      console.log('[BrowserManager] Restarting CDP socket bridge on port 9223...');
      await writeSandboxFile(desktop, '/home/user/e2b_cdp_bridge.py', cdpForwarderScript);
      await desktop.commands.run(
        'fuser -k 9223/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_cdp_bridge.py </dev/null >/home/user/forwarder.log 2>&1 & for i in $(seq 1 25); do ss -tlpn 2>/dev/null | grep -q ":9223 " && break; sleep 0.1; done',
        { timeoutMs: 6000 }
      );
    };

    const host = desktop.getHost(9223);
    const versionUrl = `https://${host}/json/version`;

    let versionData: any = null;
    let bridgeRestarted = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const res = await fetch(versionUrl, { signal: AbortSignal.timeout(2500) });
        if (res.ok) {
          versionData = await res.json();
          break;
        }
      } catch {
        // If an existing CDP bridge isn't responding after 2 tries, restart it immediately instead of burning time
        if (attempt === 1 && hasCdpBridge && !bridgeRestarted) {
          bridgeRestarted = true;
          console.warn('[BrowserManager] Existing CDP bridge on 9223 unresponsive. Restarting bridge...');
          await restartCdpBridge().catch(() => {});
          continue;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (!versionData || !versionData.webSocketDebuggerUrl) {
      throw new Error(`Failed to retrieve WebSocket debugger URL from sandbox host: ${host}`);
    }

    const wsDebuggerUrl = versionData.webSocketDebuggerUrl
      .replace('127.0.0.1:9222', host)
      .replace('ws://', 'wss://');

    console.log('[BrowserManager] Connecting via Puppeteer-core Direct CDP...');
    return await Promise.race([
      puppeteer.connect({
        browserWSEndpoint: wsDebuggerUrl,
        defaultViewport: {
          width: this.viewportConfig.width,
          height: this.viewportConfig.height,
          deviceScaleFactor: this.viewportConfig.deviceScaleFactor,
          isMobile: this.viewportConfig.isMobile,
          hasTouch: this.viewportConfig.hasTouch,
        },
        protocolTimeout: 20000,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Puppeteer CDP connect timed out after 18s')), 18000)
      ),
    ]);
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

  public async handleCloudflareChallenge(page: any, maxWaitMs = 9000): Promise<boolean> {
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

    const usingTailscale = getTailscaleProxyConfig().enabled;
    if ((await isWafIpBlocked()) && this.desktop && this.proxyConfig.enabled && !usingTailscale) {
      console.log('[BrowserManager] WAF IP block ("access denied") detected. Rotating residential proxy IP...');
      for (let attempt = 1; attempt <= 2; attempt++) {
        rotateOxylabsSession(this.proxyConfig);
        const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
        await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
        await this.desktop.commands.run(
          'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &',
          { timeoutMs: 5000 }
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
    if (this.page && !this.page.isClosed() && this.isOpen()) {
      if (this.desktop) {
        await this.refreshProxyBridgeIfNeeded().catch(() => {});
      }
      this.patchEvaluateForTsx(this.page);
      return this.page;
    }

    if (this.ensurePageInFlight) {
      return await this.ensurePageInFlight;
    }

    this.ensurePageInFlight = this.ensurePageInternal();
    try {
      return await this.ensurePageInFlight;
    } finally {
      this.ensurePageInFlight = null;
    }
  }

  public async resetConnection(): Promise<void> {
    const prevBrowser = this.browser;
    this.ensurePageInFlight = null;
    this.page = null;
    this.context = null;
    this.browser = null;
    this.storageHydrated = false;
    if (prevBrowser && typeof prevBrowser.disconnect === 'function') {
      await Promise.race([
        prevBrowser.disconnect().catch(() => {}),
        new Promise<void>((r) => setTimeout(r, 1000)),
      ]);
    }
  }

  private async ensurePageInternal(): Promise<any> {
    if (this.page && !this.page.isClosed() && this.isOpen()) {
      if (this.desktop) {
        await this.refreshProxyBridgeIfNeeded().catch(() => {});
      }
      this.patchEvaluateForTsx(this.page);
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
      this.context =
        contexts.length > 0
          ? contexts[0]
          : await this.browser.newContext({
              viewport: { width: this.viewportConfig.width, height: this.viewportConfig.height },
              isMobile: this.viewportConfig.isMobile,
              hasTouch: this.viewportConfig.hasTouch,
              deviceScaleFactor: this.viewportConfig.deviceScaleFactor,
              userAgent: this.viewportConfig.isMobile ? MOBILE_USER_AGENT : DESKTOP_USER_AGENT,
            });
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

    this.patchEvaluateForTsx(this.page);
    if (this.page && typeof this.page.mainFrame === 'function') {
      this.patchEvaluateForTsx(this.page.mainFrame());
    }

    // Skip blocking checkpoint hydration when reconnecting to an already-warm Chrome with its live profile;
    // on cold launch, tighten hydration wait to 1.2s so startup never stalls for 3s.
    const shouldHydrateNow = !this.lastConnectWasWarm && !this.hasHydratedCheckpoint;
    if (shouldHydrateNow) {
      this.hasHydratedCheckpoint = true;
    }
    const initTasks: Promise<any>[] = [
      this.applyViewportToActivePage(this.page),
      this.injectStealthScripts(this.page),
    ];
    if (shouldHydrateNow) {
      initTasks.push(
        Promise.race([
          this.hydrateSessionFromCheckpoint(),
          new Promise<void>((resolve) =>
            setTimeout(() => {
              console.warn('[BrowserManager] hydrateSessionFromCheckpoint timed out after 1.2s, continuing navigation.');
              resolve();
            }, 1200)
          ),
        ])
      );
    }
    await Promise.all(initTasks);
    return this.page;
  }

  private patchEvaluateForTsx(target: any): void {
    if (!target || typeof target.evaluate !== 'function') return;
    const proto = Object.getPrototypeOf(target);
    const holder = proto && typeof proto.evaluate === 'function' ? proto : target;
    if (holder.__tsxEvalPatched) return;
    const origEvaluate = holder.evaluate;
    holder.evaluate = function (pageFunction: any, ...args: any[]) {
      if (typeof pageFunction === 'function') {
        const fnStr = pageFunction.toString();
        if (fnStr.includes('__name')) {
          const wrapped = new Function(
            '...args',
            'var __name = (fn) => fn; globalThis.__name = __name; return (' + fnStr + ')(...args);'
          );
          return origEvaluate.call(this, wrapped, ...args);
        }
      }
      return origEvaluate.call(this, pageFunction, ...args);
    };
    holder.__tsxEvalPatched = true;
  }

  private getActiveFrames(page: any): any[] {
    if (!page || typeof page.frames !== 'function') return [];
    const frames: any[] = page.frames();
    for (const f of frames) {
      this.patchEvaluateForTsx(f);
    }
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
          const cartBtn = (
            document.querySelector('div[class*="CartButton__Button"]') ||
            document.querySelector('[data-testid*="cart"]') ||
            document.querySelector('div[class*="CartButton__Container"]')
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

    // Snapshot current origin storage & profile before navigating the tab to a new URL
    try {
      const currentUrl = String(page.url() || '');
      if (currentUrl.startsWith('http://') || currentUrl.startsWith('https://')) {
        await this.captureLivePageOriginState(page);
      }
    } catch {}

    this.invalidateStateSummaryCache();
    try {
      await page.goto(targetUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 12000,
      });
      await new Promise((r) => setTimeout(r, 200));
    } catch (e: any) {
      const errMsg = String(e?.message || e || '');
      if (errMsg.toLowerCase().includes('timeout') || e?.name === 'TimeoutError') {
        console.warn(`[BrowserManager] page.goto timed out on ${targetUrl}, proceeding with loaded DOM state.`);
      } else if (
        errMsg.includes('Target closed') ||
        errMsg.includes('Session closed') ||
        errMsg.includes('has been closed') ||
        errMsg.includes(' detached') ||
        errMsg.includes('Protocol error') ||
        errMsg.includes('Connection closed') ||
        errMsg.includes('timed out')
      ) {
        await this.resetConnection().catch(() => {});
        page = await this.ensurePage();
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 14000 }).catch((retryErr: any) => {
          if (!String(retryErr?.message || '').toLowerCase().includes('timeout') && retryErr?.name !== 'TimeoutError') {
            throw retryErr;
          }
        });
      } else if (
        errMsg.includes('ERR_TUNNEL_CONNECTION_FAILED') ||
        errMsg.includes('ERR_PROXY_') ||
        errMsg.includes('ERR_SOCKS_') ||
        errMsg.includes('ERR_CONNECTION_CLOSED') ||
        errMsg.includes('ERR_CONNECTION_RESET')
      ) {
        console.warn(`[BrowserManager] Proxy/tunnel error on ${targetUrl} (${errMsg}). Recovering connection...`);
        this.proxyVerifiedAt = 0;
        if (this.desktop) {
          const tsConfig = getTailscaleProxyConfig();
          if (tsConfig.enabled) {
            // Re-verify / re-auth Tailscale Exit Node first — never blindly overwrite port 8888 with Oxylabs!
            await this.refreshProxyBridgeIfNeeded(true);
            if (!this.proxyVerifiedUser.startsWith('tailscale:') && !this.proxyConfig.enabled) {
              // Tailscale unreachable and backup proxy disabled: reconnect Chrome in DIRECT mode
              await this.resetConnection().catch(() => {});
              page = await this.ensurePage();
            }
            await new Promise((r) => setTimeout(r, 300));
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 12000 }).catch((retryErr: any) => {
              if (!String(retryErr?.message || '').toLowerCase().includes('timeout') && retryErr?.name !== 'TimeoutError') {
                throw retryErr;
              }
            });
          } else if (this.proxyConfig.enabled) {
            rotateOxylabsSession(this.proxyConfig);
            const proxyBridgeScript = generatePythonProxyScript(this.proxyConfig, 8888);
            await writeSandboxFile(this.desktop, '/home/user/e2b_proxy_bridge.py', proxyBridgeScript);
            await this.desktop.commands.run(
              'fuser -k 8888/tcp >/dev/null 2>&1 || true; nohup python3 /home/user/e2b_proxy_bridge.py </dev/null >/home/user/proxy.log 2>&1 &',
              { timeoutMs: 5000 }
            );
            this.proxyVerifiedAt = Date.now();
            this.proxyVerifiedUser = buildOxylabsUsername(this.proxyConfig);
            await new Promise((r) => setTimeout(r, 450));
            try {
              await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 12000 });
            } catch (retryErr: any) {
              const proxyLog = await this.desktop.commands
                .run('cat /home/user/proxy.log 2>/dev/null || true', { timeoutMs: 4000 })
                .catch(() => ({ stdout: '' }));
              if (proxyLog.stdout.includes('traffic limit reached') || proxyLog.stdout.includes('407 Proxy Authentication')) {
                throw new Error(
                  'Oxylabs Proxy Error: Residential bandwidth limit reached or credentials rejected (407). Please update PROXY_USERNAME/PROXY_PASSWORD in .env.'
                );
              }
              throw retryErr;
            }
          } else {
            // Proxy is disabled: reconnect (reconciles any stale --proxy-server Chrome flag) and retry directly
            await this.resetConnection().catch(() => {});
            page = await this.ensurePage();
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 14000 }).catch((retryErr: any) => {
              if (!String(retryErr?.message || '').toLowerCase().includes('timeout') && retryErr?.name !== 'TimeoutError') {
                throw retryErr;
              }
            });
          }
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }

    await this.handleCloudflareChallenge(page, 9000);
    if ((page.url() || '').includes('/checkout')) {
      await this.recoverBrokenCheckoutIframe(page).catch(() => {});
    }

    const title = await page.title().catch(() => '');
    const currentUrl = page.url();
    const health = await Promise.race([
      page
        .evaluate(() => {
          const text = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
          return {
            bodyHead: text.slice(0, 600).toLowerCase(),
            bodyLen: text.length,
          };
        })
        .catch(() => ({ bodyHead: '', bodyLen: 0 })),
      new Promise<{ bodyHead: string; bodyLen: number }>((resolve) =>
        setTimeout(() => resolve({ bodyHead: '', bodyLen: 0 }), 600)
      ),
    ]);

    const lowerTitle = (title || '').toLowerCase();
    const lowerUrl = (currentUrl || '').toLowerCase();
    const bodyHead = health.bodyHead || '';

    if (lowerUrl.startsWith('chrome-error://') || bodyHead.includes('err_tunnel_connection_failed') || bodyHead.includes('err_proxy_connection_failed')) {
      const tsEnabledNow = getTailscaleProxyConfig().enabled;
      const isProxyError =
        bodyHead.includes('err_tunnel_connection_failed') ||
        bodyHead.includes('err_proxy_connection_failed') ||
        bodyHead.includes('err_socks_connection_failed');
      if (this.desktop && tsEnabledNow) {
        console.warn(`[BrowserManager] Landed on ${currentUrl} (tunnel/proxy error). Auto-healing Tailscale proxy bridge and retrying ${targetUrl}...`);
        await this.refreshProxyBridgeIfNeeded(true).catch(() => {});
        if (!this.proxyVerifiedUser.startsWith('tailscale:') && !this.proxyConfig.enabled) {
          console.warn('[BrowserManager] Tailscale unavailable and backup proxy disabled. Switching Chrome to DIRECT mode...');
          await this.resetConnection().catch(() => {});
          page = await this.ensurePage();
        }
        await new Promise((r) => setTimeout(r, 400));
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch((retryErr: any) => {
          if (!String(retryErr?.message || '').toLowerCase().includes('timeout') && retryErr?.name !== 'TimeoutError') {
            console.warn(`[BrowserManager] Retry after Tailscale/direct fallback threw: ${retryErr?.message || retryErr}`);
          }
        });
        const retryUrl = page.url();
        const retryTitle = await page.title().catch(() => '');
        if (!retryUrl.toLowerCase().startsWith('chrome-error://')) {
          return `Successfully navigated to: ${retryUrl} (Title: "${retryTitle}")`;
        }
      } else if (this.desktop && !tsEnabledNow && !this.proxyConfig.enabled && isProxyError) {
        console.warn(`[BrowserManager] Landed on ${currentUrl} while proxy is disabled. Reconciling Chrome to DIRECT mode and retrying ${targetUrl}...`);
        await this.resetConnection().catch(() => {});
        page = await this.ensurePage();
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch((retryErr: any) => {
          if (!String(retryErr?.message || '').toLowerCase().includes('timeout') && retryErr?.name !== 'TimeoutError') {
            console.warn(`[BrowserManager] Direct retry threw: ${retryErr?.message || retryErr}`);
          }
        });
        const retryUrl = page.url();
        const retryTitle = await page.title().catch(() => '');
        if (!retryUrl.toLowerCase().startsWith('chrome-error://')) {
          return `Successfully navigated to: ${retryUrl} (Title: "${retryTitle}")`;
        }
      }
      return `[CHROME_ERROR] Navigation to ${targetUrl} failed (landed on ${currentUrl}). Check network/URL and retry or inform the user.`;
    }

    const isBlockedPage =
      lowerTitle.includes('just a moment') ||
      lowerTitle.includes('attention required') ||
      lowerTitle.includes('access denied') ||
      lowerTitle.includes('the request could not be satisfied') ||
      bodyHead.includes('sorry, you have been blocked') ||
      bodyHead.includes('verify you are human') ||
      bodyHead.includes('the request could not be satisfied') ||
      (bodyHead.includes('access denied') && health.bodyLen < 900);

    if (isBlockedPage) {
      return `[PAGE_BLOCKED] Navigated to ${currentUrl} (Title: "${title}"), but the site showed a bot/access block page. Do NOT retry the exact same URL in a loop—tell the user what happened and what store you are trying next, or ask the user.`;
    }

    const is404Page =
      /\b404\b|page\s+not\s+found|not\s+found/i.test(lowerTitle) ||
      (health.bodyLen < 1200 &&
        /\b(?:page\s+not\s+found|back\s+to\s+homepage|404\s+error|we\s+couldn'?t\s+find\s+(?:this|that)\s+page|something\s+went\s+wrong)\b/i.test(
          bodyHead
        ));

    if (is404Page) {
      return `[PAGE_404] Navigated to ${currentUrl} (Title: "${title}"), which is a 404 / invalid page. Do NOT guess more category or product URLs—go to the site homepage and use the visible search bar or links.`;
    }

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

      const rawFrames = this.getActiveFrames(this.page);
      // Inspect child payment/widget iframes first so their controls (e.g. UPI, Generate QR) are never crowded out by main page links
      const frames = rawFrames.length > 1 ? [...rawFrames.slice(1), rawFrames[0]] : rawFrames;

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
                document.querySelectorAll('h3, h4, h5, section, div, span, li, label, i, svg')
              ).filter((el) => {
                const htmlEl = el as HTMLElement;
                const clsAndAttrs = `${typeof htmlEl.className === 'string' ? htmlEl.className : ''} ${htmlEl.id || ''} ${htmlEl.getAttribute('aria-label') || ''} ${htmlEl.getAttribute('title') || ''} ${htmlEl.getAttribute('data-testid') || ''}`;
                const isBackOrCloseIcon = /\b(back|close|return|prev|edit|change)\b|modal.*back|back.*btn|back.*icon|header.*left/i.test(clsAndAttrs);
                if (isBackOrCloseIcon && htmlEl.children.length <= 4) return true;
                if (htmlEl.children.length > 2) return false;
                const txt = (htmlEl.innerText || htmlEl.textContent || '').replace(/\s+/g, ' ').trim();
                if (txt.length < 2 || txt.length > 45) return false;
                const style = window.getComputedStyle(htmlEl);
                return style.cursor === 'pointer' || /^h[3-5]$/i.test(htmlEl.tagName);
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
                const maxLenAttr = htmlEl.getAttribute('maxlength') || '';
                const testId = htmlEl.getAttribute('data-testid') || htmlEl.getAttribute('data-test-id') || '';
                const classStr = typeof htmlEl.className === 'string' ? htmlEl.className : (htmlEl.getAttribute('class') || '');
                const rawText = (htmlEl.innerText || htmlEl.textContent || '').replace(/\s+/g, ' ').trim();
                const shortText = rawText.length > 42 ? rawText.slice(0, 42) + '...' : rawText;

                let selector = '';
                let iconHint = '';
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
                  if (maxLenAttr === '1') {
                    iconHint = '[OTP Boxes — pass full 4-6 digit OTP to browser_type]';
                  }
                } else if (/back|return|prev/i.test(classStr)) {
                  const backToken = classStr.split(/\s+/).find((c) => /back|return|prev/i.test(c));
                  selector = backToken ? `[class*="${cssEscape(backToken)}"]` : '[class*="Back"]';
                  iconHint = '[Modal Back Button]';
                } else {
                  continue;
                }

                if (seenInFrame.has(selector)) continue;
                seenInFrame.add(selector);

                const descParts: string[] = [`<${tag}>`];
                if (shortText) descParts.push(`"${shortText}"`);
                else if (placeholder) descParts.push(`placeholder="${placeholder}"`);
                else if (ariaLabel) descParts.push(`aria-label="${ariaLabel}"`);
                if (iconHint) descParts.push(iconHint);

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
   * High-speed zero-wait click using direct DOM resolution across all active frames.
   * Completes in ~50-150ms instead of Playwright's multi-second locator auto-waits.
   * Dispatches full React-compatible pointer/mouse events on the target element.
   */
  public async click(selector: string): Promise<string> {
    this.invalidateStateSummaryCache();
    const page = await this.ensurePage();
    const trimmed = selector.trim();
    const textHint = this.extractTextHintFromSelector(trimmed);

    const rawFrames = this.getActiveFrames(page);
    const isPaymentTarget = /upi|qr|wallet|netbanking|card|pay later/i.test(trimmed);
    const frames = isPaymentTarget && rawFrames.length > 1 ? [...rawFrames.slice(1), rawFrames[0]] : rawFrames;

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
                const targetEl =
                  el.tagName.toLowerCase() === 'svg' || el.tagName.toLowerCase() === 'path'
                    ? (el.closest('button, [role="button"], a, div, span') as HTMLElement) || el
                    : el;
                targetEl.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
                const r = targetEl.getBoundingClientRect();
                const cx = r.left + r.width / 2;
                const cy = r.top + r.height / 2;
                const evOpts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy };
                try {
                  targetEl.dispatchEvent(new PointerEvent('pointerdown', evOpts));
                  targetEl.dispatchEvent(new MouseEvent('mousedown', evOpts));
                  targetEl.dispatchEvent(new PointerEvent('pointerup', evOpts));
                  targetEl.dispatchEvent(new MouseEvent('mouseup', evOpts));
                } catch {}
                if (typeof targetEl.click === 'function') {
                  targetEl.click();
                } else {
                  targetEl.dispatchEvent(new MouseEvent('click', evOpts));
                }
                return {
                  found: true,
                  x: cx,
                  y: cy,
                  tag: targetEl.tagName.toLowerCase(),
                  text: (targetEl.innerText || targetEl.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50),
                };
              };

              // 1. Parse Playwright-style :has-text() or text= selectors natively
              const hasTextMatch = sel.match(/^([a-zA-Z0-9_-]+)?\s*:has-text\(["']([^"']+)["']\)$/i);
              if (hasTextMatch) {
                const tagFilter = (hasTextMatch[1] || '*').toLowerCase();
                const needle = hasTextMatch[2].toLowerCase().trim();
                const els = Array.from(document.querySelectorAll(tagFilter)).filter(isVisible) as HTMLElement[];
                // Prefer exact match on innermost element (button or 0 children) first
                const exacts = els
                  .filter((e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() === needle)
                  .sort((a, b) => (a.tagName === 'BUTTON' ? -1 : b.tagName === 'BUTTON' ? 1 : a.children.length - b.children.length));
                if (exacts.length > 0) return triggerDomClick(exacts[0]);
                const partial = els
                  .filter((e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(needle))
                  .sort((a, b) => a.children.length - b.children.length || (a.innerText?.length || 999) - (b.innerText?.length || 999));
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
                    'button, a, input, [role="button"], [role="link"], [role="radio"], [role="tab"], [role="option"], h3, h4, h5, section, label, li, div, span'
                  )
                ).filter(isVisible) as HTMLElement[];

                // Pass A: Exact text / aria-label / placeholder match (preferring <button> or innermost child)
                const exactMatches = all
                  .filter((el) => {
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
                    return txt === lower;
                  })
                  .sort((a, b) => (a.tagName === 'BUTTON' ? -1 : b.tagName === 'BUTTON' ? 1 : a.children.length - b.children.length));

                if (exactMatches.length > 0) {
                  return triggerDomClick(exactMatches[0]);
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
                  .sort((a, b) => a.children.length - b.children.length || (a.innerText?.length || 999) - (b.innerText?.length || 999));

                if (substringCandidates.length > 0) {
                  return triggerDomClick(substringCandidates[0]);
                }
              }

              // 5. Modal Back / Change-number icon fallback when selector/hint references "back"
              if (/back|return|change.*number/i.test(sel) || (hint && /^back$/i.test(hint))) {
                const backCandidates = Array.from(
                  document.querySelectorAll(
                    '[class*="Back" i], [class*="back" i], [aria-label*="back" i], [data-testid*="back" i], [title*="back" i]'
                  )
                ).filter((el) => {
                  if (!isVisible(el)) return false;
                  const r = el.getBoundingClientRect();
                  return r.width >= 8 && r.width <= 120 && r.height >= 8 && r.height <= 80;
                }) as HTMLElement[];
                if (backCandidates.length > 0) {
                  return triggerDomClick(backCandidates[0]);
                }
              }

              return { found: false };
            },
            { sel: trimmed, hint: textHint }
          ),
          new Promise<{ found: boolean }>((r) => setTimeout(() => r({ found: false }), 1800)),
        ]);

        if (clickResult && clickResult.found) {
          // If the user/agent clicked "UPI" inside a payment gateway frame, automatically click "Generate QR" if it appears right after
          if (/^upi$/i.test((clickResult as any).text || '') || /\bupi\b/i.test(trimmed)) {
            await new Promise((r) => setTimeout(r, 900));
            await frame
              .evaluate(() => {
                const genBtn = Array.from(document.querySelectorAll('button, [role="button"], div, span')).find(
                  (el) =>
                    el.children.length === 0 &&
                    /^(generate qr|generate qr code|show qr|scan\s*&\s*pay)$/i.test((el.textContent || '').replace(/\s+/g, ' ').trim())
                ) as HTMLElement | undefined;
                if (genBtn) genBtn.click();
              })
              .catch(() => {});
          }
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
   * Atomic 1-step helper that switches or enters a 10-digit phone number on login/OTP modals (such as Blinkit, Zepto, Swiggy).
   * If an OTP verification modal is currently open (hiding the phone input), it automatically clicks the modal Back/Change button,
   * waits for the phone input to mount, fills the 10-digit phone number, and clicks Continue/Next to request the OTP in one step.
   */
  public async pivotPhoneNumberOnLoginModal(rawPhone: string): Promise<string | null> {
    if (!this.isOpen() || !this.page || this.page.isClosed()) return null;
    const cleanDigits = rawPhone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanDigits)) return null;

    const page = this.page;
    try {
      const inspectAndMaybeGoBack = await page.evaluate(() => {
        const isVisible = (el: Element): boolean => {
          const htmlEl = el as HTMLElement;
          const r = htmlEl.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) return false;
          const s = window.getComputedStyle(htmlEl);
          return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity || '1') > 0.05;
        };

        const fireClick = (el: HTMLElement) => {
          const target =
            el.tagName.toLowerCase() === 'svg' || el.tagName.toLowerCase() === 'path'
              ? (el.closest('button, [role="button"], a, div, span') as HTMLElement) || el
              : el;
          const r = target.getBoundingClientRect();
          const opts = {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: r.left + r.width / 2,
            clientY: r.top + r.height / 2,
          };
          try {
            target.dispatchEvent(new PointerEvent('pointerdown', opts));
            target.dispatchEvent(new MouseEvent('mousedown', opts));
            target.dispatchEvent(new PointerEvent('pointerup', opts));
            target.dispatchEvent(new MouseEvent('mouseup', opts));
          } catch {}
          if (typeof target.click === 'function') target.click();
          else target.dispatchEvent(new MouseEvent('click', opts));
        };

        const visibleInputs = Array.from(document.querySelectorAll('input')).filter(isVisible) as HTMLInputElement[];
        const phoneInput = visibleInputs.find((inp) => {
          const maxL = inp.maxLength;
          if (maxL === 1) return false;
          const attrs = `${inp.type || ''} ${inp.placeholder || ''} ${inp.name || ''} ${inp.id || ''} ${inp.getAttribute('aria-label') || ''}`.toLowerCase();
          return (
            inp.type === 'tel' ||
            /mobile|phone|number|login|contact/i.test(attrs) ||
            (maxL >= 10 && maxL <= 15)
          );
        });

        if (phoneInput) {
          return { state: 'phone_input_ready' };
        }

        const singleDigitBoxes = visibleInputs.filter((inp) => inp.maxLength === 1);
        const bodyText = (document.body?.innerText || '').toLowerCase();
        const isOnOtpModal =
          singleDigitBoxes.length >= 4 ||
          bodyText.includes('otp verification') ||
          bodyText.includes('verification code') ||
          bodyText.includes('enter otp');

        if (!isOnOtpModal) {
          return { state: 'not_on_login_modal' };
        }

        // Strategy 1: Explicit Back / Change / Edit element
        const backSelectors = [
          '[class*="Back" i]',
          '[class*="back" i]',
          '[aria-label*="back" i]',
          '[data-testid*="back" i]',
          '[title*="back" i]',
        ];
        for (const sel of backSelectors) {
          const candidates = Array.from(document.querySelectorAll(sel)).filter((el) => {
            if (!isVisible(el)) return false;
            const r = el.getBoundingClientRect();
            return r.width >= 8 && r.width <= 140 && r.height >= 8 && r.height <= 90;
          }) as HTMLElement[];
          if (candidates.length > 0) {
            fireClick(candidates[0]);
            return { state: 'clicked_back_from_otp' };
          }
        }

        // Strategy 2: Text links ("Change", "Edit", "Back")
        const allEls = Array.from(document.querySelectorAll('button, a, span, div')).filter(isVisible) as HTMLElement[];
        const changeLink = allEls.find((el) => {
          if (el.children.length > 1) return false;
          const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
          return /^(change|change number|edit|back)$/i.test(t);
        });
        if (changeLink) {
          fireClick(changeLink);
          return { state: 'clicked_back_from_otp' };
        }

        // Strategy 3: Clickable icon/arrow in the modal header near "OTP Verification"
        const headerEl = allEls.find((el) =>
          el.children.length <= 2 && /^(otp verification|verify otp|enter otp)$/i.test((el.innerText || '').replace(/\s+/g, ' ').trim())
        );
        if (headerEl) {
          const hr = headerEl.getBoundingClientRect();
          const iconCandidate = allEls.find((el) => {
            if (el === headerEl || el.contains(headerEl)) return false;
            const r = el.getBoundingClientRect();
            if (r.width < 8 || r.width > 80 || r.height < 8 || r.height > 80) return false;
            const nearHeaderRow = Math.abs(r.top - hr.top) < 60 && r.left <= hr.left + 40;
            const style = window.getComputedStyle(el);
            return nearHeaderRow && (style.cursor === 'pointer' || el.tagName === 'BUTTON' || Boolean(el.querySelector('svg, i, img')));
          });
          if (iconCandidate) {
            fireClick(iconCandidate);
            return { state: 'clicked_back_from_otp' };
          }
        }

        return { state: 'otp_modal_no_back_found' };
      });

      if (inspectAndMaybeGoBack.state === 'not_on_login_modal') {
        return null;
      }

      if (inspectAndMaybeGoBack.state === 'clicked_back_from_otp') {
        for (let i = 0; i < 8; i++) {
          await new Promise((r) => setTimeout(r, 120));
          const hasPhoneNow = await page
            .evaluate(() => {
              const inputs = Array.from(document.querySelectorAll('input')).filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 20 && r.height > 10 && (el as HTMLInputElement).maxLength !== 1;
              });
              return inputs.length > 0;
            })
            .catch(() => false);
          if (hasPhoneNow) break;
        }
      }

      const fillAndSubmitResult = await page.evaluate((phoneVal: string) => {
        const isVisible = (el: Element): boolean => {
          const htmlEl = el as HTMLElement;
          const r = htmlEl.getBoundingClientRect();
          if (r.width < 10 || r.height < 10) return false;
          const s = window.getComputedStyle(htmlEl);
          return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity || '1') > 0.05;
        };

        const visibleInputs = Array.from(document.querySelectorAll('input')).filter(isVisible) as HTMLInputElement[];
        const phoneInput =
          visibleInputs.find((inp) => {
            if (inp.maxLength === 1) return false;
            const attrs = `${inp.type || ''} ${inp.placeholder || ''} ${inp.name || ''} ${inp.id || ''} ${inp.getAttribute('aria-label') || ''}`.toLowerCase();
            return (
              inp.type === 'tel' ||
              /mobile|phone|number|login|contact/i.test(attrs) ||
              (inp.maxLength >= 10 && inp.maxLength <= 15)
            );
          }) || visibleInputs.find((inp) => inp.maxLength !== 1 && inp.type !== 'search');

        if (!phoneInput) return { typed: false, submitted: false };

        phoneInput.focus();
        phoneInput.click();
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(phoneInput, phoneVal);
        } else {
          phoneInput.value = phoneVal;
        }
        phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
        phoneInput.dispatchEvent(new Event('change', { bubbles: true }));
        phoneInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: phoneVal.slice(-1) }));

        return { typed: true };
      }, cleanDigits);

      if (!fillAndSubmitResult.typed) {
        return null;
      }

      await new Promise((r) => setTimeout(r, 220));
      const clickedContinue = await page
        .evaluate(() => {
          const isVisible = (el: Element): boolean => {
            const htmlEl = el as HTMLElement;
            const r = htmlEl.getBoundingClientRect();
            if (r.width < 20 || r.height < 15) return false;
            const s = window.getComputedStyle(htmlEl);
            return s.display !== 'none' && s.visibility !== 'hidden';
          };
          const buttons = Array.from(document.querySelectorAll('button, [role="button"], div, span')).filter(isVisible) as HTMLElement[];
          const submitBtn = buttons
            .filter((el) => {
              if (el.children.length > 2) return false;
              const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
              const isDisabled =
                (el as HTMLButtonElement).disabled ||
                el.getAttribute('disabled') !== null ||
                el.getAttribute('aria-disabled') === 'true';
              return !isDisabled && /^(continue|next|get otp|send otp|proceed|request otp)$/i.test(t);
            })
            .sort((a, b) => (a.tagName === 'BUTTON' ? -1 : b.tagName === 'BUTTON' ? 1 : a.children.length - b.children.length))[0];
          if (submitBtn) {
            submitBtn.click();
            return true;
          }
          return false;
        })
        .catch(() => false);

      if (clickedContinue) {
        await new Promise((r) => setTimeout(r, 650));
      }

      return `Switched phone number to ${cleanDigits}${
        inspectAndMaybeGoBack.state === 'clicked_back_from_otp' ? ' (navigated back from previous OTP modal)' : ''
      } and ${clickedContinue ? 'clicked Continue to request the new OTP' : 'filled the login input'}.`;
    } catch (err: any) {
      console.warn('[BrowserManager] pivotPhoneNumberOnLoginModal warning:', err?.message || err);
      return null;
    }
  }

  /**
   * High-speed text entry using direct React-compatible value setter + keyboard dispatch.
   * Automatically handles multi-box OTP inputs (4-6 single-digit inputs) and 1-step phone number pivots from OTP modals.
   */
  public async type(selector: string, text: string, pressEnter: boolean = false): Promise<string> {
    this.invalidateStateSummaryCache();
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

              const setSingleInputReactValue = (el: HTMLElement, value: string) => {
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
                  el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: value.slice(-1) || '0' }));
                  return true;
                } else if (el.isContentEditable) {
                  el.innerText = value;
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  return true;
                }
                return false;
              };

              // Check if val is a 4-6 digit OTP and there are multiple maxLength=1 OTP boxes visible
              const cleanVal = val.trim();
              if (/^\d{4,6}$/.test(cleanVal)) {
                const otpBoxes = Array.from(document.querySelectorAll('input'))
                  .filter((inp) => isVisible(inp) && (inp as HTMLInputElement).maxLength === 1) as HTMLInputElement[];
                if (otpBoxes.length >= cleanVal.length) {
                  for (let i = 0; i < cleanVal.length; i++) {
                    setSingleInputReactValue(otpBoxes[i], cleanVal[i]);
                  }
                  return true;
                }
              }

              const setReactValue = (el: HTMLElement, value: string) => {
                if (el.tagName.toLowerCase() === 'input' && (el as HTMLInputElement).maxLength === 1 && value.trim().length > 1) {
                  return false;
                }
                return setSingleInputReactValue(el, value);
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

    // Stage 1.5: If typing a 10-digit phone number while an OTP verification modal is open (hiding the phone input), auto-pivot in 1 step!
    if (!typedSuccessfully && /^[6-9]\d{9}$/.test(text.replace(/\D/g, '').slice(-10))) {
      const pivotRes = await this.pivotPhoneNumberOnLoginModal(text);
      if (pivotRes) {
        return pivotRes;
      }
    }

    // Stage 2: Click element first (mounts dynamic search input on SPAs like Blinkit) then fill active/first visible input
    if (!typedSuccessfully) {
      try {
        await this.click(trimmed).catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        typedSuccessfully = await page
          .evaluate((val: string) => {
            const setInput = (el: HTMLElement) => {
              if (el.tagName.toLowerCase() === 'input' && (el as HTMLInputElement).maxLength === 1 && val.trim().length > 1) {
                return false;
              }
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
              if (setInput(active)) return true;
            }
            const firstVis = Array.from(
              document.querySelectorAll(
                'input[type="search"], input[placeholder*="Search" i], input[type="text"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea'
              )
            ).find((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 10 && r.height > 10 && (el as HTMLInputElement).maxLength !== 1;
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
    this.invalidateStateSummaryCache();
    const page = await this.ensurePage();
    await page.keyboard.press(key);
    return `Pressed key: ${key}`;
  }

  public async getContent(selector?: string, maxLength: number = 4000): Promise<string> {
    const page = await this.ensurePage();
    let text = '';
    const rawFrames = this.getActiveFrames(page);
    // Prioritize embedded child frames (e.g. Zomato zpaykit / Razorpay payment widget) before main page content
    const frames = rawFrames.length > 1 ? [...rawFrames.slice(1), rawFrames[0]] : rawFrames;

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
          const isChildFrame = frame !== rawFrames[0];
          const frameText = await Promise.race([
            frame.evaluate(() => (document.body ? document.body.innerText || '' : '')),
            new Promise<string>((r) => setTimeout(() => r(''), 1800)),
          ]);
          if (frameText && frameText.trim()) {
            parts.push(isChildFrame ? `[Embedded Payment / Frame Content]:\n${frameText.trim()}` : frameText.trim());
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
      // Preserve both the top of the page (including embedded frames) AND the bottom of the page (where React Portal drawers like My Cart / Proceed To Pay live)
      const headLen = Math.floor(maxLength * 0.62);
      const tailLen = Math.max(300, maxLength - headLen);
      return (
        cleaned.slice(0, headLen) +
        `\n... [Truncated ${cleaned.length - headLen - tailLen} characters] ...\n` +
        cleaned.slice(-tailLen)
      );
    }
    return cleaned || '(No text content found on page)';
  }

  public async scroll(options: ScrollOptions = {}): Promise<string> {
    this.invalidateStateSummaryCache();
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

  /**
   * Instant DOM visual health snapshot (<50ms) to detect blank/error pages before invoking
   * the vision screenshot reviewer.
   */
  public async getVisualHealthSnapshot(): Promise<{
    url: string;
    title: string;
    textLen: number;
    paintedImgs: number;
    isChromeError: boolean;
    isLikelyBlank: boolean;
  }> {
    const page = await this.ensurePage();
    const url = page.url() || '';
    const isChromeError = url.toLowerCase().startsWith('chrome-error://');
    if (isChromeError) {
      return { url, title: '', textLen: 0, paintedImgs: 0, isChromeError: true, isLikelyBlank: true };
    }
    const snap = await Promise.race([
      page
        .evaluate(() => {
          const textLen = (document.body?.innerText || '').trim().length;
          const imgs = Array.from(document.querySelectorAll('img'));
          let paintedImgs = 0;
          for (const img of imgs) {
            const rect = img.getBoundingClientRect();
            if (img.complete && img.naturalWidth > 20 && rect.width > 20 && rect.height > 20 && rect.top < window.innerHeight + 200) {
              paintedImgs++;
            }
          }
          const hasCanvasOrSvg = Array.from(document.querySelectorAll('canvas, svg')).some((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 80 && r.height > 80;
          });
          return {
            title: document.title || '',
            textLen,
            paintedImgs,
            hasCanvasOrSvg,
          };
        })
        .catch(() => null),
      new Promise<null>((r) => setTimeout(() => r(null), 600)),
    ]);
    if (!snap) {
      return { url, title: '', textLen: 0, paintedImgs: 0, isChromeError: false, isLikelyBlank: false };
    }
    const isLikelyBlank = snap.textLen < 20 && snap.paintedImgs === 0 && !snap.hasCanvasOrSvg;
    return {
      url,
      title: snap.title,
      textLen: snap.textLen,
      paintedImgs: snap.paintedImgs,
      isChromeError: false,
      isLikelyBlank,
    };
  }

  /**
   * Waits briefly (capped to 2.5s by default) for SPA/Next.js pages to paint real visible content
   * and images before snapping a user-facing screenshot. Exits immediately if already painted.
   */
  public async waitForVisualReadiness(maxWaitMs: number = 2500): Promise<void> {
    const page = await this.ensurePage();
    const deadline = Date.now() + Math.max(400, Math.min(maxWaitMs, 3000));
    while (Date.now() < deadline) {
      const readiness = await Promise.race([
        page
          .evaluate(() => {
            const textLen = (document.body?.innerText || '').trim().length;
            const imgs = Array.from(document.querySelectorAll('img'));
            let paintedImgs = 0;
            for (const img of imgs) {
              const rect = img.getBoundingClientRect();
              if (img.complete && img.naturalWidth > 20 && rect.width > 20 && rect.height > 20 && rect.top < window.innerHeight + 200) {
                paintedImgs++;
              }
            }
            const hasCanvasOrSvg = Array.from(document.querySelectorAll('canvas, svg')).some((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 80 && r.height > 80;
            });
            return {
              readyState: document.readyState,
              textLen,
              paintedImgs,
              hasMeaningfulContent: textLen >= 60 || paintedImgs >= 2 || (textLen >= 20 && hasCanvasOrSvg),
            };
          })
          .catch(() => null),
        new Promise<null>((r) => setTimeout(() => r(null), 600)),
      ]);
      if (readiness && readiness.hasMeaningfulContent) {
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    await Promise.race([
      page.evaluate(() => document.fonts.ready).catch(() => {}),
      new Promise((r) => setTimeout(r, 400)),
    ]);
  }

  public async deliverScreenshotBuffer(buffer: Buffer): Promise<void> {
    if (!this.onScreenshotCallback) {
      throw new Error('Screenshot delivery is not configured.');
    }
    this.lastScreenshot = buffer;
    await this.onScreenshotCallback(buffer);
  }

  public async takeScreenshot(
    fullPage: boolean = false,
    selector?: string,
    notifyCallback: boolean = true,
    skipFontWait: boolean = false
  ): Promise<Buffer> {
    const page = await this.ensurePage();

    if (!skipFontWait) {
      await Promise.race([
        page.evaluate(() => document.fonts.ready).catch(() => {}),
        new Promise((r) => setTimeout(r, 600)),
      ]);
    }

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

        const maxFullHeight = this.viewportConfig.isMobile
          ? Math.max(900, Math.round(Math.min(dims.w, 600) * 3.5))
          : 3600;
        if (dims.w + dims.h > 9000 || dims.h > maxFullHeight) {
          rawShot = await page.screenshot({
            ...screenshotOptions,
            clip: {
              x: 0,
              y: 0,
              width: Math.min(dims.w, 1920),
              height: Math.min(dims.h, maxFullHeight),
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
      await this.deliverScreenshotBuffer(buffer);
    }

    return buffer;
  }

  public async evaluate(script: string): Promise<string> {
    this.invalidateStateSummaryCache();
    const page = await this.ensurePage();
    const rawFrames = this.getActiveFrames(page);
    const MAX_EVAL_RESULT_CHARS = 12000;
    const truncateEvalString = (str: string): string => {
      if (str.length <= MAX_EVAL_RESULT_CHARS) return str;
      return `${str.slice(0, MAX_EVAL_RESULT_CHARS)}\n...[truncated browser_eval output from ${str.length} chars to prevent token overflow]`;
    };
    const results: Array<{ frameUrl: string; value: any }> = [];

    for (const frame of rawFrames) {
      try {
        const res = await Promise.race([
          frame.evaluate((code: string) => {
            // Install idempotent :has-text(...) / :contains(...) polyfill on querySelector & querySelectorAll
            const w = window as any;
            if (!w.__windfaceHasTextPolyfilled) {
              w.__windfaceHasTextPolyfilled = true;
              const origDocQS = Document.prototype.querySelector;
              const origDocQSA = Document.prototype.querySelectorAll;
              const origElQS = Element.prototype.querySelector;
              const origElQSA = Element.prototype.querySelectorAll;

              const matchPseudoSelector = (root: Document | Element, sel: string, all: boolean): any => {
                if (typeof sel !== 'string' || (!sel.includes(':has-text(') && !sel.includes(':contains('))) {
                  return null;
                }
                const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
                const matched: Element[] = [];
                for (const part of parts) {
                  const m = part.match(/^(.*?):(?:has-text|contains)\(\s*(['"]?)(.*?)\2\s*\)(.*)$/i);
                  if (!m) {
                    try {
                      const nativeList = Array.from(
                        root instanceof Document ? origDocQSA.call(root, part) : origElQSA.call(root, part)
                      );
                      for (const el of nativeList) {
                        if (!matched.includes(el)) matched.push(el);
                      }
                    } catch {}
                    continue;
                  }
                  const baseSel = (m[1] || '*').trim() || '*';
                  const needle = (m[3] || '').trim().toLowerCase();
                  try {
                    const candidates = Array.from(
                      root instanceof Document ? origDocQSA.call(root, baseSel) : origElQSA.call(root, baseSel)
                    );
                    for (const el of candidates) {
                      const txt = ((el as HTMLElement).innerText || el.textContent || '')
                        .replace(/\s+/g, ' ')
                        .trim()
                        .toLowerCase();
                      if (needle && txt.includes(needle) && !matched.includes(el)) {
                        matched.push(el);
                      }
                    }
                  } catch {}
                }
                return all ? matched : (matched[0] || null);
              };

              Document.prototype.querySelector = function (sel: string): any {
                const custom = matchPseudoSelector(this, sel, false);
                if (custom !== null || (typeof sel === 'string' && (sel.includes(':has-text(') || sel.includes(':contains(')))) {
                  return custom;
                }
                return origDocQS.call(this, sel);
              };
              Document.prototype.querySelectorAll = function (sel: string): any {
                const custom = matchPseudoSelector(this, sel, true);
                if (custom !== null) return custom;
                return origDocQSA.call(this, sel);
              };
              Element.prototype.querySelector = function (sel: string): any {
                const custom = matchPseudoSelector(this, sel, false);
                if (custom !== null || (typeof sel === 'string' && (sel.includes(':has-text(') || sel.includes(':contains(')))) {
                  return custom;
                }
                return origElQS.call(this, sel);
              };
              Element.prototype.querySelectorAll = function (sel: string): any {
                const custom = matchPseudoSelector(this, sel, true);
                if (custom !== null) return custom;
                return origElQSA.call(this, sel);
              };
            }

            try {
              return (0, eval)(code);
            } catch (e: any) {
              // If the caller passed a function body with 'return ...', wrap in an IIFE
              try {
                return new Function(code)();
              } catch {
                throw e;
              }
            }
          }, script),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('browser_eval timed out after 6s')), 6000)
          ),
        ]);
        if (res !== undefined && res !== null && res !== false && res !== '' && JSON.stringify(res) !== '[]') {
          results.push({ frameUrl: frame.url() || 'main', value: res });
        }
      } catch (err: any) {
        if (frame === rawFrames[0] && rawFrames.length === 1) {
          throw err;
        }
      }
    }

    if (results.length === 0) return 'undefined';
    if (results.length === 1) {
      const val = results[0].value;
      const serialized = typeof val === 'string' ? val : (JSON.stringify(val, null, 2) ?? 'undefined');
      return truncateEvalString(serialized);
    }
    return truncateEvalString(JSON.stringify(results, null, 2));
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

      // Adaptive settle between batched steps (short for clicks/typing/scrolls, slightly longer after navigate)
      const isLastStep = i === steps.length - 1;
      const settleMs = step.action === 'navigate' ? 220 : isLastStep ? 120 : 140;
      if (step.action !== 'wait') {
        await new Promise((r) => setTimeout(r, settleMs));
      }

      const liveUrlLower = this.getCurrentUrl().toLowerCase();
      const likelyPaymentUrl =
        /checkout|payment|pay|cart|zpaykit|razorpay|juspay|payu|easebuzz|upi|bkgpaymentoptions/i.test(liveUrlLower);
      if (stopOnQrFound && likelyPaymentUrl && step.action !== 'extract_qr' && step.action !== 'navigate') {
        const quickQr = await this.tryFastScanUpiUri();
        if (quickQr) {
          const fullQrResult = await this.extractQrCode();
          logs.push(`🎯 Auto-detected UPI QR after ${stepLabel}:\n${fullQrResult}`);
          return logs.join('\n');
        }
      }
    }

    const stateSummary = await this.getStateSummary(2200);
    return `${logs.join('\n')}\n\n${stateSummary}`;
  }

  /**
   * Autonomous Checkout & Payment QR Poller:
   * Automatically progresses from Cart / Checkout / Payment Gateway Iframe (zpaykit, Razorpay, PayU, Juspay, IRCTC),
   * recovers broken payment iframes via reload + Proceed to Pay, selects UPI / QR Code option
   * (defaulting to Razorpay on IRCTC Multiple Payment Service),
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
      // 1. Fast DOM/frame check if a QR code or upi://pay link is ALREADY visible in any frame
      const existingResult = await this.extractQrCode(undefined, true);
      if (existingResult.includes('Successfully extracted UPI payment link')) {
        return actionNotes.length > 0
          ? `Checkout actions performed: ${actionNotes.join(' -> ')}\n\n${existingResult}`
          : existingResult;
      }

      // 2. Inspect payment iframes first, then main page to progress Cart -> Checkout -> UPI -> Generate QR
      const rawFrames = this.getActiveFrames(page);
      const frames = rawFrames.length > 1 ? [...rawFrames.slice(1), rawFrames[0]] : rawFrames;
      let clickedSomething = false;
      let clickedGenerateQr = false;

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

              // Special fast-path for IRCTC Payment Options screen (irctc.co.in/nget/payment/bkgPaymentOptions)
              // Default to Multiple Payment Service -> Razorpay (or Paytm/BHIM UPI fallback) and click Pay & Book ONCE.
              if (/irctc\.co\.in/i.test(window.location.hostname) && /bkgPaymentOptions/i.test(window.location.href)) {
                const w = window as any;
                if (w.__irctcPayAndBookSubmitted) {
                  return null;
                }
                const allNodes = Array.from(document.querySelectorAll('div, li, span, label, a, p-radiobutton')).filter(isVisible) as HTMLElement[];

                // Step A: Look for Razorpay option box; if not visible yet, open "Multiple Payment Service" tab first
                const findGatewayRadio = (regex: RegExp): HTMLElement | null => {
                  for (const node of allNodes) {
                    const txt = (node.innerText || node.textContent || '').replace(/\s+/g, ' ').trim();
                    if (regex.test(txt) && txt.length < 180) {
                      const container = (node.closest('.bank-type, .col-xs-12, .ng-star-inserted, li, label, div') || node) as HTMLElement;
                      const radioBox = container.querySelector('.ui-radiobutton-box, input[type="radio"]') as HTMLElement | null;
                      if (radioBox && isVisible(radioBox)) return radioBox;
                      if (node.classList.contains('bank-type') || node.tagName === 'LABEL') return node;
                    }
                  }
                  return null;
                };

                let targetRadio = findGatewayRadio(/\brazorpay\b/i);
                if (!targetRadio && !w.__irctcOpenedMpsTab) {
                  const mpsTab = allNodes.find((el) =>
                    /multiple\s+payment\s+service/i.test((el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim())
                  );
                  if (mpsTab) {
                    w.__irctcOpenedMpsTab = true;
                    mpsTab.scrollIntoView({ block: 'center', behavior: 'instant' });
                    mpsTab.click();
                    return 'Selected IRCTC "Multiple Payment Service" tab';
                  }
                }

                if (!targetRadio) {
                  targetRadio = findGatewayRadio(/\b(?:paytm|phonepe|bhim)\b/i);
                }

                if (targetRadio && !w.__irctcGatewaySelected) {
                  w.__irctcGatewaySelected = true;
                  targetRadio.scrollIntoView({ block: 'center', behavior: 'instant' });
                  targetRadio.click();
                  const parentRow = targetRadio.closest('.bank-type, label, div') as HTMLElement | null;
                  if (parentRow && parentRow !== targetRadio) {
                    parentRow.click();
                  }
                  return 'Selected IRCTC payment gateway (Razorpay default)';
                }

                const payAndBookBtn = Array.from(document.querySelectorAll('button.btn-primary, button')).find((btn) => {
                  if (!isVisible(btn)) return false;
                  const t = ((btn as HTMLElement).innerText || btn.textContent || '').replace(/\s+/g, ' ').trim();
                  return /^pay\s*&\s*book$/i.test(t) && !(btn as HTMLButtonElement).disabled;
                }) as HTMLElement | undefined;

                if (payAndBookBtn && w.__irctcGatewaySelected && !w.__irctcPayAndBookSubmitted) {
                  w.__irctcPayAndBookSubmitted = true;
                  payAndBookBtn.scrollIntoView({ block: 'center', behavior: 'instant' });
                  payAndBookBtn.click();
                  return 'GEN_QR:Clicked IRCTC "Pay & Book" (single-submit guard active)';
                }
              }

              const candidates = Array.from(
                document.querySelectorAll('button, a, [role="button"], [role="radio"], [role="tab"], h3, h4, h5, label, div, span, li, section')
              ).filter(isVisible) as HTMLElement[];

              // Priority 1: Exact "Generate QR", "Generate QR code", "Show QR", "Scan & Pay", "UPI QR", "Pay via QR" button
              // Sort <button> and innermost elements (children.length === 0) first so we click the actual button, not an outer wrapper div!
              const genQrMatches = candidates
                .filter((el) => {
                  if (el.getAttribute('data-agent-clicked') === 'true') return false;
                  const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                  return /^(generate qr|generate qr code|show qr|scan\s*&\s*pay|scan qr|upi qr|view qr|click to show qr|pay via qr|generate upi qr)$/i.test(txt);
                })
                .sort((a, b) => (a.tagName === 'BUTTON' ? -1 : b.tagName === 'BUTTON' ? 1 : a.children.length - b.children.length));

              if (genQrMatches.length > 0) {
                for (const m of genQrMatches) m.setAttribute('data-agent-clicked', 'true');
                const target = genQrMatches[0];
                target.scrollIntoView({ block: 'center', behavior: 'instant' });
                target.click();
                return `GEN_QR:Clicked "${(target.innerText || 'Generate QR').replace(/\s+/g, ' ').trim().slice(0, 35)}"`;
              }

              // Priority 2: Select "UPI" / "Pay via UPI" section in payment gateway (e.g. Zomato zpaykit, Razorpay)
              // Never click UPI if the UPI accordion is already expanded (e.g. "Scan QR to pay" or "Use any UPI app" is visible)
              const bodyTxt = (document.body?.innerText || '').toLowerCase();
              const isUpiExpanded =
                bodyTxt.includes('scan qr to pay') ||
                bodyTxt.includes('use any upi app') ||
                bodyTxt.includes('generate qr') ||
                bodyTxt.includes('show qr');

              if (!isUpiExpanded) {
                const upiMatches = candidates
                  .filter((el) => {
                    if (el.getAttribute('data-agent-clicked') === 'true') return false;
                    const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                    return /^(upi|pay via upi|upi \/ qr|bhim upi|pay by any upi app|upi qr code)$/i.test(txt);
                  })
                  .sort((a, b) => a.children.length - b.children.length);

                if (upiMatches.length > 0) {
                  // Mark ALL nested UPI wrapper/heading elements as clicked so subsequent ticks never collapse the accordion!
                  for (const m of upiMatches) m.setAttribute('data-agent-clicked', 'true');
                  const target = upiMatches[0];
                  target.scrollIntoView({ block: 'center', behavior: 'instant' });
                  target.click();
                  return `Selected "${(target.innerText || 'UPI').replace(/\s+/g, ' ').trim().slice(0, 35)}"`;
                }
              }

              // Priority 3: Enabled "Proceed to Pay" / "Proceed" / "Pay Now" button (sorted innermost first)
              const proceedMatches = candidates
                .filter((el) => {
                  if (el.getAttribute('data-agent-clicked') === 'true') return false;
                  if (el.children.length > 4) return false;
                  const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                  const isDisabled =
                    (el as HTMLButtonElement).disabled ||
                    el.getAttribute('disabled') !== null ||
                    el.getAttribute('aria-disabled') === 'true' ||
                    window.getComputedStyle(el).cursor === 'not-allowed';
                  return (
                    !isDisabled &&
                    /^(proceed to pay|proceed|pay now|pay ₹.*|select address to proceed|add address to proceed)$/i.test(txt)
                  );
                })
                .sort((a, b) => a.children.length - b.children.length);

              if (proceedMatches.length > 0) {
                for (const m of proceedMatches) m.setAttribute('data-agent-clicked', 'true');
                const target = proceedMatches[0];
                target.scrollIntoView({ block: 'center', behavior: 'instant' });
                target.click();
                return `Clicked "${(target.innerText || 'Proceed to Pay').replace(/\s+/g, ' ').trim().slice(0, 35)}"`;
              }

              // Priority 4: If on main store page and Cart drawer isn't open yet, click Cart button
              if (window === window.top && !window.location.href.includes('/checkout') && !bodyTxt.includes('my cart')) {
                const cartBtn = (
                  document.querySelector('div[class*="CartButton__Button"]') ||
                  document.querySelector('[data-testid*="cart"]') ||
                  document.querySelector('div[class*="CartButton__Container"]')
                ) as HTMLElement | null;
                if (cartBtn && isVisible(cartBtn)) {
                  cartBtn.click();
                  return 'Opened Cart drawer';
                }
              }

              return null;
            }),
            new Promise<string | null>((r) => setTimeout(() => r(null), 1200)),
          ]);

          if (stepAction) {
            const cleanAction = stepAction.replace(/^GEN_QR:/, '');
            if (!actionNotes.includes(cleanAction)) {
              actionNotes.push(cleanAction);
            }
            clickedSomething = true;
            if (stepAction.startsWith('GEN_QR:')) {
              clickedGenerateQr = true;
            }
            break;
          }
        } catch {}
      }

      // If we just clicked "Generate QR" or "Pay & Book", wait ~2s for Razorpay / zpaykit / PayU to load QR
      await new Promise((r) => setTimeout(r, clickedGenerateQr ? 2000 : clickedSomething ? 1000 : 600));
    }

    // Final full extraction attempt after polling loop
    const finalAttempt = await this.extractQrCode(undefined, false);
    if (finalAttempt.includes('Successfully extracted UPI payment link')) {
      return actionNotes.length > 0
        ? `Checkout actions performed: ${actionNotes.join(' -> ')}\n\n${finalAttempt}`
        : finalAttempt;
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

      // 2. Add a 24px white quiet-zone border (essential for Zomato zpaykit 512x512 base64 QR codes which have 0px border!)
      const upscaleAndDecode = (
        srcX: number,
        srcY: number,
        srcW: number,
        srcH: number,
        scale: number
      ): string | null => {
        const pad = 24;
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

      if (width <= 850 && height <= 850) {
        const padded1x = upscaleAndDecode(0, 0, width, height, 1);
        if (padded1x) return padded1x;
        if (width <= 550 && height <= 550) {
          const padded2x = upscaleAndDecode(0, 0, width, height, 2);
          if (padded2x) return padded2x;
        }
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

  public async extractQrCode(selector?: string, fastDomOnly: boolean = false): Promise<string> {
    const page = await this.ensurePage();
    let decodedUri: string | null = null;
    let decodedSource = '';

    // 1. Scan visible DOM elements, React Fiber props, Canvas, and native BarcodeDetector across all frames (child payment frames first)
    const rawFrames = this.getActiveFrames(page);
    const frames = rawFrames.length > 1 ? [...rawFrames.slice(1), rawFrames[0]] : rawFrames;

    for (const frame of frames) {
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
          const isPaymentContext = /checkout|zpaykit|zomato|razorpay|payu|juspay|cashfree|phonepe|paytm/i.test(window.location.href);

          const mediaEls = Array.from(document.querySelectorAll('canvas, img'));
          for (const el of mediaEls) {
            const rect = el.getBoundingClientRect();
            const isDataPng = el.tagName.toLowerCase() === 'img' && ((el as HTMLImageElement).src || '').startsWith('data:image/png;base64,');
            if (!isDataPng && (!isVisible(el) || rect.width < 45 || rect.height < 45)) continue;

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
                const clsStr = typeof imgEl.className === 'string' ? imgEl.className : (imgEl.getAttribute('class') || '');
                const ratio = rect.width / Math.max(1, rect.height);
                const looksLikeQr =
                  src.startsWith('data:image/') ||
                  /qr|upi|scan|barcode/i.test(src + ' ' + (imgEl.alt || '') + ' ' + clsStr) ||
                  (isPaymentContext && ratio >= 0.75 && ratio <= 1.33 && rect.width >= 60 && rect.width <= 550);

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

    // 2. Capture viewport PNG and decode with jsQR (skipped during fastDomOnly polling ticks)
    let viewportPngBuffer: Buffer | null = null;
    if (!decodedUri && !fastDomOnly) {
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
    if (!decodedUri && !fastDomOnly && this.desktop && viewportPngBuffer && viewportPngBuffer.length > 0) {
      try {
        const tempPath = `/tmp/qr_${Date.now()}.png`;
        try {
          await (this.desktop.files as any).write(tempPath, viewportPngBuffer);
        } catch {
          const b64 = viewportPngBuffer.toString('base64');
          await this.desktop.commands.run(`echo "${b64}" | base64 -d > ${tempPath}`);
        }

        const pyScript = `import sys
try:
    import cv2
except Exception:
    sys.exit(0)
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
      // Run title, content, and interactive selector scans in parallel over CDP!
      let [title, content, interactiveElements] = await Promise.all([
        this.page.title().catch(() => ''),
        this.getContent(undefined, maxLength).catch(() => '(Unable to extract page text)'),
        this.getInteractiveElementsSummary(30).catch(() => ''),
      ]);

      const lowerTitle = String(title || '').toLowerCase();
      const lowerContent = String(content || '').toLowerCase();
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
          [title, content, interactiveElements] = await Promise.all([
            this.page.title().catch(() => ''),
            this.getContent(undefined, maxLength).catch(() => content),
            this.getInteractiveElementsSummary(30).catch(() => interactiveElements),
          ]);
        }
      }

      // Throttle non-blocking origin state capture (max once every 15s per origin) so it never slows down step turns
      const originNow = (() => {
        try {
          return new URL(url).origin;
        } catch {
          return '';
        }
      })();
      if (
        originNow &&
        (originNow !== this.lastOriginCaptureOrigin || Date.now() - this.lastOriginCaptureAt > 15_000)
      ) {
        this.lastOriginCaptureOrigin = originNow;
        this.lastOriginCaptureAt = Date.now();
        void this.captureLivePageOriginState(this.page).catch(() => {});
      }

      this.cachedPageUrl = url || '';
      this.cachedPageTitle = title || '';
      this.cachedPageSnippet = (content || '').slice(0, 1200);
      const interactiveSection = interactiveElements
        ? `\n- Interactive Elements (Use these exact selectors with browser_click / browser_type / browser_batch_actions):\n${interactiveElements}`
        : '';

      const formatted = `[Current Browser Page State]:
- URL: ${url}
- Title: "${title}"${interactiveSection}
- Visible Content Preview:
${content}`;
      this.lastStateSummaryCache = { text: formatted, url: url || '', capturedAt: Date.now() };
      return formatted;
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

  public getCurrentUrl(): string {
    try {
      if (this.page && !this.page.isClosed()) {
        return String(this.page.url() || '');
      }
    } catch {}
    return this.cachedPageUrl || '';
  }

  /**
   * Synchronous, zero-lock snapshot of the active browser page state for mid-task parallel Q&A.
   * Never triggers a CDP roundtrip so the running agent task experiences zero slowdown.
   */
  public getCachedPageMeta(): { isOpen: boolean; url: string; title: string; snippet: string } {
    return {
      isOpen: this.isOpen(),
      url: this.getCurrentUrl() || this.cachedPageUrl || '',
      title: this.cachedPageTitle || '',
      snippet: this.cachedPageSnippet || '',
    };
  }

  private async resolveActiveCdpPage(): Promise<any | null> {
    if (this.page && !this.page.isClosed()) {
      return this.page;
    }
    if (this.browser && typeof this.browser.pages === 'function') {
      try {
        const pages = (await this.browser.pages()).filter((p: any) => !p.isClosed());
        if (pages.length > 0) {
          this.page = pages[pages.length - 1];
          return this.page;
        }
      } catch {}
    }
    return null;
  }

  private async getAllCookiesViaCdp(): Promise<any[]> {
    const activePage = await this.resolveActiveCdpPage();
    if (!activePage) return [];
    try {
      if (typeof activePage.createCDPSession === 'function') {
        const client = await activePage.createCDPSession();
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
    if (!cookies.length) return;
    const activePage = await this.resolveActiveCdpPage();
    if (!activePage) return;
    try {
      if (typeof activePage.createCDPSession === 'function') {
        const client = await activePage.createCDPSession();
        await client.send('Network.setCookies', { cookies });
        await client.detach().catch(() => {});
      } else if (this.context && typeof this.context.addCookies === 'function') {
        await this.context.addCookies(cookies);
      }
    } catch {}
  }

  private async captureLivePageOriginState(p: any): Promise<{
    origin: string;
    localStorage: Array<{ name: string; value: string }>;
    sessionStorage: Array<{ name: string; value: string }>;
  } | null> {
    if (!p || p.isClosed()) return null;
    const pUrl = String(p.url() || '');
    if (!pUrl.startsWith('http://') && !pUrl.startsWith('https://')) return null;

    this.patchEvaluateForTsx(p);

    try {
      const liveOriginState = await Promise.race([
        p.evaluate(() => {
          const ls: Array<{ name: string; value: string }> = [];
          const ss: Array<{ name: string; value: string }> = [];
          let detectedName = '';
          let detectedPhone = '';
          let detectedEmail = '';
          let detectedLoggedIn = false;

          try {
            const host = window.location.hostname.toLowerCase();
            if (host.includes('flipkart.com')) {
              const isLi = window.localStorage.getItem('isLoggedIn') === 'true';
              if (isLi) {
                detectedLoggedIn = true;
                const headerEls = Array.from(
                  document.querySelectorAll('header a, header span, a[title], ._1jKL3b, ._2sKwjB, .H6-NpN')
                ) as HTMLElement[];
                const ignoreWords = new Set([
                  'login',
                  'sign in',
                  'signup',
                  'sign up',
                  'cart',
                  'become a seller',
                  'seller',
                  'more',
                  'explore',
                  'plus',
                  'flipkart',
                  'flipkart plus',
                  'flipkart plus zone',
                  'supercoin zone',
                  'search',
                  'menu',
                  'minutes',
                  'grocery',
                  'mobiles',
                  'fashion',
                  'electronics',
                  'appliances',
                  'travel',
                  'orders',
                  'my profile',
                  'wishlist',
                  'rewards',
                  'gift cards',
                  'notifications',
                  'notification preferences',
                  'customer care',
                  'advertise',
                  'download app',
                  'coupons',
                  'logout',
                  'account',
                ]);
                for (const el of headerEls) {
                  const rect = el.getBoundingClientRect();
                  if (rect.top < 0 || rect.top > 100 || rect.width === 0) continue;
                  const txt = (el.getAttribute('title') || el.textContent || '').trim();
                  if (
                    txt.length >= 2 &&
                    txt.length <= 24 &&
                    /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?$/.test(txt) &&
                    !ignoreWords.has(txt.toLowerCase())
                  ) {
                    detectedName = txt;
                    break;
                  }
                }
              }
            } else if (host.includes('amazon.')) {
              const navEl = document.getElementById('nav-link-accountList-nav-line-1');
              const navTxt = (navEl?.textContent || '').trim();
              const m = navTxt.match(/^Hello,\s*(.+)$/i);
              if (m && m[1] && !/sign\s*in/i.test(m[1])) {
                detectedName = m[1].trim();
                detectedLoggedIn = true;
              }
            }
          } catch {}

          // Only extract supplementary name/phone from __INITIAL_STATE__ if the page is genuinely logged in
          if (detectedLoggedIn) {
            try {
              const initState = (window as any).__INITIAL_STATE__ || (window as any).__PRELOADED_STATE__ || (window as any).__NEXT_DATA__;
              if (initState && typeof initState === 'object') {
                const rawJson = JSON.stringify(initState).slice(0, 80000);
                if (!detectedName) {
                  const fnMatch = rawJson.match(/"(?:firstName|accountHolderName|userName|fullName|customerName)"\s*:\s*"([A-Za-z][A-Za-z\s]{1,28})"/);
                  if (fnMatch && fnMatch[1]) {
                    const candidate = fnMatch[1].trim();
                    if (!/^(guest|user|login|sign in|flipkart|customer|anonymous|null)$/i.test(candidate)) {
                      detectedName = candidate;
                    }
                  }
                }
                if (!detectedPhone) {
                  const phMatch = rawJson.match(/"(?:mobileNumber|phoneNumber|phone|mobile|contactNumber)"\s*:\s*"?(?:\+?91[\s-]?)?([6-9]\d{9})"?/);
                  if (phMatch && phMatch[1]) {
                    detectedPhone = phMatch[1];
                  }
                }
              }
            } catch {}
          }

          try {
            if (detectedLoggedIn) {
              let prevProf: any = {};
              try {
                const rawPrev = window.localStorage.getItem('__windface_profile__');
                if (rawPrev) prevProf = JSON.parse(rawPrev) || {};
              } catch {}
              const mergedProf = {
                name: detectedName || prevProf.name || undefined,
                phone: detectedPhone || prevProf.phone || undefined,
                email: detectedEmail || prevProf.email || undefined,
                isLoggedIn: true,
              };
              window.localStorage.setItem('__windface_profile__', JSON.stringify(mergedProf));
            } else {
              window.localStorage.removeItem('__windface_profile__');
            }
          } catch {}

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
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1300)),
      ]);

      if (liveOriginState && liveOriginState.origin) {
        const hasLiveAuth = inspectOriginAuthStorage(
          liveOriginState.localStorage,
          liveOriginState.sessionStorage
        ).isAuthenticated;
        if (!isDomainRevoked(liveOriginState.origin) || hasLiveAuth) {
          this.capturedOriginsCache.set(liveOriginState.origin, {
            localStorage: liveOriginState.localStorage,
            sessionStorage: liveOriginState.sessionStorage,
          });
          return liveOriginState;
        }
      }
    } catch {}
    return null;
  }

  public async getSavedWebsiteLogins(): Promise<{
    updatedAt: string;
    cookies: any[];
    origins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }>;
  }> {
    let checkpointCookies: any[] = [];
    const origins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }> = {};
    let updatedAt = new Date().toISOString();

    // 1. Seed from host backup first so previously captured origins are never lost
    const hostBackup = getHostBrowserCheckpoint();
    if (hostBackup) {
      if (Array.isArray(hostBackup.cookies)) checkpointCookies = [...hostBackup.cookies];
      if (hostBackup.origins && typeof hostBackup.origins === 'object') {
        for (const [k, v] of Object.entries(hostBackup.origins)) {
          if (!isDomainRevoked(k)) origins[k] = v;
        }
      }
      if (hostBackup.updatedAt) updatedAt = hostBackup.updatedAt;
    }

    // 2. Overlay VM checkpoint file if available
    if (this.desktop) {
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 2500 }
        );
        if (raw.stdout && raw.stdout.trim().startsWith('{')) {
          const parsed = JSON.parse(raw.stdout.trim());
          if (Array.isArray(parsed?.cookies) && parsed.cookies.length > 0) {
            checkpointCookies = parsed.cookies;
          }
          if (parsed?.origins && typeof parsed.origins === 'object') {
            for (const [k, v] of Object.entries(parsed.origins)) {
              if (!isDomainRevoked(k)) origins[k] = v as any;
            }
          }
          if (parsed?.updatedAt) updatedAt = parsed.updatedAt;
        }
      } catch {}
    }

    // 3. Overlay in-memory captured origins from recent tab navigations
    for (const [originKey, originData] of this.capturedOriginsCache.entries()) {
      if (!isDomainRevoked(originKey)) {
        origins[originKey] = originData;
      }
    }

    // 4. Connect to live Chrome if running and inspect real-time cookies & open tabs
    if (this.desktop && !this.isOpen()) {
      try {
        const netCheck = await this.desktop.commands.run('ss -tlpn | grep 9222 || true', { timeoutMs: 2000 }).catch(() => ({ stdout: '' }));
        if (netCheck.stdout.includes('9222')) {
          this.browser = await this.connectSandboxChrome().catch(() => null);
        }
      } catch {}
    }

    let finalCookies = [...checkpointCookies];

    if (this.isOpen()) {
      try {
        const liveCookies = await this.getAllCookiesViaCdp();
        let pages: any[] = [];
        if (typeof this.browser?.pages === 'function') {
          pages = (await this.browser.pages()).filter((p: any) => !p.isClosed());
        } else if (this.context) {
          pages = this.context.pages().filter((p: any) => !p.isClosed());
        }

        const openDomains = new Set<string>();
        for (const p of pages) {
          const base = normalizeBaseDomain(String(p.url() || ''));
          if (base) openDomains.add(base);
          const liveOriginState = await this.captureLivePageOriginState(p);
          if (liveOriginState && liveOriginState.origin) {
            origins[liveOriginState.origin] = {
              localStorage: liveOriginState.localStorage,
              sessionStorage: liveOriginState.sessionStorage,
            };
          }
        }

        if (liveCookies.length > 0) {
          updatedAt = new Date().toISOString();
          const cleanLiveCookies = liveCookies.filter(
            (c: any) =>
              !isDomainRevoked(c?.domain || '') ||
              isGenuineAuthCookie(String(c?.name || ''), String(c?.value || ''), c?.domain || '')
          );
          const liveDomains = new Set<string>();
          for (const c of cleanLiveCookies) {
            const b = normalizeBaseDomain(c?.domain || '');
            if (b) liveDomains.add(b);
          }
          // Live cookies are authoritative for any domain present in liveCookies or open in a tab.
          // Only keep checkpoint cookies for domains not yet touched by live Chrome.
          const nowSec = Date.now() / 1000;
          const preservedFromCheckpoint = checkpointCookies.filter((oldC: any) => {
            const b = normalizeBaseDomain(oldC?.domain || '');
            if (!b || isDomainRevoked(b) || liveDomains.has(b) || openDomains.has(b)) return false;
            return !oldC.expires || oldC.expires < 0 || oldC.expires > nowSec;
          });
          finalCookies = [...cleanLiveCookies, ...preservedFromCheckpoint];
        } else {
          finalCookies = checkpointCookies.filter((c: any) => !isDomainRevoked(c?.domain || ''));
        }
      } catch {}
    } else {
      finalCookies = checkpointCookies.filter((c: any) => !isDomainRevoked(c?.domain || ''));
    }

    if (finalCookies.length > 0 || Object.keys(origins).length > 0) {
      saveHostBrowserCheckpoint({ updatedAt, cookies: finalCookies, origins }, { allowUnrevoke: this.isOpen() });
    }

    return { updatedAt, cookies: finalCookies, origins };
  }

  private static pendingLivePurgeDomains = new Set<string>();

  public static markPendingLivePurge(domain: string): void {
    const base = normalizeBaseDomain(domain);
    if (base) BrowserManager.pendingLivePurgeDomains.add(base);
  }

  public async revokeWebsiteLogin(targetDomain: string): Promise<{
    loggedOutPages: number;
    removedCookies: number;
    removedOrigins: number;
  }> {
    const cleanDomain = targetDomain.trim().toLowerCase().replace(/^\.+/, '').replace(/^https?:\/\//, '').split('/')[0];
    const relatedDomains = new Set<string>([cleanDomain]);
    if (cleanDomain.includes('blinkit.com') || cleanDomain.includes('grofers.com')) {
      relatedDomains.add('blinkit.com');
      relatedDomains.add('grofers.com');
    }
    for (const rel of relatedDomains) {
      BrowserManager.pendingLivePurgeDomains.add(rel);
    }

    const matchesDomain = (candidate: string) => {
      const c = String(candidate || '').toLowerCase().replace(/^\.+/, '').replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
      if (!c) return false;
      for (const rel of relatedDomains) {
        if (c === rel || c.endsWith(`.${rel}`) || rel.endsWith(`.${c}`)) {
          return true;
        }
      }
      return false;
    };

    let loggedOutPages = 0;
    let removedCookies = 0;
    let removedOrigins = 0;

    for (const originKey of Array.from(this.capturedOriginsCache.keys())) {
      if (matchesDomain(originKey)) {
        this.capturedOriginsCache.delete(originKey);
        removedOrigins++;
      }
    }

    // 1. If browser is connected or running in sandbox, actively log out on matching tabs & delete live cookies + storage in parallel
    if (this.desktop && !this.isOpen()) {
      try {
        const netCheck = await this.desktop.commands
          .run('ss -tlpn | grep 9222 || true', { timeoutMs: 1800 })
          .catch(() => ({ stdout: '' }));
        if (netCheck.stdout.includes('9222')) {
          this.browser = await Promise.race([
            this.connectSandboxChrome().catch(() => null),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
          ]);
        }
      } catch {}
    }

    if (this.isOpen()) {
      try {
        const purgeLiveDomainCookiesAndOrigins = async () => {
          const activePage = await this.resolveActiveCdpPage();
          if (!activePage || typeof activePage.createCDPSession !== 'function') return;
          const client = await activePage.createCDPSession();
          try {
            const res = await client.send('Network.getAllCookies').catch(() => ({ cookies: [] }));
            const liveCookies = Array.isArray(res?.cookies) ? res.cookies : [];
            const toDelete = liveCookies.filter((c: any) => matchesDomain(c.domain || ''));
            removedCookies = Math.max(removedCookies, toDelete.length);

            const deleteOps = toDelete.map((c: any) =>
              client
                .send('Network.deleteCookies', {
                  name: c.name,
                  domain: c.domain,
                  path: c.path || '/',
                })
                .catch(() => {})
            );

            const clearOriginOps: Promise<any>[] = [];
            for (const rel of relatedDomains) {
              for (const origin of [`https://${rel}`, `https://www.${rel}`, `http://${rel}`]) {
                clearOriginOps.push(
                  client
                    .send('Storage.clearDataForOrigin', {
                      origin,
                      storageTypes: 'appcache,cache_storage,cookies,indexeddb,local_storage,service_workers,websql',
                    })
                    .catch(() => {})
                );
              }
            }

            await Promise.all([...deleteOps, ...clearOriginOps]);
          } finally {
            await client.detach().catch(() => {});
          }
        };

        await purgeLiveDomainCookiesAndOrigins();

        let pages: any[] = [];
        if (typeof this.browser?.pages === 'function') {
          pages = (await this.browser.pages()).filter((p: any) => !p.isClosed());
        } else if (this.context) {
          pages = this.context.pages().filter((p: any) => !p.isClosed());
        }

        for (const p of pages) {
          const pUrl = String(p.url() || '');
          if (matchesDomain(pUrl)) {
            this.patchEvaluateForTsx(p);
            await Promise.race([
              p.evaluate(async () => {
                try {
                  const els = Array.from(document.querySelectorAll('a, button, [role="button"], li, span'));
                  for (const el of els) {
                    const txt = (el.textContent || '').trim().toLowerCase();
                    if (txt === 'log out' || txt === 'logout' || txt === 'sign out' || txt === 'signout') {
                      (el as HTMLElement).click();
                      break;
                    }
                  }
                } catch {}
                try {
                  window.localStorage.clear();
                } catch {}
                try {
                  window.sessionStorage.clear();
                } catch {}
                try {
                  if (window.indexedDB && typeof window.indexedDB.databases === 'function') {
                    const dbs = await window.indexedDB.databases();
                    for (const db of dbs) {
                      if (db.name) window.indexedDB.deleteDatabase(db.name);
                    }
                  }
                } catch {}
              }),
              new Promise<void>((resolve) => setTimeout(resolve, 1200)),
            ]).catch(() => {});

            // Navigate tab to about:blank so the logged-out site cannot re-initialize cookies or tokens
            await p.goto('about:blank', { waitUntil: 'load', timeout: 1800 }).catch(() => {});
            loggedOutPages++;
          }
        }

        await purgeLiveDomainCookiesAndOrigins();
        for (const rel of relatedDomains) {
          BrowserManager.pendingLivePurgeDomains.delete(rel);
        }
      } catch (err: any) {
        console.warn('[BrowserManager] Live logout/cookie removal warning:', err?.message || err);
      }
    }

    // 2. Sync the cleaned checkpoint to VM storage
    if (this.desktop) {
      try {
        const hostBackup = getHostBrowserCheckpoint();
        if (hostBackup) {
          const filteredCookies = (hostBackup.cookies || []).filter((c: any) => !matchesDomain(c.domain || '') && !isDomainRevoked(c.domain || ''));
          const filteredOrigins: Record<string, any> = {};
          for (const [originKey, originVal] of Object.entries(hostBackup.origins || {})) {
            if (!matchesDomain(originKey) && !isDomainRevoked(originKey)) {
              filteredOrigins[originKey] = originVal;
            } else {
              removedOrigins = Math.max(removedOrigins, 1);
            }
          }
          const updatedPayload = {
            updatedAt: new Date().toISOString(),
            cookies: filteredCookies,
            origins: filteredOrigins,
          };
          await writeSandboxFile(this.desktop, BrowserManager.STORAGE_CHECKPOINT_PATH, JSON.stringify(updatedPayload, null, 2));
        }
      } catch (err: any) {
        console.warn('[BrowserManager] Checkpoint login revoke warning:', err?.message || err);
      }
    }

    return { loggedOutPages, removedCookies, removedOrigins };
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

      const existingOrigins: Record<string, { localStorage: Array<{ name: string; value: string }>; sessionStorage: Array<{ name: string; value: string }> }> = {};

      const hostBackup = getHostBrowserCheckpoint();
      if (hostBackup?.origins && typeof hostBackup.origins === 'object') {
        for (const [k, v] of Object.entries(hostBackup.origins)) {
          existingOrigins[k] = v;
        }
      }

      let checkpointCookies: any[] = [];
      try {
        const raw = await this.desktop.commands.run(
          `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
          { timeoutMs: 2500 }
        );
        if (raw.stdout && raw.stdout.trim().startsWith('{')) {
          const parsed = JSON.parse(raw.stdout.trim());
          if (parsed && parsed.origins && typeof parsed.origins === 'object') {
            for (const [k, v] of Object.entries(parsed.origins)) {
              existingOrigins[k] = v as any;
            }
          }
          if (Array.isArray(parsed?.cookies)) {
            checkpointCookies = parsed.cookies;
          }
        }
      } catch {}

      for (const [originKey, originData] of this.capturedOriginsCache.entries()) {
        existingOrigins[originKey] = originData;
      }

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

      const openDomains = new Set<string>();
      for (const p of pages) {
        const base = normalizeBaseDomain(String(p.url() || ''));
        if (base) openDomains.add(base);
        const pageStorage = await this.captureLivePageOriginState(p);
        if (pageStorage && pageStorage.origin) {
          existingOrigins[pageStorage.origin] = {
            localStorage: pageStorage.localStorage,
            sessionStorage: pageStorage.sessionStorage,
          };
        }
      }

      let mergedCookies = [...cookies];
      if (checkpointCookies.length > 0) {
        const liveDomains = new Set<string>();
        for (const c of cookies) {
          const b = normalizeBaseDomain(c?.domain || '');
          if (b) liveDomains.add(b);
        }
        const nowSec = Date.now() / 1000;
        for (const oldC of checkpointCookies) {
          const b = normalizeBaseDomain(oldC?.domain || '');
          if (!b || liveDomains.has(b) || openDomains.has(b)) continue;
          if (!oldC.expires || oldC.expires < 0 || oldC.expires > nowSec) {
            mergedCookies.push(oldC);
          }
        }
      }

      const rawPayload = {
        updatedAt: new Date().toISOString(),
        cookies: mergedCookies,
        origins: existingOrigins,
      };

      // Save to host first: saveHostBrowserCheckpoint automatically un-revokes any domain
      // where the user just logged back in with fresh auth cookies or storage tokens.
      saveHostBrowserCheckpoint(rawPayload, { allowUnrevoke: true });

      // Filter out any domains that are still explicitly revoked in Control Center
      mergedCookies = mergedCookies.filter((c: any) => !isDomainRevoked(c?.domain || ''));
      for (const originKey of Object.keys(existingOrigins)) {
        if (isDomainRevoked(originKey)) {
          delete existingOrigins[originKey];
        }
      }

      const payload = {
        updatedAt: rawPayload.updatedAt,
        cookies: mergedCookies,
        origins: existingOrigins,
      };

      await this.desktop.commands.run('mkdir -p /home/user/.config/chrome-profile', { timeoutMs: 2500 }).catch(() => {});
      await writeSandboxFile(this.desktop, BrowserManager.STORAGE_CHECKPOINT_PATH, JSON.stringify(payload, null, 2));
      await this.desktop.commands.run('sync', { timeoutMs: 2500 }).catch(() => {});
      console.log(
        `[BrowserManager] Checkpointed ${mergedCookies.length} cookies and ${Object.keys(existingOrigins).length} origins to VM & host backup.`
      );
    } catch (err: any) {
      console.warn('[BrowserManager] Error during checkpointSessionBeforePause:', err?.message || err);
    }
  }

  private async hydrateSessionFromCheckpoint(): Promise<void> {
    if (this.storageHydrated || !this.desktop || !this.page) return;
    this.storageHydrated = true;

    try {
      // First, enforce any domains revoked in Control Center while the sandbox was paused
      const revokedList = Array.from(BrowserManager.pendingLivePurgeDomains).filter((d) => isDomainRevoked(d));
      if (revokedList.length > 0 && typeof this.page.createCDPSession === 'function') {
        try {
          const client = await this.page.createCDPSession();
          const res = await client.send('Network.getAllCookies').catch(() => ({ cookies: [] }));
          const liveCookies = Array.isArray(res?.cookies) ? res.cookies : [];
          const revokedCookies = liveCookies.filter((c: any) =>
            revokedList.includes(normalizeBaseDomain(c?.domain || ''))
          );
          const ops: Promise<any>[] = revokedCookies.map((c: any) =>
            client.send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path || '/' }).catch(() => {})
          );
          for (const revDom of revokedList) {
            for (const origin of [`https://${revDom}`, `https://www.${revDom}`, `http://${revDom}`]) {
              ops.push(
                client
                  .send('Storage.clearDataForOrigin', {
                    origin,
                    storageTypes: 'appcache,cache_storage,cookies,indexeddb,local_storage,service_workers,websql',
                  })
                  .catch(() => {})
              );
            }
          }
          await Promise.all(ops);
          await client.detach().catch(() => {});
          for (const revDom of revokedList) {
            BrowserManager.pendingLivePurgeDomains.delete(revDom);
          }
        } catch {}
      }

      let checkpoint: any = null;
      const raw = await this.desktop.commands.run(
        `cat ${BrowserManager.STORAGE_CHECKPOINT_PATH} 2>/dev/null || true`,
        { timeoutMs: 4000 }
      );
      if (raw.stdout && raw.stdout.trim().startsWith('{')) {
        try {
          checkpoint = JSON.parse(raw.stdout.trim());
        } catch {}
      }

      // If this is a newly created replacement sandbox and VM checkpoint is empty, restore from host backup
      if (!checkpoint || (!Array.isArray(checkpoint.cookies) && !checkpoint.origins)) {
        const hostBackup = getHostBrowserCheckpoint();
        if (hostBackup && ((Array.isArray(hostBackup.cookies) && hostBackup.cookies.length > 0) || Object.keys(hostBackup.origins || {}).length > 0)) {
          checkpoint = hostBackup;
          await this.desktop.commands.run('mkdir -p /home/user/.config/chrome-profile', { timeoutMs: 2500 }).catch(() => {});
          await writeSandboxFile(this.desktop, BrowserManager.STORAGE_CHECKPOINT_PATH, JSON.stringify(hostBackup, null, 2)).catch(() => {});
          console.log('[BrowserManager] Seeded replacement sandbox with host-mirrored browser session checkpoint.');
        }
      }

      if (!checkpoint || typeof checkpoint !== 'object') return;

      if (Array.isArray(checkpoint.cookies) && checkpoint.cookies.length > 0) {
        const liveCookies = await this.getAllCookiesViaCdp();
        const liveKeys = new Set(liveCookies.map((c: any) => `${c.name}|${c.domain}|${c.path || '/'}`));
        const nowSec = Date.now() / 1000;
        const missingCookies = checkpoint.cookies.filter((c: any) => {
          if (isDomainRevoked(c?.domain || '')) return false;
          const key = `${c.name}|${c.domain}|${c.path || '/'}`;
          const notExpired = !c.expires || c.expires < 0 || c.expires > nowSec;
          return !liveKeys.has(key) && notExpired;
        });
        if (missingCookies.length > 0) {
          await this.setCookiesViaCdp(missingCookies);
        }
      }

      const rawOriginsMap = checkpoint.origins;
      if (!rawOriginsMap || typeof rawOriginsMap !== 'object' || Object.keys(rawOriginsMap).length === 0) return;

      const originsMap: Record<string, any> = {};
      for (const [originKey, originVal] of Object.entries(rawOriginsMap)) {
        if (!isDomainRevoked(originKey)) {
          originsMap[originKey] = originVal;
        }
      }
      if (Object.keys(originsMap).length === 0) return;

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
