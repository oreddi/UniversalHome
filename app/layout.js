import './globals.css';
import { LanguageProvider } from '@/context/LanguageContext';
import { SITE_URL, SITE_NAME, SITE_SHORT_NAME, SITE_DESCRIPTION, SITE_IMAGE, CONTACT } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Old Age Home in Kowkur, Secunderabad, Hyderabad`,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_SHORT_NAME,
  keywords: [
    'old age home in Hyderabad',
    'old age home in Secunderabad',
    'old age home Kowkur',
    'orphanage in Hyderabad',
    'old age home near me',
    'elderly care Hyderabad',
    'senior citizen home Telangana',
    'donate to old age home',
    'Annadanam donation Hyderabad',
    'Universal Orphanage and Old Age Home',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: '/',
    images: [{ url: SITE_IMAGE, alt: 'Volunteers serving food to elders at Universal Home, Hyderabad' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [SITE_IMAGE],
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: true },
  // Paste the code from Google Search Console here (Settings → Ownership verification → HTML tag)
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport = {
  themeColor: '#0284c7',
};

// Structured data so Google can show the home's name, address and phone in search and Maps results
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: SITE_NAME,
  alternateName: SITE_SHORT_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  image: `${SITE_URL}${SITE_IMAGE}`,
  description: SITE_DESCRIPTION,
  telephone: CONTACT.phone,
  address: {
    '@type': 'PostalAddress',
    streetAddress: CONTACT.street,
    addressLocality: CONTACT.city,
    addressRegion: CONTACT.region,
    postalCode: CONTACT.postalCode,
    addressCountry: CONTACT.country,
  },
  contactPoint: [
    { '@type': 'ContactPoint', telephone: CONTACT.phone, contactType: 'customer support', areaServed: 'IN', availableLanguage: ['English', 'Telugu', 'Hindi'] },
    { '@type': 'ContactPoint', telephone: CONTACT.phoneAlt, contactType: 'customer support', areaServed: 'IN' },
  ],
  areaServed: { '@type': 'City', name: 'Hyderabad' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
