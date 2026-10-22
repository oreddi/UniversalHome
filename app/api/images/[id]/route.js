import { NextResponse } from 'next/server';
import { readImage } from '@/lib/mediaStore';
import { isMongoEnabled } from '@/lib/mongodb';

export async function GET(request, { params }) {
  if (!isMongoEnabled) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try {
    const image = await readImage(params.id);
    if (!image) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return new NextResponse(image.buffer, {
      headers: {
        'Content-Type': image.contentType,
        // Image ids never change, so browsers and CDNs can cache forever
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Image read failed', error);
    return NextResponse.json({ error: 'Failed to load image' }, { status: 500 });
  }
}
