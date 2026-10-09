// Optional development server. The tool also works by opening index.html directly.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = __dirname;
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.woff2':'font/woff2', '.png':'image/png', '.json':'application/json; charset=utf-8', '.txt':'text/plain; charset=utf-8' };
http.createServer(async (req,res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const target = path.resolve(root,'.' + (pathname === '/' ? '/index.html' : pathname));
    const relative = path.relative(root,target);
    if (relative.startsWith('..') || path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    const data = await fs.readFile(target);
    res.writeHead(200,{ 'Content-Type':types[path.extname(target)] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(4173,'127.0.0.1',() => console.log('花字小铺：http://127.0.0.1:4173（Ctrl+C 停止）'));
