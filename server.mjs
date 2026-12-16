import http from 'node:http';

const port = Number(process.env.DEFAULT_APP_PORT || 3000);
const server = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Windface Agent — Standby</title>
        <style>
          body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .card { background: #1e293b; border: 1px solid #334155; padding: 2rem; border-radius: 12px; text-align: center; max-width: 480px; }
          .status { display: inline-block; background: #334155; color: #94a3b8; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.875rem; font-weight: 600; margin-bottom: 1rem; }
          h1 { margin: 0 0 0.5rem 0; font-size: 1.5rem; }
          p { color: #94a3b8; font-size: 0.95rem; margin: 0; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="status">⏸️ BOT STOPPED</div>
          <h1>Windface Agent Standby</h1>
          <p>The Telegram bot server is currently stopped as requested.</p>
        </div>
      </body>
    </html>
  `);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Standby server listening on port ${port}`);
});
