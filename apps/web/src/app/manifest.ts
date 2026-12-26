import type { MetadataRoute } from 'next';
import en from '@findspace/i18n/messages/en';
import landing from '@findspace/i18n/messages/landing.en';

/** Install details for phones ("Add to home screen"). English is the default language (ADR 0006). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: en.common.brand,
    short_name: en.common.brand,
    description: landing.landing.metaDescription,
    start_url: '/en',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1a3358',
    icons: [
      { src: '/icons/findspace-icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
