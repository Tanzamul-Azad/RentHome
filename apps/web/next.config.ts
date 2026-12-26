import type { NextConfig } from 'next';

// Sent with every page. The content policy limits where the page may be framed, which base URL and
// plugins it may use and where forms may post; scripts, styles and media keep their own sources.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Browsers ignore this over plain HTTP, so it is safe in development.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  transpilePackages: ['@findspace/ui', '@findspace/i18n', '@findspace/contracts'],
  images: {
    // AVIF first (about a third smaller than WebP on photos), WebP for browsers without it.
    formats: ['image/avif', 'image/webp'],
    // 60 for listing-card photos (small on screen, the search page's LCP); 75 elsewhere.
    qualities: [60, 75],
    // Sample listing photos.
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
    // Our own pictures, and photos listers uploaded (served by the rewrite below).
    localPatterns: [{ pathname: '/**', search: '' }],
  },
  async rewrites() {
    // The browser reaches the Django API through this origin, so its session and CSRF cookies stay
    // first-party. API_URL is the API's address as this server sees it (see .env.example).
    const api = process.env.API_URL;
    if (!api) return [];
    // Uploaded photos: Django serves them in development, the front web server in production.
    const media = process.env.MEDIA_ORIGIN ?? api;
    return [
      { source: '/api/:path*', destination: `${api}/:path*` },
      { source: '/media/:path*', destination: `${media}/media/:path*` },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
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
