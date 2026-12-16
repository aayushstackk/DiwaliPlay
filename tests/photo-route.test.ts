/** Finishing a game through the API stores the Cloudinary link, not the picture. */
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import assert from 'assert';
import { MongoStorageAdapter } from '../server/storage/mongoAdapter';
import { setStorageInstanceForTest } from '../server/storage/index';
import { apiRouter } from '../server/routes/api';

const link = 'https://res.cloudinary.com/demo/image/upload/v1/diwaliplay/photos/x.jpg';
const realFetch = globalThis.fetch;
let uploads = 0;
globalThis.fetch = (async (url: any, init: any) => {
  if (!String(url).startsWith('https://api.cloudinary.com/')) return realFetch(url, init);
  uploads++;
  return new Response(JSON.stringify({ secure_url: link }));
}) as typeof fetch;

async function run() {
  process.env.CLOUDINARY_URL = 'cloudinary://key:secret@demo';
  const mongod = await MongoMemoryServer.create();
  const adapter = new MongoStorageAdapter(mongod.getUri(), 'diwali_route_test');
  await adapter.init();
  setStorageInstanceForTest(adapter);
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);
  const server = app.listen(0);
  try {
    await adapter.getDb().collection('game_sessions').insertOne({ id: 's1', userId: 'u1', gameCodeId: 'c1', status: 'ACTIVE', photoUrl: null });
    const post = (body: object) =>
      realFetch(`http://127.0.0.1:${(server.address() as any).port}/api/session/complete`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    const res = await post({ sessionId: 's1', score: 5, photoData: 'data:image/jpeg;base64,QUJD' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await adapter.getSessionById('s1'))?.photoUrl, link);
    assert.strictEqual((await post({ sessionId: 'nope', photoData: 'data:image/jpeg;base64,QUJD' })).status, 404);
    assert.strictEqual(uploads, 1, 'unknown sessions cannot upload');
    console.log('PASS finishing a game stores the Cloudinary link');
  } finally {
    server.close();
    await (adapter as any).client.close();
    await mongod.stop();
  }
}

run().then(() => process.exit(0)).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
