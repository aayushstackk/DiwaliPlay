/**
 * Copies photos still held in the database to Cloudinary. It only adds `photoCloudUrl`:
 * `photoUrl`, the original, is never changed or removed. Safe to run again.
 */
import type { Collection } from 'mongodb';
import { savePhoto } from './photoStore';

export async function copyPhotos(sessions: Collection<any>, run: boolean) {
  const waiting = { photoUrl: { $regex: '^data:image/' }, photoCloudUrl: { $exists: false } };
  // Only the ids are listed; photos are then loaded one at a time to save memory.
  const ids = await sessions.find(waiting, { projection: { id: 1 } }).toArray();
  let copied = 0;
  let failed = 0;
  if (run) {
    for (const { id } of ids) {
      const session = await sessions.findOne({ id }, { projection: { photoUrl: 1 } });
      if (!session) continue;
      const link = await savePhoto(session.photoUrl, id);
      if (link?.startsWith('https://')) {
        await sessions.updateOne({ id }, { $set: { photoCloudUrl: link } });
        copied++;
      } else {
        failed++;
      }
    }
  }
  return { found: ids.length, copied, failed };
}
