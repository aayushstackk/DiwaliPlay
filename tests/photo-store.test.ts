/** Player photos go to Cloudinary when configured; the database keeps only the link. */
import assert from 'assert';
import crypto from 'crypto';
import { savePhoto, removePhoto } from '../server/storage/photoStore';

const photo = 'data:image/jpeg;base64,QUJD';
const calls: { url: string; body: FormData }[] = [];
let reply: () => Response = () => new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/diwaliplay/photos/x.jpg' }));
globalThis.fetch = (async (url: any, init: any) => {
  calls.push({ url: String(url), body: init.body });
  return reply();
}) as typeof fetch;

async function run() {
  delete process.env.CLOUDINARY_URL;
  assert.strictEqual(await savePhoto(photo, 's1'), photo, 'without settings the photo stays as it is');
  assert.strictEqual(calls.length, 0);

  process.env.CLOUDINARY_URL = 'cloudinary://key123:secret456@demo';
  assert.match((await savePhoto(photo, 's1'))!, /^https:\/\/res\.cloudinary\.com\//);
  const { url, body } = calls[0];
  assert.strictEqual(url, 'https://api.cloudinary.com/v1_1/demo/image/upload');
  assert.strictEqual(body.get('file'), photo);
  assert.strictEqual(body.get('api_key'), 'key123');
  const publicId = String(body.get('public_id'));
  assert.match(publicId, /^diwaliplay\/photos\/s1-[0-9a-f]{16}$/);
  const signed = `public_id=${publicId}&timestamp=${body.get('timestamp')}secret456`;
  assert.strictEqual(body.get('signature'), crypto.createHash('sha1').update(signed).digest('hex'));
  assert.ok(![...body.values()].includes('secret456'), 'the secret is never sent');

  assert.strictEqual(await savePhoto(undefined, 's1'), undefined);
  assert.strictEqual(await savePhoto('https://example.com/a.jpg', 's1'), 'https://example.com/a.jpg');
  assert.strictEqual(calls.length, 1);

  reply = () => new Response('{"error":{"message":"no"}}', { status: 401 });
  assert.strictEqual(await savePhoto(photo, 's2'), photo, 'a refused upload keeps the photo');
  reply = () => { throw new Error('offline'); };
  assert.strictEqual(await savePhoto(photo, 's3'), photo, 'a network failure keeps the photo');

  calls.length = 0;
  reply = () => new Response('{"result":"ok"}');
  await removePhoto('https://res.cloudinary.com/demo/image/upload/v1712/diwaliplay/photos/s1-abc.jpg');
  assert.strictEqual(calls[0].url, 'https://api.cloudinary.com/v1_1/demo/image/destroy');
  assert.strictEqual(calls[0].body.get('public_id'), 'diwaliplay/photos/s1-abc');
  calls.length = 0;
  for (const other of [photo, null, '/api/session/s1/photo', 'https://res.cloudinary.com/someoneelse/image/upload/v1/diwaliplay/photos/a.jpg', 'https://res.cloudinary.com/demo/image/upload/v1/brand/logo.png']) {
    await removePhoto(other);
  }
  assert.strictEqual(calls.length, 0, 'only our own player photos are ever removed');
  console.log('PASS photo store');
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
