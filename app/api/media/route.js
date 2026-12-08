import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getMedia, saveMedia, deleteImage } from '@/lib/mediaStore';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const section = searchParams.get('section');
  const data = await getMedia();

  if (section) {
    return NextResponse.json({ [section]: data[section] });
  }
  return NextResponse.json(data);
}

export async function PUT(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { action, section, payload } = body;
    const data = await getMedia();

    if (typeof section !== 'string' || !/^[A-Za-z]+$/.test(section)) {
      return NextResponse.json({ error: 'Section required' }, { status: 400 });
    }

    if (action === 'REORDER') {
      data[section] = payload;
    } else if (action === 'DELETE') {
      const { id } = payload;
      const removed = (data[section] || []).find((item) => item.id === id);
      data[section] = (data[section] || []).filter((item) => item.id !== id);
      if (removed) await deleteImage(removed.image);
    } else if (action === 'UPDATE_ITEM') {
      // Edit the title / category of one slide or card
      const item = (data[section] || []).find((slide) => slide.id === payload?.id);
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      if (typeof payload.title === 'string') item.title = payload.title.trim().slice(0, 100);
      if (typeof payload.category === 'string' && /^[a-z]{1,30}$/.test(payload.category)) item.category = payload.category;
    } else if (action === 'UPDATE_SINGLE') {
      // For single image sections like aboutImage, bedsImage, foodImage
      const previous = data[section];
      data[section] = payload;
      if (previous && previous !== payload) await deleteImage(previous);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    await saveMedia(data);
    revalidatePath('/');
    return NextResponse.json({ success: true, data: data[section] });
  } catch (error) {
    console.error('Error updating media:', error);
    return NextResponse.json({ error: 'Failed to update media' }, { status: 500 });
  }
}
