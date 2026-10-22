import fs from 'fs';
import path from 'path';
import { GridFSBucket, ObjectId } from 'mongodb';
import sharp from 'sharp';
import { getDb, isMongoEnabled } from './mongodb';

// When MONGODB_URI is set, data and images live in MongoDB Atlas.
// Otherwise everything falls back to local files (data/media.json + public/uploads).

const dataFilePath = path.join(process.cwd(), 'data', 'media.json');
const uploadDir = path.join(process.cwd(), 'public', 'uploads');
const MEDIA_DOC_ID = 'media';
const IMAGE_BUCKET = 'images';
const IMAGE_URL_PREFIX = '/api/images/';

export const ARRAY_SECTIONS = ['heroSlides', 'gallerySlides', 'servicesSlides'];

function readLocalMedia() {
  try {
    return JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
  } catch {
    return { heroSlides: [] };
  }
}

function sortSections(data) {
  ARRAY_SECTIONS.forEach((key) => {
    if (Array.isArray(data[key])) data[key].sort((a, b) => a.order - b.order);
  });
  return data;
}

export async function getMedia() {
  if (!isMongoEnabled) return sortSections(readLocalMedia());

  try {
    const db = await getDb();
    const doc = await db.collection('site').findOne({ _id: MEDIA_DOC_ID });
    if (doc) {
      const { _id, ...data } = doc;
      return sortSections(data);
    }
    // First run: seed the database from the bundled media.json
    const seed = readLocalMedia();
    await db.collection('site').updateOne({ _id: MEDIA_DOC_ID }, { $setOnInsert: seed }, { upsert: true });
    return sortSections(seed);
  } catch (error) {
    console.error('MongoDB read failed, using local media.json', error);
    return sortSections(readLocalMedia());
  }
}

export async function saveMedia(data) {
  if (!isMongoEnabled) {
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
    return;
  }
  const db = await getDb();
  const { _id, ...rest } = data;
  await db.collection('site').replaceOne({ _id: MEDIA_DOC_ID }, rest, { upsert: true });
}

// Resize + convert to WebP so photos straight from a phone (3-5 MB) end up ~200-400 KB
async function compressImage(buffer) {
  try {
    return {
      buffer: await sharp(buffer).rotate().resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
      contentType: 'image/webp',
      ext: 'webp',
    };
  } catch (error) {
    console.error('Image compression failed, storing original', error);
    return null;
  }
}

export async function saveImage(file) {
  const original = Buffer.from(await file.arrayBuffer());
  const compressed = await compressImage(original);
  const buffer = compressed?.buffer || original;
  const contentType = compressed?.contentType || file.type || 'application/octet-stream';
  const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_');
  const filename = `${Date.now()}_${baseName}.${compressed?.ext || file.name.split('.').pop()}`;

  if (!isMongoEnabled) {
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), buffer);
    return `/uploads/${filename}`;
  }

  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: IMAGE_BUCKET });
  const id = await new Promise((resolve, reject) => {
    const upload = bucket.openUploadStream(filename, { metadata: { contentType } });
    upload.on('error', reject);
    upload.on('finish', () => resolve(upload.id));
    upload.end(buffer);
  });
  return `${IMAGE_URL_PREFIX}${id.toString()}`;
}

// Remove an uploaded image that is no longer referenced (only images stored in MongoDB)
export async function deleteImage(url) {
  if (!isMongoEnabled || typeof url !== 'string' || !url.startsWith(IMAGE_URL_PREFIX)) return;
  const id = url.slice(IMAGE_URL_PREFIX.length);
  if (!ObjectId.isValid(id)) return;
  try {
    const db = await getDb();
    await new GridFSBucket(db, { bucketName: IMAGE_BUCKET }).delete(new ObjectId(id));
  } catch (error) {
    console.error('Failed to delete image', id, error);
  }
}

export async function readImage(id) {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: IMAGE_BUCKET });
  const [file] = await bucket.find({ _id: new ObjectId(id) }).limit(1).toArray();
  if (!file) return null;

  const chunks = [];
  for await (const chunk of bucket.openDownloadStream(file._id)) chunks.push(chunk);
  return { buffer: Buffer.concat(chunks), contentType: file.metadata?.contentType || 'image/webp' };
}
