/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Fast refresh & optimization settings
  experimental: {
    optimizePackageImports: ['lucide-react'],
    // Keep native/server-only packages out of the webpack bundle
    serverComponentsExternalPackages: ['pg', 'sharp'],
  },
};

module.exports = nextConfig;
