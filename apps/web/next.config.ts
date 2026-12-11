import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  transpilePackages: ['@renthome/ui', '@renthome/i18n', '@renthome/contracts'],
  images: {
    // Sample listing photos while data comes from fixtures. The API's media CDN is added here later.
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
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
