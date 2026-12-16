const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { keepAwake } = require('../electron/keepawake.cjs');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('pings the server at once and again, until stopped', async () => {
  const seen = [];
  const api = http.createServer((req, res) => {
    seen.push(req.url);
    res.end('ok');
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  const stop = keepAwake(`http://127.0.0.1:${api.address().port}`, 40);
  await sleep(150);
  stop();
  const count = seen.length;
  await sleep(120);
  api.close();
  assert.ok(count >= 3, `pinged ${count} times`);
  assert.equal(seen.length, count);
  assert.equal(seen[0], '/api/health');
});

test('an unreachable server does not break the app', async () => {
  const stop = keepAwake('http://127.0.0.1:1', 30);
  await sleep(100);
  stop();
});
