// Dev-only static server: maps /assets/* to the launcher's assets dir so the host page can be
// smoke-tested in a desktop browser at the same URLs the Android WebViewAssetLoader uses.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../app/launcher/src/main/assets');
const types = {
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.tar.gz': 'application/gzip',
};
const port = Number(process.argv[2] || 8765);

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (!u.pathname.startsWith('/assets/')) { res.writeHead(404); res.end('not found'); return; }
  const f = path.join(root, u.pathname.slice('/assets/'.length));
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    const ext = f.endsWith('.tar.gz') ? '.tar.gz' : path.extname(f);
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}/assets/`));
