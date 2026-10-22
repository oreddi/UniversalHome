import HomePage from '@/components/HomePage';
import { getMedia } from '@/lib/mediaStore';

// Re-read slides at most once a minute; admin changes refresh it immediately via revalidatePath
export const revalidate = 60;

export default async function Page() {
  const media = await getMedia();
  return <HomePage heroSlides={media.heroSlides} />;
}
