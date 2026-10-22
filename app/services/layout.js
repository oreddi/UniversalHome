import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Elderly Care Services',
  description: 'Care services at Universal Orphanage and Old Age Home, Hyderabad: shelter, nutritious meals, personal care, medical support and companionship for elders in need.',
  path: '/services',
});

export default function Layout({ children }) {
  return children;
}
