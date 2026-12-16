const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../src/utils/shareLink.mjs')).href);
const app = 'http://127.0.0.1:47831';

test('links saved in a report point to the public website, not this PC', async () => {
  const { shareLink } = await load();
  assert.equal(shareLink('/api/session/s1/photo', app), 'https://diwali-game-six.vercel.app/api/session/s1/photo');
});

test('on the website the link stays on the website', async () => {
  const { shareLink } = await load();
  assert.equal(shareLink('/api/session/s1/photo', 'https://other.example'), 'https://other.example/api/session/s1/photo');
});

test('full links and embedded pictures are left alone', async () => {
  const { shareLink } = await load();
  assert.equal(shareLink('https://example.com/p.jpg', app), 'https://example.com/p.jpg');
  assert.equal(shareLink('data:image/png;base64,AA', app), 'data:image/png;base64,AA');
});
