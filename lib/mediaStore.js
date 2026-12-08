import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { query, isDbEnabled } from './db';

// When DATABASE_URL is set, data and images live in Postgres (Neon).
// Otherwise everything falls back to local files (data/media.json + public/uploads).

const dataFilePath = path.join(process.cwd(), 'data', 'media.json');
const uploadDir = path.join(process.cwd(), 'public', 'uploads');
const MEDIA_DOC_ID = 'media';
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
  if (!isDbEnabled) return sortSections(readLocalMedia());

  try {
    const { rows } = await query('SELECT data FROM site_media WHERE id = $1', [MEDIA_DOC_ID]);
    if (rows[0]) return sortSections(rows[0].data);
    // First run: seed the database from the bundled media.json
    const seed = readLocalMedia();
    await query('INSERT INTO site_media (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING', [MEDIA_DOC_ID, seed]);
    return sortSections(seed);
  } catch (error) {
    console.error('Postgres read failed, using local media.json', error);
    return sortSections(readLocalMedia());
  }
}

export async function saveMedia(data) {
  if (!isDbEnabled) {
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
    return;
  }
  const { _id, ...rest } = data;
  await query(
    `INSERT INTO site_media (id, data, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [MEDIA_DOC_ID, rest]
  );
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

  if (!isDbEnabled) {
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), buffer);
    return `/uploads/${filename}`;
  }

  const { rows } = await query(
    'INSERT INTO images (filename, content_type, data) VALUES ($1, $2, $3) RETURNING id',
    [filename, contentType, buffer]
  );
  return `${IMAGE_URL_PREFIX}${rows[0].id}`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Remove an uploaded image that is no longer referenced (only images stored in Postgres)
export async function deleteImage(url) {
  if (!isDbEnabled || typeof url !== 'string' || !url.startsWith(IMAGE_URL_PREFIX)) return;
  const id = url.slice(IMAGE_URL_PREFIX.length);
  if (!UUID_RE.test(id)) return;
  try {
    await query('DELETE FROM images WHERE id = $1', [id]);
  } catch (error) {
    console.error('Failed to delete image', id, error);
  }
}

export async function readImage(id) {
  if (!UUID_RE.test(id)) return null;
  const { rows } = await query('SELECT content_type, data FROM images WHERE id = $1', [id]);
  if (!rows[0]) return null;
  return { buffer: rows[0].data, contentType: rows[0].content_type };
}
