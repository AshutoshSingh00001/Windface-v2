export interface OxylabsConfig {
  enabled: boolean;
  host: string;
  port: number;
  username: string;
  password: string;
  country?: string;
  state?: string;
  city?: string;
  sessionId?: string;
  sessionTime?: number;
}

/**
 * Builds the formatted Oxylabs username string with geo-targeting and session persistence.
 * Optional session time is appended when PROXY_SESSTIME is configured.
 */
export function buildOxylabsUsername(config: OxylabsConfig): string {
  let user = `customer-${config.username}`;
  if (config.country) {
    user += `-cc-${config.country.toLowerCase()}`;
  }
  if (config.state) {
    user += `-st-${config.state.toLowerCase()}`;
  }
  if (config.city) {
    user += `-city-${config.city.toLowerCase()}`;
  }
  if (config.sessionId) {
    user += `-sessid-${config.sessionId}`;
  }
  if (config.sessionTime) {
    user += `-sesstime-${config.sessionTime}`;
  }
  return user;
}

/**
 * Returns the resolved Oxylabs proxy configuration from environment or defaults.
 */
export function isEnvFlagTrue(value?: string): boolean {
  const normalized = (value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

export function isEnvFlagFalse(value?: string): boolean {
  const normalized = (value || '').trim().toLowerCase();
  return normalized === 'false' || normalized === '0' || normalized === 'no';
}

export function getOxylabsConfig(): OxylabsConfig {
  const enabled = isEnvFlagTrue(process.env.PROXY_ENABLED);
  const rawHost = process.env.PROXY_HOST || 'pr.oxylabs.io:7777';
  const [host, portStr] = rawHost.split(':');
  const port = parseInt(portStr || '7777', 10);

  const username = (process.env.PROXY_USERNAME || '').trim();
  const password = (process.env.PROXY_PASSWORD || '').trim();
  const country = process.env.PROXY_COUNTRY || 'in';
  const state = process.env.PROXY_STATE;
  const city = process.env.PROXY_CITY || 'patna';

  const sessionId = (process.env.PROXY_SESSION_ID || '').trim();
  const sessionTime = process.env.PROXY_SESSTIME
    ? parseInt(process.env.PROXY_SESSTIME, 10)
    : 1440;

  return {
    enabled,
    host,
    port,
    username,
    password,
    country,
    state,
    city,
    sessionId,
    sessionTime,
  };
}

export interface TailscaleProxyConfig {
  enabled: boolean;
  authKey: string;
  exitNode: string;
  hostname: string;
}

/**
 * Returns Tailscale Exit Node proxy configuration from environment variables.
 * Automatically activates when both TAILSCALE_AUTHKEY and TAILSCALE_EXIT_NODE are set
 * (unless TAILSCALE_ENABLED=false/0/no).
 */
export function getTailscaleProxyConfig(): TailscaleProxyConfig {
  const authKey = (process.env.TAILSCALE_AUTHKEY || '').trim();
  const exitNode = (process.env.TAILSCALE_EXIT_NODE || '').trim();
  const hostname = (process.env.TAILSCALE_HOSTNAME || 'windface-e2b').trim() || 'windface-e2b';
  const enabled =
    !isEnvFlagFalse(process.env.TAILSCALE_ENABLED) &&
    Boolean(authKey) &&
    Boolean(exitNode);

  return {
    enabled,
    authKey,
    exitNode,
    hostname,
  };
}

export function getActiveProxySummary(): string {
  const ts = getTailscaleProxyConfig();
  if (ts.enabled) {
    return `Tailscale Exit Node (${ts.exitNode})`;
  }
  const oxy = getOxylabsConfig();
  if (oxy.enabled && oxy.username) {
    return `Oxylabs (${oxy.country || 'in'}${oxy.city ? '/' + oxy.city : ''})`;
  }
  return 'Direct';
}

/**
 * Generates an in-sandbox bash script that installs Tailscale static binaries into
 * /home/user/.tailscale-bin (no sudo/apt needed), runs tailscaled in userspace-networking
 * mode with an outbound HTTP proxy on 127.0.0.1:<localPort>, connects to the configured
 * exit node, and verifies outbound IP connectivity.
 */
export function generateTailscaleBootstrapScript(
  config: TailscaleProxyConfig,
  localPort = 8888
): string {
  const safeExitNode = config.exitNode.replace(/[^a-zA-Z0-9._:-]/g, '');
  const safeHostname = config.hostname.replace(/[^a-zA-Z0-9-]/g, '') || 'windface-e2b';
  const safePort = Math.max(1024, Math.min(65535, Math.round(localPort || 8888)));
  const escapedAuthKey = config.authKey.replace(/'/g, `'\\''`);

  return `#!/usr/bin/env bash
# TAILSCALE_EXIT_PROXY_V1
# EXIT_NODE=${safeExitNode}
set -e
TS_DIR="/home/user/.tailscale"
TS_BIN_DIR="/home/user/.tailscale-bin"
TS_SOCK="$TS_DIR/tailscaled.sock"
TS_STATE="$TS_DIR/tailscaled.state"
mkdir -p "$TS_DIR" "$TS_BIN_DIR"
chmod 700 "$TS_DIR"

TAILSCALED_BIN=""
TAILSCALE_BIN=""
if [ -x "$TS_BIN_DIR/tailscaled" ] && [ -x "$TS_BIN_DIR/tailscale" ]; then
  TAILSCALED_BIN="$TS_BIN_DIR/tailscaled"
  TAILSCALE_BIN="$TS_BIN_DIR/tailscale"
elif command -v tailscaled >/dev/null 2>&1 && command -v tailscale >/dev/null 2>&1; then
  TAILSCALED_BIN="$(command -v tailscaled)"
  TAILSCALE_BIN="$(command -v tailscale)"
else
  ARCH_RAW="$(uname -m)"
  TS_ARCH="amd64"
  if [ "$ARCH_RAW" = "aarch64" ] || [ "$ARCH_RAW" = "arm64" ]; then
    TS_ARCH="arm64"
  fi
  TGZ_NAME="$(curl -fsSL --max-time 10 https://pkgs.tailscale.com/stable/ | grep -oE "tailscale_[0-9]+\\.[0-9]+\\.[0-9]+_\${TS_ARCH}\\.tgz" | head -n 1)"
  if [ -z "$TGZ_NAME" ]; then
    echo "TAILSCALE_INSTALL_FAILED: could not resolve tarball"
    exit 1
  fi
  curl -fsSL --max-time 25 "https://pkgs.tailscale.com/stable/$TGZ_NAME" -o /tmp/tailscale.tgz
  tar -xzf /tmp/tailscale.tgz -C /tmp
  EXTRACTED_DIR="/tmp/\${TGZ_NAME%.tgz}"
  cp "$EXTRACTED_DIR/tailscaled" "$TS_BIN_DIR/tailscaled"
  cp "$EXTRACTED_DIR/tailscale" "$TS_BIN_DIR/tailscale"
  chmod +x "$TS_BIN_DIR/tailscaled" "$TS_BIN_DIR/tailscale"
  rm -rf /tmp/tailscale.tgz "$EXTRACTED_DIR"
  TAILSCALED_BIN="$TS_BIN_DIR/tailscaled"
  TAILSCALE_BIN="$TS_BIN_DIR/tailscale"
fi

# Firecracker microVMs (E2B) only have link-local 169.254.x.x on eth0, which causes Tailscale netmon
# to think the network is offline. Bringing dummy0 up with a non-link-local IP lets tailscaled connect
# while leaving eth0 and the default route completely untouched.
sudo -n ip addr add 10.250.250.1/32 dev dummy0 2>/dev/null || true
sudo -n ip link set dummy0 up 2>/dev/null || true

# Stop any prior Python proxy holding the local proxy port
if ss -tlpn 2>/dev/null | grep -q ":${safePort} " && ! pgrep -x tailscaled >/dev/null 2>&1; then
  fuser -k ${safePort}/tcp >/dev/null 2>&1 || true
  sleep 0.2
fi

if ! pgrep -x tailscaled >/dev/null 2>&1 || ! ss -tlpn 2>/dev/null | grep -q ":${safePort} "; then
  pkill -x tailscaled >/dev/null 2>&1 || true
  sleep 0.2
  rm -f "$TS_SOCK"
  nohup "$TAILSCALED_BIN" \\
    --tun=userspace-networking \\
    --state="$TS_STATE" \\
    --socket="$TS_SOCK" \\
    --socks5-server=127.0.0.1:1055 \\
    --outbound-http-proxy-listen=127.0.0.1:${safePort} \\
    </dev/null >/home/user/tailscaled.log 2>&1 &
  for i in $(seq 1 50); do
    if [ -S "$TS_SOCK" ] && ss -tlpn 2>/dev/null | grep -q ":${safePort} "; then
      break
    fi
    sleep 0.1
  done
fi

if [ ! -S "$TS_SOCK" ]; then
  echo "TAILSCALE_DAEMON_FAILED"
  exit 1
fi

"$TAILSCALE_BIN" --socket="$TS_SOCK" up \\
  --authkey='${escapedAuthKey}' \\
  --hostname="${safeHostname}" \\
  --exit-node="${safeExitNode}" \\
  --exit-node-allow-lan-access=false \\
  --accept-dns=true \\
  --accept-routes=false \\
  --timeout=15s >/home/user/tailscale_up.log 2>&1 || true

# If paused ephemeral sandbox had an expired machine key in tailscaled.state, force fresh re-auth cleanly
if ! "$TAILSCALE_BIN" --socket="$TS_SOCK" status --json 2>/dev/null | grep -qE '"BackendState"[[:space:]]*:[[:space:]]*"Running"'; then
  "$TAILSCALE_BIN" --socket="$TS_SOCK" up \\
    --force-reauth \\
    --reset \\
    --authkey='${escapedAuthKey}' \\
    --hostname="${safeHostname}" \\
    --exit-node="${safeExitNode}" \\
    --exit-node-allow-lan-access=false \\
    --accept-dns=true \\
    --accept-routes=false \\
    --timeout=15s >/home/user/tailscale_up.log 2>&1 || true
fi

if ! "$TAILSCALE_BIN" --socket="$TS_SOCK" status --json 2>/dev/null | grep -qE '"BackendState"[[:space:]]*:[[:space:]]*"Running"'; then
  pkill -x tailscaled >/dev/null 2>&1 || true
  sleep 0.2
  rm -f "$TS_SOCK" "$TS_STATE"
  nohup "$TAILSCALED_BIN" \\
    --tun=userspace-networking \\
    --state="$TS_STATE" \\
    --socket="$TS_SOCK" \\
    --socks5-server=127.0.0.1:1055 \\
    --outbound-http-proxy-listen=127.0.0.1:${safePort} \\
    </dev/null >/home/user/tailscaled.log 2>&1 &
  for i in $(seq 1 40); do
    if [ -S "$TS_SOCK" ] && ss -tlpn 2>/dev/null | grep -q ":${safePort} "; then
      break
    fi
    sleep 0.1
  done
  "$TAILSCALE_BIN" --socket="$TS_SOCK" up \\
    --authkey='${escapedAuthKey}' \\
    --hostname="${safeHostname}" \\
    --exit-node="${safeExitNode}" \\
    --exit-node-allow-lan-access=false \\
    --accept-dns=true \\
    --accept-routes=false \\
    --timeout=15s >/home/user/tailscale_up.log 2>&1 || true
fi

# Confirm Tailscale actually reached Running state (prevents leaking direct US E2B IP when logged out)
if ! "$TAILSCALE_BIN" --socket="$TS_SOCK" status --json 2>/dev/null | grep -qE '"BackendState"[[:space:]]*:[[:space:]]*"Running"'; then
  echo "TAILSCALE_NOT_RUNNING EXIT=${safeExitNode}"
  "$TAILSCALE_BIN" --socket="$TS_SOCK" status 2>&1 | head -n 10 || true
  exit 2
fi

# Verify outbound HTTP proxy connectivity through the exit node.
# After E2B VM pause/resume, tailscaled can briefly hold stale DERP/WireGuard sockets before noticing time jump.
OUT_IP="$(curl -sf --max-time 6 -x http://127.0.0.1:${safePort} https://api.ipify.org 2>/dev/null || true)"
if [ -z "$OUT_IP" ]; then
  # Nudge magicsock/DERP immediately with a peer ping and retry
  "$TAILSCALE_BIN" --socket="$TS_SOCK" ping -c 1 --timeout=5s "${safeExitNode}" >/dev/null 2>&1 || true
  OUT_IP="$(curl -sf --max-time 8 -x http://127.0.0.1:${safePort} https://api.ipify.org 2>/dev/null || true)"
fi

if [ -z "$OUT_IP" ]; then
  # Flush stale post-pause TCP/DERP sockets cleanly by restarting tailscaled (keeping state intact)
  pkill -x tailscaled >/dev/null 2>&1 || true
  sleep 0.2
  rm -f "$TS_SOCK"
  nohup "$TAILSCALED_BIN" \\
    --tun=userspace-networking \\
    --state="$TS_STATE" \\
    --socket="$TS_SOCK" \\
    --socks5-server=127.0.0.1:1055 \\
    --outbound-http-proxy-listen=127.0.0.1:${safePort} \\
    </dev/null >/home/user/tailscaled.log 2>&1 &
  for i in $(seq 1 40); do
    if [ -S "$TS_SOCK" ] && ss -tlpn 2>/dev/null | grep -q ":${safePort} "; then
      break
    fi
    sleep 0.1
  done
  "$TAILSCALE_BIN" --socket="$TS_SOCK" up \\
    --authkey='${escapedAuthKey}' \\
    --hostname="${safeHostname}" \\
    --exit-node="${safeExitNode}" \\
    --exit-node-allow-lan-access=false \\
    --accept-dns=true \\
    --accept-routes=false \\
    --timeout=15s >/home/user/tailscale_up.log 2>&1 || true
  "$TAILSCALE_BIN" --socket="$TS_SOCK" ping -c 1 --timeout=5s "${safeExitNode}" >/dev/null 2>&1 || true
  OUT_IP="$(curl -sf --max-time 8 -x http://127.0.0.1:${safePort} https://api.ipify.org 2>/dev/null || true)"
fi

if [ -n "$OUT_IP" ]; then
  echo "TAILSCALE_PROXY_READY IP=$OUT_IP EXIT=${safeExitNode}"
  exit 0
else
  echo "TAILSCALE_EXIT_UNREACHABLE EXIT=${safeExitNode}"
  "$TAILSCALE_BIN" --socket="$TS_SOCK" status 2>&1 | head -n 12 || true
  exit 2
fi
`;
}

export function rotateOxylabsSession(config: OxylabsConfig): OxylabsConfig {
  const nextSessionId = String(Math.floor(1000000000 + Math.random() * 9000000000));
  config.sessionId = nextSessionId;
  process.env.PROXY_SESSION_ID = nextSessionId;
  return config;
}

/**
 * Generates an in-sandbox Python proxy forwarder script that listens on 127.0.0.1:8888
 * and automatically injects Proxy-Authorization headers for all outbound CONNECT/HTTP requests to Oxylabs.
 * Automatically rotates session IDs on-the-fly if a residential exit peer goes offline (502/503/522/timeout).
 */
export function generatePythonProxyScript(config: OxylabsConfig, localPort = 8888): string {
  const fullUsername = buildOxylabsUsername(config);
  const countryCode = (config.country || 'in').toLowerCase();
  const citySuffix = config.city ? `-city-${config.city.toLowerCase()}` : '';
  const baseUserWithCity = `customer-${config.username}-cc-${countryCode}${citySuffix}`;
  const baseUserNationwide = `customer-${config.username}-cc-${countryCode}`;
  const password = config.password;
  const upstreamHost = config.host;
  const upstreamPort = config.port;
  const sessTime = config.sessionTime || 1440;
  const initialSessId = config.sessionId || '0934274932';

  return `# DIRECT_FALLBACK_V7
# EXPECTED_USER=${fullUsername}
import socket
import threading
import base64
import random
import sys
from urllib.parse import urlsplit

PROXY_HOST = ${JSON.stringify(upstreamHost)}
PROXY_PORT = ${upstreamPort}
BASE_USER_CITY = ${JSON.stringify(baseUserWithCity)}
BASE_USER_IN = ${JSON.stringify(baseUserNationwide)}
PROXY_PASS = ${JSON.stringify(password)}
SESS_TIME = ${sessTime}
LOCAL_PORT = ${localPort}

CURRENT_SESSID = ${JSON.stringify(initialSessId)}
GATEWAY_SESSID = str(random.randint(1000000000, 9999999999))
sess_lock = threading.Lock()

# Payment gateways & auth endpoints bypass single-city peer bottlenecks and use nationwide India + direct fallback
GATEWAY_DOMAINS = (
    'zomato.com',
    'zpaykit',
    'payzomato.com',
    'razorpay.com',
    'juspay.in',
    'payu.in',
    'paytm.com',
    'phonepe.com',
    'billdesk.com',
    'cashfree.com',
    'grofers.com',
)

def get_auth_header(sess_id, use_city=True):
    base = BASE_USER_CITY if use_city else BASE_USER_IN
    user_str = f"{base}-sessid-{sess_id}-sesstime-{SESS_TIME}"
    token = base64.b64encode(f"{user_str}:{PROXY_PASS}".encode()).decode()
    return f"Proxy-Authorization: Basic {token}\\r\\n".encode()

def rotate_sess_id(failed_sess, is_gateway=False):
    global CURRENT_SESSID, GATEWAY_SESSID
    with sess_lock:
        if is_gateway:
            if GATEWAY_SESSID == failed_sess:
                GATEWAY_SESSID = str(random.randint(1000000000, 9999999999))
                print(f"[ProxyBridge] Rotated gateway India peer {failed_sess} -> {GATEWAY_SESSID}", flush=True)
            return GATEWAY_SESSID
        else:
            if CURRENT_SESSID == failed_sess:
                CURRENT_SESSID = str(random.randint(1000000000, 9999999999))
                print(f"[ProxyBridge] Rotated residential peer {failed_sess} -> {CURRENT_SESSID}", flush=True)
            return CURRENT_SESSID

def parse_target(first_line_bytes, headers_lines):
    try:
        line_str = first_line_bytes.decode('latin1', 'ignore').strip()
        parts = line_str.split(' ')
        if len(parts) < 2:
            return None, None
        method = parts[0].upper()
        target = parts[1]
        if method == 'CONNECT':
            if ':' in target:
                h, p = target.rsplit(':', 1)
                return h.strip('[]'), int(p)
            return target, 443
        else:
            parsed = urlsplit(target)
            if parsed.hostname:
                return parsed.hostname, parsed.port or (443 if parsed.scheme == 'https' else 80)
            for hline in headers_lines[1:]:
                hstr = hline.decode('latin1', 'ignore').strip()
                if hstr.lower().startswith('host:'):
                    host_val = hstr.split(':', 1)[1].strip()
                    if ':' in host_val:
                        h, p = host_val.rsplit(':', 1)
                        return h.strip('[]'), int(p)
                    return host_val, 80
    except Exception:
        pass
    return None, None

def pipe(src, dst):
    try:
        while True:
            data = src.recv(65536)
            if not data:
                break
            dst.sendall(data)
    except Exception:
        pass
    finally:
        try: src.close()
        except: pass
        try: dst.close()
        except: pass

def handle_client(client_sock):
    global CURRENT_SESSID, GATEWAY_SESSID
    upstream = None
    try:
        client_sock.settimeout(12)
        req = b''
        while b'\\r\\n\\r\\n' not in req:
            chunk = client_sock.recv(4096)
            if not chunk:
                break
            req += chunk

        if not req:
            client_sock.close()
            return

        header_end = req.find(b'\\r\\n\\r\\n')
        headers = req[:header_end]
        body = req[header_end + 4:]
        lines = headers.split(b'\\r\\n')
        first_line = lines[0]
        is_connect = first_line.upper().startswith(b'CONNECT ')
        target_host, target_port = parse_target(first_line, lines)
        host_lower = (target_host or '').lower()
        is_gateway = any(d in host_lower for d in GATEWAY_DOMAINS)

        # For payment gateways (zomato.com / zpaykit / razorpay), use nationwide India (-cc-in) immediately
        # with fast 4.5s timeout to avoid Patna single-peer stalls, then fallback to direct TCP socket if needed.
        max_attempts = 2 if is_gateway else 3
        conn_timeout = 4.5 if is_gateway else 6.5

        for attempt in range(max_attempts):
            use_city = (not is_gateway) and (attempt == 0)
            sess_id = GATEWAY_SESSID if is_gateway else CURRENT_SESSID
            auth_header = get_auth_header(sess_id, use_city=use_city)
            try:
                upstream = socket.create_connection((PROXY_HOST, PROXY_PORT), timeout=conn_timeout)
                upstream.settimeout(conn_timeout)
                new_req = first_line + b'\\r\\n' + auth_header
                for line in lines[1:]:
                    if not line.lower().startswith(b'proxy-authorization:'):
                        new_req += line + b'\\r\\n'
                new_req += b'\\r\\n' + body
                upstream.sendall(new_req)

                if is_connect:
                    resp = b''
                    while b'\\r\\n\\r\\n' not in resp:
                        chunk = upstream.recv(4096)
                        if not chunk:
                            break
                        resp += chunk
                    status_line = resp.split(b'\\r\\n', 1)[0] if resp else b''
                    if b' 200 ' in status_line:
                        client_sock.sendall(resp)
                        break
                    else:
                        print(f"[ProxyBridge] Upstream error for {target_host}: {status_line.decode('latin1', 'ignore')}", flush=True)
                        if b'x-error-description:' in resp.lower():
                            for h in resp.split(b'\\r\\n'):
                                if h.lower().startswith(b'x-error-description:'):
                                    print(f"[ProxyBridge] {h.decode('latin1', 'ignore')}", flush=True)
                        try: upstream.close()
                        except: pass
                        upstream = None
                        if b' 407 ' in status_line and b'traffic limit reached' in resp.lower():
                            break
                        rotate_sess_id(sess_id, is_gateway=is_gateway)
                        continue
                else:
                    first_resp = upstream.recv(4096)
                    if first_resp and not first_resp.startswith(b'HTTP/1.1 502') and not first_resp.startswith(b'HTTP/1.1 522') and not first_resp.startswith(b'HTTP/1.1 407'):
                        client_sock.sendall(first_resp)
                        break
                    else:
                        try: upstream.close()
                        except: pass
                        upstream = None
                        rotate_sess_id(sess_id, is_gateway=is_gateway)
                        continue
            except Exception as e:
                if upstream:
                    try: upstream.close()
                    except: pass
                    upstream = None
                rotate_sess_id(sess_id, is_gateway=is_gateway)
                continue

        # Tier 3: Automatic Direct TCP Socket Fallback if upstream proxy peers failed or blocked the domain
        if not upstream and target_host and target_port:
            try:
                print(f"[ProxyBridge] Falling back to DIRECT connection for {target_host}:{target_port}", flush=True)
                upstream = socket.create_connection((target_host, target_port), timeout=7)
                if is_connect:
                    client_sock.sendall(b'HTTP/1.1 200 Connection Established\\r\\n\\r\\n')
                else:
                    # Rewrite absolute URI to relative path for direct HTTP server
                    parts = first_line.decode('latin1', 'ignore').split(' ')
                    if len(parts) >= 3 and parts[1].startswith('http'):
                        parsed = urlsplit(parts[1])
                        rel_path = (parsed.path or '/') + (('?' + parsed.query) if parsed.query else '')
                        direct_first = f"{parts[0]} {rel_path} {parts[2]}".encode('latin1')
                    else:
                        direct_first = first_line
                    direct_req = direct_first + b'\\r\\n'
                    for line in lines[1:]:
                        if not line.lower().startswith(b'proxy-'):
                            direct_req += line + b'\\r\\n'
                    direct_req += b'\\r\\n' + body
                    upstream.sendall(direct_req)
            except Exception as direct_err:
                print(f"[ProxyBridge] Direct fallback failed for {target_host}:{target_port}: {direct_err}", flush=True)
                if upstream:
                    try: upstream.close()
                    except: pass
                    upstream = None

        if not upstream:
            try:
                client_sock.sendall(b'HTTP/1.1 502 Bad Gateway\\r\\n\\r\\n')
            except Exception:
                pass
            return

        client_sock.settimeout(75)
        upstream.settimeout(75)

        t1 = threading.Thread(target=pipe, args=(client_sock, upstream), daemon=True)
        t2 = threading.Thread(target=pipe, args=(upstream, client_sock), daemon=True)
        t1.start()
        t2.start()
        t1.join()
        t2.join()
    except Exception:
        pass
    finally:
        if upstream:
            try: upstream.close()
            except: pass
        try: client_sock.close()
        except: pass

def main():
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(('127.0.0.1', LOCAL_PORT))
    server.listen(128)
    print(f"Oxylabs Proxy Bridge V7 running on 127.0.0.1:{LOCAL_PORT}", flush=True)

    while True:
        try:
            client, _ = server.accept()
            threading.Thread(target=handle_client, args=(client,), daemon=True).start()
        except Exception:
            pass

if __name__ == '__main__':
    main()
`;
}
