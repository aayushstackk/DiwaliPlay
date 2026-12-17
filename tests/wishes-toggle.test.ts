/** An admin can switch wishes off: the game-over screen then shows no wish. */
import assert from 'assert';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

async function run() {
  // Vite loads the screen the way the browser build does (it needs import.meta.env).
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { GameOverModal } = await vite.ssrLoadModule('/src/components/GameOverModal.tsx');
    const base = {
      scoreState: { score: 2500, crackerCount: 10, maxSpeed: 5, comboCount: 2, punchCount: 0 },
      playerName: 'Asha',
      brandName: 'ItsSpotlight',
      onPlayAgain: () => {},
      isTrial: true,
      rewardsEnabled: false,
    };
    const html = (extra: object) => renderToString(React.createElement(GameOverModal, { ...base, ...extra } as any));

    assert.match(html({}), /YOUR SPECIAL WISH FROM/, 'wishes are on by default');
    assert.match(html({ wishesEnabled: true }), /YOUR SPECIAL WISH FROM/);
    const off = html({ wishesEnabled: false });
    assert.doesNotMatch(off, /YOUR SPECIAL WISH FROM/, 'switched off: no wish panel');
    assert.doesNotMatch(off, /DIWALI SALUTE|DHAMAKA|Warm wishes/i, 'switched off: no wish text');
    assert.match(off, /Asha/, 'the rest of the screen still shows');
    console.log('PASS wishes can be switched off');
  } finally {
    await vite.close();
  }
}

run().then(() => process.exit(0)).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
