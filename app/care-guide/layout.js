import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Care Guide for Families',
  description: 'A simple guide for families on how Universal Orphanage and Old Age Home, Hyderabad cares for elders: daily routine, meals, health support and how admission works.',
  path: '/care-guide',
});

export default function Layout({ children }) {
  return children;
}
