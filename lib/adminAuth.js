import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

// The admin password lives only on the server, in the ADMIN_PASSWORD environment variable.
// After login the browser gets a signed, httpOnly session cookie; every write API checks it.
// Changing ADMIN_PASSWORD logs out every existing session.

const COOKIE_NAME = 'uh_admin';
const SESSION_SECONDS = 60 * 60 * 12; // 12 hours

function getPassword() {
  return process.env.ADMIN_PASSWORD || '';
}

function sign(value) {
  return crypto.createHmac('sha256', `uh-admin:${getPassword()}`).update(value).digest('hex');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function isAdminConfigured() {
  return getPassword().length >= 8;
}

export function checkPassword(input) {
  if (!isAdminConfigured() || typeof input !== 'string') return false;
  // Compare hashes so the comparison time does not depend on the password length
  const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');
  return safeEqual(hash(input), hash(getPassword()));
}

export function createSessionCookie(response) {
  const expires = Date.now() + SESSION_SECONDS * 1000;
  const value = `${expires}.${sign(String(expires))}`;
  response.cookies.set(COOKIE_NAME, value, {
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

export function isAdminRequest() {
  if (!isAdminConfigured()) return false;
  const value = cookies().get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [expires, signature] = value.split('.');
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(expires));
}

// Use at the top of a protected route: `const denied = requireAdmin(); if (denied) return denied;`
export function requireAdmin() {
  if (isAdminRequest()) return null;
  return NextResponse.json({ error: 'Not logged in. Please log in to the admin panel again.' }, { status: 401 });
}
