import { NextResponse } from 'next/server';
import { checkPassword, clearSessionCookie, createSessionCookie, isAdminConfigured, isAdminRequest } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// Is the current browser logged in?
export async function GET() {
  return NextResponse.json({ authenticated: isAdminRequest() });
}

// Log in
export async function POST(request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: 'Admin password is not set up on the server (ADMIN_PASSWORD).' }, { status: 503 });
  }

  let password = '';
  try {
    ({ password } = await request.json());
  } catch {
    // fall through with an empty password
  }

  if (!checkPassword(password)) {
    // Slow down password guessing
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }

  return createSessionCookie(NextResponse.json({ authenticated: true }));
}

// Log out
export async function DELETE() {
  return clearSessionCookie(NextResponse.json({ authenticated: false }));
}
