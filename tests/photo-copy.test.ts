/** Copying old photos adds a Cloudinary link and never removes the original. */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import assert from 'assert';
import { copyPhotos } from '../server/storage/photoCopy';

let fail = false;
let uploads = 0;
globalThis.fetch = (async (_url: any, init: any) => {
  if (fail) return new Response('{}', { status: 500 });
  uploads++;
  return new Response(JSON.stringify({ secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${init.body.get('public_id')}.jpg` }));
}) as typeof fetch;

async function run() {
  process.env.CLOUDINARY_URL = 'cloudinary://key:secret@demo';
  const mongod = await MongoMemoryServer.create();
  const client = await new MongoClient(mongod.getUri()).connect();
  const sessions = client.db('copy_test').collection('game_sessions');
  try {
    const photo = 'data:image/jpeg;base64,QUJD';
    await sessions.insertMany([
      { id: 's1', photoUrl: photo },
      { id: 's2', photoUrl: photo },
      { id: 's3', photoUrl: 'https://example.com/a.jpg' },
      { id: 's4', photoUrl: null },
    ]);
    const all = () => sessions.find({}, { projection: { _id: 0 } }).sort({ id: 1 }).toArray();
    const before = await all();

    assert.deepStrictEqual(await copyPhotos(sessions, false), { found: 2, copied: 0, failed: 0 });
    assert.strictEqual(uploads, 0, 'a check uploads nothing');
    assert.deepStrictEqual(await all(), before);

    fail = true;
    assert.deepStrictEqual(await copyPhotos(sessions, true), { found: 2, copied: 0, failed: 2 });
    assert.deepStrictEqual(await all(), before, 'a failed upload changes nothing');

    fail = false;
    assert.deepStrictEqual(await copyPhotos(sessions, true), { found: 2, copied: 2, failed: 0 });
    const after = await all();
    assert.strictEqual(after[0].photoUrl, photo, 'the original stays');
    assert.match(after[0].photoCloudUrl, /diwaliplay\/photos\/s1-/);
    assert.strictEqual(after[2].photoCloudUrl, undefined);

    assert.deepStrictEqual(await copyPhotos(sessions, true), { found: 0, copied: 0, failed: 0 });
    assert.strictEqual(uploads, 2, 'running again uploads nothing twice');
    console.log('PASS old photos are copied, originals kept');
  } finally {
    await client.close();
    await mongod.stop();
  }
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
