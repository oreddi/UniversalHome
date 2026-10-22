import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ARRAY_SECTIONS, getMedia, saveMedia, saveImage, deleteImage } from '@/lib/mediaStore';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('image');
    const section = formData.get('section'); // e.g. 'heroSlides', 'aboutImage'

    if (!file || !section) {
      return NextResponse.json({ error: 'File and section required.' }, { status: 400 });
    }

    const imageUrl = await saveImage(file);
    const mediaData = await getMedia();

    if (ARRAY_SECTIONS.includes(section)) {
      if (!mediaData[section]) mediaData[section] = [];
      mediaData[section].push({
        id: Date.now().toString(),
        image: imageUrl,
        order: mediaData[section].length,
        title: 'New Image',
        category: 'living', // Default fallback for gallery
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
