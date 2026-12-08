/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep native/server-only packages out of the bundle
  serverExternalPackages: ['pg', 'sharp'],
  images: {
    // Quality values used by <Image quality={...}> (Next.js 16 requires listing them)
    qualities: [70, 75],
  },
};

module.exports = nextConfig;
