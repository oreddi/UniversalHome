import { NextResponse } from 'next/server';
import { checkPassword, clearSessionCookie, createSessionCookie, isAdminConfigured, isAdminRequest } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// Is the current browser logged in?
export async function GET() {
  try {
    return NextResponse.json({ authenticated: await isAdminRequest() });
  } catch (error) {
    console.error('Session check failed', error);
    return NextResponse.json({ authenticated: false });
  }
}

// Log in
export async function POST(request) {
  let password = '';
  try {
    ({ password } = await request.json());
  } catch {
    // fall through with an empty password
  }

  try {
    if (!(await isAdminConfigured())) {
      return NextResponse.json({ error: 'Admin password is not set up on the server (ADMIN_PASSWORD).' }, { status: 503 });
    }
    if (!(await checkPassword(password))) {
      // Slow down password guessing
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
    }
    return await createSessionCookie(NextResponse.json({ authenticated: true }));
  } catch (error) {
    console.error('Login failed', error);
    return NextResponse.json({ error: 'Could not log in right now. Please try again.' }, { status: 500 });
  }
}

// Log out
export async function DELETE() {
  return clearSessionCookie(NextResponse.json({ authenticated: false }));
}
