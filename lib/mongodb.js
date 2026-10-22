import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'universal_home';

export const isMongoEnabled = Boolean(uri);

// Reuse one connection across hot reloads (dev) and serverless invocations (prod)
let clientPromise = globalThis._mongoClientPromise;

export async function getDb() {
  if (!uri) throw new Error('MONGODB_URI is not set');
  if (!clientPromise) {
    clientPromise = new MongoClient(uri, { maxPoolSize: 5 }).connect();
    globalThis._mongoClientPromise = clientPromise;
    // Allow a retry on the next request if this connection attempt fails
    clientPromise.catch(() => {
      clientPromise = null;
      globalThis._mongoClientPromise = null;
    });
  }
  const client = await clientPromise;
  return client.db(dbName);
}
