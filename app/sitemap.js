import { SITE_URL } from '@/lib/site';

const PAGES = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/donate', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.8, changeFrequency: 'yearly' },
  { path: '/gallery', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/services', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/facilities', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/care-guide', priority: 0.5, changeFrequency: 'yearly' },
];

export default function sitemap() {
  const lastModified = new Date();
  return PAGES.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
