/** Without --run it only counts. Needs MONGODB_URI and CLOUDINARY_URL. */
import 'dotenv/config';
import dns from 'dns';
import { MongoClient } from 'mongodb';
import { copyPhotos } from '../server/storage/photoCopy';

async function main() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error('MONGODB_URI is missing.');
  const run = process.argv.includes('--run');
  if (run && !/^cloudinary:\/\/[^:]+:[^@]+@[\w-]+$/.test(process.env.CLOUDINARY_URL?.trim() || '')) {
    throw new Error('CLOUDINARY_URL is missing or wrong. It starts with cloudinary://');
  }
  dns.setServers(['8.8.8.8', '1.1.1.1']);
  const client = await new MongoClient(uri).connect();
  try {
    const result = await copyPhotos(client.db('diwali_fun_play').collection('game_sessions'), run);
    console.log(run ? `Found ${result.found}, copied ${result.copied}, failed ${result.failed}.` : `${result.found} old photos are waiting to be copied. Nothing was changed.`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
