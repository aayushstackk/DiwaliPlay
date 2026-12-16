const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createKiosk } = require('../electron/kiosk.cjs');

const fresh = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kiosk-'));

test('kiosk is off and has no passcode at first', () => {
  const kiosk = createKiosk(fresh());
  assert.equal(kiosk.enabled(), false);
  assert.equal(kiosk.hasPasscode(), false);
});

test('a short passcode or the trial code is refused', () => {
  const kiosk = createKiosk(fresh());
  assert.throws(() => kiosk.enable('123'));
  assert.throws(() => kiosk.enable('8536'));
  assert.equal(kiosk.enabled(), false);
});

test('the passcode is remembered, and not stored as text', () => {
  const dir = fresh();
  createKiosk(dir).enable('729104');
  const again = createKiosk(dir);
  assert.equal(again.enabled(), true);
  assert.equal(again.check('729104'), true);
  assert.equal(again.check('000000'), false);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'kiosk.json'), 'utf8'), /729104/);
});

test('five wrong tries lock the passcode for 30 seconds', () => {
  let now = 1000;
  const kiosk = createKiosk(fresh(), () => now);
  kiosk.enable('729104');
  for (let i = 0; i < 5; i++) kiosk.check('1111');
  assert.equal(kiosk.check('729104'), false);
  now += 31000;
  assert.equal(kiosk.check('729104'), true);
});

test('turning off needs the right passcode', () => {
  const kiosk = createKiosk(fresh());
  kiosk.enable('729104');
  assert.equal(kiosk.disable('1111'), false);
  assert.equal(kiosk.enabled(), true);
  assert.equal(kiosk.disable('729104'), true);
  assert.equal(kiosk.enabled(), false);
});

test('once set, the passcode cannot be replaced without turning kiosk off with it', () => {
  const kiosk = createKiosk(fresh());
  kiosk.enable('729104');
  assert.throws(() => kiosk.enable('555555'));
  assert.equal(kiosk.check('729104'), true);
});
