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

  const username = process.env.PROXY_USERNAME || 'resi_97483c5a';
  const password = process.env.PROXY_PASSWORD || 'NTe6D7D_9iHa';
  const country = process.env.PROXY_COUNTRY || 'us';
  const state = process.env.PROXY_STATE;
  const city = process.env.PROXY_CITY;

  // Use a stable session ID so the residential IP remains sticky across the agent's run
  const sessionId = process.env.PROXY_SESSION_ID || crypto.randomBytes(5).toString('hex');
  const sessionTime = process.env.PROXY_SESSTIME
    ? parseInt(process.env.PROXY_SESSTIME, 10)
    : undefined;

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

/**
 * Generates an in-sandbox Python proxy forwarder script that listens on 127.0.0.1:8888
 * and automatically injects Proxy-Authorization headers for all outbound CONNECT/HTTP requests to Oxylabs.
 */
export function generatePythonProxyScript(config: OxylabsConfig, localPort = 8888): string {
  const fullUsername = buildOxylabsUsername(config);
  const password = config.password;
  const upstreamHost = config.host;
  const upstreamPort = config.port;

  return `# DIRECT_FALLBACK_V2
import socket
import threading
import base64
import sys
from urllib.parse import urlsplit

PROXY_HOST = ${JSON.stringify(upstreamHost)}
PROXY_PORT = ${upstreamPort}
PROXY_USER = ${JSON.stringify(fullUsername)}
PROXY_PASS = ${JSON.stringify(password)}
LOCAL_PORT = ${localPort}

AUTH_HEADER = b'Proxy-Authorization: Basic ' + base64.b64encode(f'{PROXY_USER}:{PROXY_PASS}'.encode()) + b'\\r\\n'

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
    upstream = None
    try:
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

        upstream = socket.create_connection((PROXY_HOST, PROXY_PORT), timeout=15)
        new_req = first_line + b'\\r\\n' + AUTH_HEADER
        for line in lines[1:]:
            if not line.lower().startswith(b'proxy-authorization:'):
                new_req += line + b'\\r\\n'
        new_req += b'\\r\\n' + body
        upstream.sendall(new_req)

        if first_line.upper().startswith(b'CONNECT '):
            resp = b''
            while b'\\r\\n\\r\\n' not in resp:
                chunk = upstream.recv(4096)
                if not chunk:
                    break
                resp += chunk
            client_sock.sendall(resp)
        else:
            first_resp = upstream.recv(4096)
            if first_resp:
                client_sock.sendall(first_resp)

        t1 = threading.Thread(target=pipe, args=(client_sock, upstream), daemon=True)
        t2 = threading.Thread(target=pipe, args=(upstream, client_sock), daemon=True)
        t1.start()
        t2.start()
        t1.join()
        t2.join()
    except Exception as e:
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
    server.listen(100)
    print(f"Oxylabs Proxy Bridge running on 127.0.0.1:{LOCAL_PORT}", flush=True)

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
