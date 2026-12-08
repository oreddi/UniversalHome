import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ARRAY_SECTIONS, getMedia, saveMedia, saveImage, deleteImage } from '@/lib/mediaStore';
import { requireAdmin } from '@/lib/adminAuth';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const formData = await request.formData();
    const file = formData.get('image');
    const section = formData.get('section'); // e.g. 'heroSlides', 'aboutImage'
    const replaceId = formData.get('replaceId'); // optional: swap the photo of an existing slide in place

    if (!file || !section) {
      return NextResponse.json({ error: 'File and section required.' }, { status: 400 });
    }
    if (typeof file === 'string' || !file.type?.startsWith('image/')) {
      return NextResponse.json({ error: 'Please choose an image file.' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Image is too large (max 15 MB).' }, { status: 400 });
    }
    if (!/^[A-Za-z]+$/.test(section)) {
      return NextResponse.json({ error: 'Invalid section.' }, { status: 400 });
    }

    const imageUrl = await saveImage(file);
    const mediaData = await getMedia();

    if (ARRAY_SECTIONS.includes(section) && replaceId) {
      const item = (mediaData[section] || []).find((slide) => slide.id === replaceId);
      if (!item) {
        await deleteImage(imageUrl);
        return NextResponse.json({ error: 'Image to replace was not found.' }, { status: 404 });
      }
      const previous = item.image;
      item.image = imageUrl;
      await deleteImage(previous);
    } else if (ARRAY_SECTIONS.includes(section)) {
      if (!mediaData[section]) mediaData[section] = [];
      mediaData[section].push({
        id: Date.now().toString(),
        image: imageUrl,
        order: mediaData[section].length,
        title: '',
        category: 'care', // Default gallery filter; the admin can change it
      });
    } else {
      // Single image update (e.g., aboutImage, bedsImage)
      const previous = mediaData[section];
      mediaData[section] = imageUrl;
      if (previous) await deleteImage(previous);
    }

    await saveMedia(mediaData);
    revalidatePath('/');
    return NextResponse.json({ success: true, data: mediaData[section] });
  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
