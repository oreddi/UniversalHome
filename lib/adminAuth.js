import crypto from 'crypto';
import { promisify } from 'util';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { query, isDbEnabled } from './db';

// Admin password:
//   - Once the admin sets a password from the panel, its scrypt hash is stored in Postgres
//     (table admin_settings, key 'admin_password') and that password is the only one accepted.
//   - Until then, the ADMIN_PASSWORD environment variable is used.
//   - Forgot it? Delete that row in the Neon SQL editor and ADMIN_PASSWORD works again:
//       DELETE FROM admin_settings WHERE key = 'admin_password';
// After login the browser gets a signed, httpOnly session cookie; every write API checks it.
// Changing the password logs out every existing session.

const COOKIE_NAME = 'uh_admin';
const SESSION_SECONDS = 60 * 60 * 12; // 12 hours
const PASSWORD_KEY = 'admin_password';
export const MIN_PASSWORD_LENGTH = 8;

const scrypt = promisify(crypto.scrypt);

function envPassword() {
  return process.env.ADMIN_PASSWORD || '';
}

async function storedPasswordHash() {
  if (!isDbEnabled) return null;
  const { rows } = await query('SELECT value FROM admin_settings WHERE key = $1', [PASSWORD_KEY]);
  return rows[0]?.value || null;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

// The key that signs session cookies. It changes whenever the password changes.
async function sessionSecret() {
  const stored = await storedPasswordHash();
  if (stored) return `db:${stored}`;
  const env = envPassword();
  return env.length >= MIN_PASSWORD_LENGTH ? `env:${env}` : null;
}

function sign(secret, value) {
  return crypto.createHmac('sha256', `uh-admin:${secret}`).update(value).digest('hex');
}

export async function isAdminConfigured() {
  return Boolean(await sessionSecret());
}

export async function checkPassword(input) {
  if (typeof input !== 'string' || !input) return false;

  const stored = await storedPasswordHash();
  if (stored) {
    const [, salt, hash] = stored.split(':');
    const candidate = (await scrypt(input, salt, 64)).toString('hex');
    return safeEqual(candidate, hash);
  }

  const env = envPassword();
  if (env.length < MIN_PASSWORD_LENGTH) return false;
  // Compare hashes so the comparison time does not depend on the password length
  const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');
  return safeEqual(sha(input), sha(env));
}

export async function setPassword(newPassword) {
  if (!isDbEnabled) throw new Error('DATABASE_URL is not set');
  const value = await hashPassword(newPassword);
  await query(
    `INSERT INTO admin_settings (key, value, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [PASSWORD_KEY, value]
  );
}

export async function createSessionCookie(response) {
  const secret = await sessionSecret();
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  response.cookies.set(COOKIE_NAME, `${expires}.${sign(secret, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 });
  return response;
}

export async function isAdminRequest() {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [expires, signature] = value.split('.');
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  const secret = await sessionSecret();
  if (!secret) return false;
  return safeEqual(signature, sign(secret, expires));
}

// Use at the top of a protected route: `const denied = await requireAdmin(); if (denied) return denied;`
export async function requireAdmin() {
  try {
    if (await isAdminRequest()) return null;
  } catch (error) {
    console.error('Admin session check failed', error);
  }
  return NextResponse.json({ error: 'Not logged in. Please log in to the admin panel again.' }, { status: 401 });
}
