/**
 * Admin lists must carry a link to each player photo, not the photo itself:
 * loading every photo at once ran the server out of memory.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import assert from 'assert';
import { MongoStorageAdapter } from '../server/storage/mongoAdapter';

async function run() {
  const mongod = await MongoMemoryServer.create();
  const adapter = new MongoStorageAdapter(mongod.getUri(), 'diwali_photo_test');
  await adapter.init();
  try {
    const photo = 'data:image/jpeg;base64,' + 'A'.repeat(200_000);
    const base = { userId: 'u1', status: 'COMPLETED', startTime: '2026-01-01T00:00:00Z', score: 10 };
    await adapter.getDb().collection('game_sessions').insertMany([
      { ...base, id: 's1', gameCodeId: 'c1', photoUrl: photo },
      { ...base, id: 's2', gameCodeId: 'c2', photoUrl: 'https://example.com/p.jpg' },
      { ...base, id: 's3', gameCodeId: 'c3', photoUrl: null },
    ]);

    const byId = (list: any[]) => Object.fromEntries(list.map((s) => [s.id, s]));
    for (const list of [await adapter.getAllSessions(), (await adapter.getAdminOverview()).recentSessions]) {
      const s = byId(list);
      assert.strictEqual(s.s1.photoUrl, '/api/session/s1/photo');
      assert.strictEqual(s.s2.photoUrl, 'https://example.com/p.jpg');
      assert.strictEqual(s.s3.photoUrl, null);
      assert.strictEqual(s.s1.score, 10);
      assert.ok(!('_id' in s.s1));
    }
    assert.strictEqual((await adapter.getLeaderboard(10)).length, 3);
    // The photo endpoint still gets the real picture.
    assert.strictEqual((await adapter.getSessionById('s1'))?.photoUrl, photo);
    console.log('PASS session lists carry photo links, not photos');
  } finally {
    await (adapter as any).client.close();
    await mongod.stop();
  }
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
