import crypto from 'node:crypto';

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

  const username = process.env.PROXY_USERNAME || 'resi_cf6b9efa';
  const password = process.env.PROXY_PASSWORD || 'AtsA1C4kpJ2_';
  const country = process.env.PROXY_COUNTRY || 'in';
  const state = process.env.PROXY_STATE;
  const rawCity = process.env.PROXY_CITY;
  const city = rawCity && rawCity.toLowerCase() !== 'patna' ? rawCity : undefined;

  // Use a clean Indian residential session ID and support automatic rotation if WAF blocks an IP
  const sessionId = process.env.PROXY_SESSION_ID || '8492017463';
  const sessionTime = process.env.PROXY_SESSTIME
    ? parseInt(process.env.PROXY_SESSTIME, 10)
    : 30;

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
  // Always remove city lock on rotation so Oxylabs draws from millions of clean Indian residential IPs
  config.city = undefined;
  delete process.env.PROXY_CITY;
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
  const baseUser = `customer-${config.username}-cc-${(config.country || 'in').toLowerCase()}`;
  const password = config.password;
  const upstreamHost = config.host;
  const upstreamPort = config.port;
  const sessTime = config.sessionTime || 30;
  const initialSessId = config.sessionId || '8492017463';

  return `# DIRECT_FALLBACK_V5
# EXPECTED_USER=${fullUsername}
import socket
import threading
import base64
import random
import sys

PROXY_HOST = ${JSON.stringify(upstreamHost)}
PROXY_PORT = ${upstreamPort}
BASE_USER = ${JSON.stringify(baseUser)}
PROXY_PASS = ${JSON.stringify(password)}
SESS_TIME = ${sessTime}
LOCAL_PORT = ${localPort}

CURRENT_SESSID = ${JSON.stringify(initialSessId)}
sess_lock = threading.Lock()

def get_auth_header(sess_id):
    user_str = f"{BASE_USER}-sessid-{sess_id}-sesstime-{SESS_TIME}"
    token = base64.b64encode(f"{user_str}:{PROXY_PASS}".encode()).decode()
    return f"Proxy-Authorization: Basic {token}\\r\\n".encode()

def rotate_sess_id(failed_sess):
    global CURRENT_SESSID
    with sess_lock:
        if CURRENT_SESSID == failed_sess:
            CURRENT_SESSID = str(random.randint(1000000000, 9999999999))
            print(f"[ProxyBridge] Rotated offline residential peer {failed_sess} -> {CURRENT_SESSID}", flush=True)
        return CURRENT_SESSID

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
    global CURRENT_SESSID
    upstream = None
    try:
        client_sock.settimeout(15)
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

        # Try up to 3 residential exit peers if the current sticky peer dropped offline
        for attempt in range(3):
            sess_id = CURRENT_SESSID
            auth_header = get_auth_header(sess_id)
            try:
                upstream = socket.create_connection((PROXY_HOST, PROXY_PORT), timeout=10)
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
                        try: upstream.close()
                        except: pass
                        upstream = None
                        rotate_sess_id(sess_id)
                        continue
                else:
                    first_resp = upstream.recv(4096)
                    if first_resp and not first_resp.startswith(b'HTTP/1.1 502') and not first_resp.startswith(b'HTTP/1.1 522'):
                        client_sock.sendall(first_resp)
                        break
                    else:
                        try: upstream.close()
                        except: pass
                        upstream = None
                        rotate_sess_id(sess_id)
                        continue
            except Exception:
                if upstream:
                    try: upstream.close()
                    except: pass
                    upstream = None
                rotate_sess_id(sess_id)
                continue

        if not upstream:
            try:
                client_sock.sendall(b'HTTP/1.1 502 Bad Gateway\\r\\n\\r\\n')
            except Exception:
                pass
            return

        client_sock.settimeout(90)
        upstream.settimeout(90)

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
    print(f"Oxylabs Proxy Bridge V5 running on 127.0.0.1:{LOCAL_PORT}", flush=True)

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
