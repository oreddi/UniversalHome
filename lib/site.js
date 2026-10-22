// Central SEO details. Set NEXT_PUBLIC_SITE_URL to the real domain (e.g. https://universalhome.org) when hosting.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
).replace(/\/$/, '');

export const SITE_NAME = 'Universal Orphanage & Old Age Home';
export const SITE_SHORT_NAME = 'Universal Home';
export const SITE_DESCRIPTION =
  'Universal Orphanage and Old Age Home in Kowkur, Secunderabad, Hyderabad is a non-profit home giving abandoned and needy elders and children shelter, nutritious meals, clothing and loving 24/7 care. Visit us or donate via UPI.';
export const SITE_IMAGE = '/realUploads/ServingFoodforOldPeople.jpeg';

export const CONTACT = {
  phone: '+91-9398861612',
  phoneAlt: '+91-8790286833',
  street: 'Flat No. 5, Block No. 3, RGK Bharathi Nagar, Kowkur',
  city: 'Hyderabad',
  region: 'Telangana',
  postalCode: '500010',
  country: 'IN',
};

// Builds per-page metadata with matching Open Graph / Twitter tags and a canonical URL
export function pageMetadata({ title, description, path }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    // Next.js replaces (not merges) openGraph/twitter from the root layout, so repeat the shared fields
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      title: `${title} | ${SITE_SHORT_NAME}`,
      description,
      url: path,
      images: [{ url: SITE_IMAGE, alt: 'Volunteers serving food to elders at Universal Home, Hyderabad' }],
    },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE_SHORT_NAME}`, description, images: [SITE_IMAGE] },
  };
}
