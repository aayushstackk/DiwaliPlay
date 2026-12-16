// Kiosk settings and exit passcode. Only a salted hash of the passcode is saved.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TRIAL_CODE = '8536';
const MAX_TRIES = 5;
const LOCK_MS = 30000;

const hash = (passcode, salt) => crypto.scryptSync(String(passcode), salt, 32).toString('hex');

function createKiosk(dir, now = Date.now) {
  const file = path.join(dir, 'kiosk.json');
  let wrong = 0;
  let lockedUntil = 0;
  let state = { enabled: false };
  try {
    state = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // no file yet
  }

  const save = () => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state));
  };

  const check = (passcode) => {
    if (!state.hash || now() < lockedUntil) return false;
    if (hash(passcode, state.salt) === state.hash) {
      wrong = 0;
      return true;
    }
    if (++wrong >= MAX_TRIES) {
      wrong = 0;
      lockedUntil = now() + LOCK_MS;
    }
    return false;
  };

  return {
    enabled: () => state.enabled === true,
    hasPasscode: () => Boolean(state.hash),
    check,
    enable(passcode) {
      if (state.hash) {
        if (!check(passcode)) throw new Error('Wrong passcode.');
      } else {
        const value = String(passcode);
        if (value.length < 6) throw new Error('Use at least 6 characters.');
        if (value.includes(TRIAL_CODE)) throw new Error('Do not use the trial code.');
        const salt = crypto.randomBytes(16).toString('hex');
        state = { ...state, salt, hash: hash(value, salt) };
      }
      state.enabled = true;
      save();
    },
    // Turning kiosk off also forgets the passcode, so a new one can be chosen.
    disable(passcode) {
      if (!check(passcode)) return false;
      state = { enabled: false };
      save();
      return true;
    },
  };
}

module.exports = { createKiosk };
