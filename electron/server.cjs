// Serves the built game from this PC and forwards /api to the online server,
// so the game starts from disk and the page and API share one origin.
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

function forward(req, res, apiOrigin) {
  const target = new URL(apiOrigin);
  const headers = { ...req.headers, host: target.host };
  delete headers.origin;
  delete headers.referer;

  const upstream = (target.protocol === 'https:' ? https : http).request(
    {
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port,
      method: req.method,
      path: req.url,
      headers,
    },
    (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    }
  );
  upstream.on('error', () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: 'Cannot reach the DiwaliPlay server. Check the internet connection.' }));
  });
  req.pipe(upstream);
}

function serveFile(req, res, root) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  } catch {
    return res.writeHead(400).end();
  }
  let file = path.join(root, pathname);
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  // Page routes such as /admin have no extension and are handled by the game itself.
  if (!path.extname(file)) file = path.join(root, 'index.html');

  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
      'content-length': stat.size,
      'cache-control': 'no-cache',
    });
    fs.createReadStream(file).pipe(res);
  });
}

function startServer({ root, apiOrigin, port }) {
  const resolved = path.resolve(root);
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/api/')) forward(req, res, apiOrigin);
    else serveFile(req, res, resolved);
  });
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => done(server));
  });
}

module.exports = { startServer };
