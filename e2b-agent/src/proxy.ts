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
export function getOxylabsConfig(): OxylabsConfig {
  const enabled = process.env.PROXY_ENABLED !== 'false';
  const rawHost = process.env.PROXY_HOST || 'pr.oxylabs.io:7777';
  const [host, portStr] = rawHost.split(':');
  const port = parseInt(portStr || '7777', 10);

  const username = process.env.PROXY_USERNAME || 'resi_52e3b4a6';
  const password = process.env.PROXY_PASSWORD || '36+S2IngBtcB';
  const country = process.env.PROXY_COUNTRY || 'in';
  const state = process.env.PROXY_STATE;
  const city = process.env.PROXY_CITY || 'patna';

  const sessionId = process.env.PROXY_SESSION_ID || '0934274932';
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
