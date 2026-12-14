import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site-url';

/** Public pages may be indexed; personal pages, drafts, sign-in and the API may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/*/me/', '/*/signin', '/*/signup', '/*/list/', '/*/host', '/*/admin'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
