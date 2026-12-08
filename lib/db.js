import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

export const isDbEnabled = Boolean(connectionString);

// Reuse one pool across hot reloads (dev) and serverless invocations (prod)
let pool = globalThis._pgPool;
let schemaPromise = globalThis._pgSchemaPromise;

function getPool() {
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  if (!pool) {
    pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10000 });
    pool.on('error', (error) => console.error('Postgres pool error', error));
    globalThis._pgPool = pool;
  }
  return pool;
}

// Create the tables on first use
function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = getPool().query(`
      CREATE TABLE IF NOT EXISTS site_media (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS admin_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS images (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        filename TEXT NOT NULL,
        content_type TEXT NOT NULL,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    globalThis._pgSchemaPromise = schemaPromise;
    // Allow a retry on the next request if this attempt fails
    schemaPromise.catch(() => {
      schemaPromise = null;
      globalThis._pgSchemaPromise = null;
    });
  }
  return schemaPromise;
}

export async function query(text, params) {
  await ensureSchema();
  return getPool().query(text, params);
}
