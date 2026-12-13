import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  transpilePackages: ['@renthome/ui', '@renthome/i18n', '@renthome/contracts'],
  images: {
    // AVIF first (about a third smaller than WebP on photos), WebP for browsers without it.
    formats: ['image/avif', 'image/webp'],
    // 60 for listing-card photos (small on screen, the search page's LCP); 75 elsewhere.
    qualities: [60, 75],
    // Sample listing photos while data comes from fixtures. The API's media CDN is added here later.
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
  async rewrites() {
    // The browser reaches the Django API through this origin, so its session and CSRF cookies stay
    // first-party. API_URL is the API's address as this server sees it (see .env.example).
    const api = process.env.API_URL;
    return api ? [{ source: '/api/:path*', destination: `${api}/:path*` }] : [];
  },
  async redirects() {
    // English is the default language (ADR 0006): the root opens the English landing page.
    return [{ source: '/', destination: '/en', permanent: false }];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
