import http from 'node:http';

const appPort = Number(process.env.DEFAULT_APP_PORT || process.env.PORT || 3000);
let activeHandler = null;
let earlyDashboardHtml = null;
const pendingHtmlQueue = [];
const pendingApiQueue = [];

globalThis.__attachWindfaceHttpHandler = (handler) => {
  activeHandler = handler;
  while (pendingHtmlQueue.length > 0) {
    const item = pendingHtmlQueue.shift();
    if (item && !item.res.writableEnded) {
      handler(item.req, item.res);
    }
  }
  while (pendingApiQueue.length > 0) {
    const item = pendingApiQueue.shift();
    if (!item || item.res.writableEnded) continue;
    try {
      handler(item.req, item.res);
    } catch (err) {
      if (!item.res.headersSent) {
        item.res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        item.res.end('Internal Server Error');
      }
    }
  }
};

const server = http.createServer((req, res) => {
  if (activeHandler) {
    activeHandler(req, res);
    return;
  }

  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0] || '/';

  if (pathname === '/ping' || pathname === '/health' || pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('OK');
    return;
  }

  if (req.method === 'HEAD') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if ((pathname === '/' || pathname === '/home' || pathname === '/dashboard') && !rawUrl.includes('u=')) {
    const isDashboard = pathname === '/dashboard' || rawUrl.includes('view=dashboard');
    const htmlToServe = isDashboard ? earlyDashboardHtml : earlyHomepageHtml;
    if (htmlToServe) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(htmlToServe);
      return;
    }
    pendingHtmlQueue.push({ req, res, isDashboard });
    return;
  }

  pendingApiQueue.push({ req, res });
});

server.on('error', (err) => {
  console.error('[FastBoot Server Error]:', err);
});

server.listen(appPort, '0.0.0.0', () => {
  console.log(`Local: http://localhost:${appPort}/`);
  console.log(`Server listening on http://0.0.0.0:${appPort}`);
  console.log(`Health server listening on port ${appPort}`);
});

let earlyHomepageHtml = null;
const [{ renderWindfaceHomepageHtml }, { renderWindfaceDashboardHtml }] = await Promise.all([
  import('./homepage_page.ts'),
  import('./dashboard_page.ts'),
]);
earlyHomepageHtml = renderWindfaceHomepageHtml();
earlyDashboardHtml = renderWindfaceDashboardHtml();
while (pendingHtmlQueue.length > 0) {
  const item = pendingHtmlQueue.shift();
  if (item && !item.res.writableEnded) {
    item.res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    item.res.end(item.isDashboard ? earlyDashboardHtml : earlyHomepageHtml);
  }
}

await import('./telegram_bot.ts');
