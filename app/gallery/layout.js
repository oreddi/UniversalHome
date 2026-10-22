import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Photo Gallery',
  description: 'Photos of daily life at Universal Orphanage and Old Age Home, Kowkur, Hyderabad: meals, prayers, activities and the clean, safe home our elders and children share.',
  path: '/gallery',
});

export default function Layout({ children }) {
  return children;
}
