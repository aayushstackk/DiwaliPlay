const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startServer } = require('../electron/server.cjs');

let app, api, base, root, seen;

before(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-'));
  fs.mkdirSync(path.join(root, 'dist'));
  fs.writeFileSync(path.join(root, 'dist', 'index.html'), '<title>game</title>');
  fs.writeFileSync(path.join(root, 'dist', 'a.wasm'), 'wasm');
  fs.writeFileSync(path.join(root, 'secret.txt'), 'secret');

  api = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen = { url: req.url, method: req.method, headers: req.headers, body };
      res.writeHead(201, { 'set-cookie': 'a=b', 'content-type': 'application/json' });
      res.end('{"ok":true}');
    });
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  app = await startServer({
    root: path.join(root, 'dist'),
    apiOrigin: `http://127.0.0.1:${api.address().port}`,
    port: 0,
  });
  base = `http://127.0.0.1:${app.address().port}`;
});

after(() => {
  app.close();
  api.close();
  fs.rmSync(root, { recursive: true, force: true });
});

test('serves built files with the right type', async () => {
  const res = await fetch(`${base}/a.wasm`);
  assert.equal(res.headers.get('content-type'), 'application/wasm');
  assert.equal(await res.text(), 'wasm');
});

test('page routes like /admin get index.html', async () => {
  assert.match(await (await fetch(`${base}/admin`)).text(), /game/);
});

test('a missing file is a 404, not the page', async () => {
  assert.equal((await fetch(`${base}/missing.wasm`)).status, 404);
});

test('cannot read files outside the game folder', async () => {
  const res = await fetch(`${base}/..%2fsecret.txt`);
  assert.doesNotMatch(await res.text(), /secret/);
});

test('forwards /api to the online server', async () => {
  const res = await fetch(`${base}/api/session/start?x=1`, {
    method: 'POST',
    headers: { origin: base, 'content-type': 'application/json' },
    body: '{"n":1}',
  });
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('set-cookie'), 'a=b');
  assert.equal(seen.url, '/api/session/start?x=1');
  assert.equal(seen.method, 'POST');
  assert.equal(seen.body, '{"n":1}');
  assert.equal(seen.headers.origin, undefined);
});
