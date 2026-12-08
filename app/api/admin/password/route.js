import { NextResponse } from 'next/server';
import { isDbEnabled } from '@/lib/db';
import { checkPassword, createSessionCookie, MIN_PASSWORD_LENGTH, requireAdmin, setPassword } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// Change the admin password (must be logged in and know the current password)
export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!isDbEnabled) {
    return NextResponse.json({ error: 'Changing the password needs the database to be connected.' }, { status: 503 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    // handled by the checks below
  }
  const { currentPassword, newPassword } = body;

  if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.` }, { status: 400 });
  }
  if (newPassword.length > 200) {
    return NextResponse.json({ error: 'New password is too long.' }, { status: 400 });
  }

  try {
    if (!(await checkPassword(currentPassword))) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }

    await setPassword(newPassword);
    // The old session is now invalid; give this browser a fresh one
    return await createSessionCookie(NextResponse.json({ success: true }));
  } catch (error) {
    console.error('Password change failed', error);
    return NextResponse.json({ error: 'Could not change the password. Please try again.' }, { status: 500 });
  }
}
