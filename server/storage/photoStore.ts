/**
 * Player photos on Cloudinary. Set CLOUDINARY_URL (cloudinary://key:secret@cloud) to turn
 * it on. Without it, or if an upload fails, the photo stays in the database as before.
 */
import crypto from 'crypto';

const FOLDER = 'diwaliplay/photos';

function settings() {
  const match = /^cloudinary:\/\/([^:]+):([^@]+)@([\w-]+)$/.exec(process.env.CLOUDINARY_URL?.trim() || '');
  return match ? { key: match[1], secret: match[2], cloud: match[3] } : null;
}

async function call(
  account: NonNullable<ReturnType<typeof settings>>,
  action: 'upload' | 'destroy',
  params: Record<string, string>,
  file?: string
): Promise<any> {
  const signed: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join('&');
  const body = new FormData();
  Object.entries(signed).forEach(([k, v]) => body.set(k, v));
  body.set('api_key', account.key);
  body.set('signature', crypto.createHash('sha1').update(toSign + account.secret).digest('hex'));
  if (file) body.set('file', file);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${account.cloud}/image/${action}`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) throw new Error(`Cloudinary answered ${res.status}`);
  return res.json();
}

/** Returns the Cloudinary link for a captured photo, or the input unchanged. */
export async function savePhoto(photo: string | undefined, sessionId: string): Promise<string | undefined> {
  const account = settings();
  if (!account || !photo?.startsWith('data:image/')) return photo;
  // The same session always gets the same name, which cannot be guessed without the secret.
  const tag = crypto.createHmac('sha256', account.secret).update(sessionId).digest('hex').slice(0, 16);
  try {
    const result = await call(account, 'upload', { public_id: `${FOLDER}/${sessionId}-${tag}` }, photo);
    return result.secure_url || photo;
  } catch (err: any) {
    console.warn('[Photo] Cloudinary upload failed, keeping the photo in the database:', err.message);
    return photo;
  }
}

/** Removes a player photo from our Cloudinary account. Anything else is ignored. */
export async function removePhoto(url: string | null | undefined): Promise<void> {
  const account = settings();
  if (!account || !url) return;
  const prefix = `https://res.cloudinary.com/${account.cloud}/image/upload/`;
  if (!url.startsWith(prefix)) return;
  const publicId = url.slice(prefix.length).replace(/^v\d+\//, '').replace(/\.\w+$/, '');
  if (!publicId.startsWith(`${FOLDER}/`)) return;
  try {
    await call(account, 'destroy', { public_id: publicId, invalidate: 'true' });
  } catch (err: any) {
    console.warn('[Photo] Could not remove a photo from Cloudinary:', publicId, err.message);
  }
}
