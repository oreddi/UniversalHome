import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Facilities & Living Spaces',
  description: 'Facilities at Universal Orphanage and Old Age Home, Kowkur, Hyderabad: clean rooms and beds, hygienic dining, prayer hall and safe spaces for elders and children.',
  path: '/facilities',
});

export default function Layout({ children }) {
  return children;
}
