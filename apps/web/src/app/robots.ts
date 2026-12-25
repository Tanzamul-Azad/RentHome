import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { siteUrl, isPreview } from '@/lib/site';

/** Public pages may be indexed; personal pages, drafts, sign-in and the API may not. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (isPreview()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/*/me/', '/*/signin', '/*/signup', '/*/list/', '/*/host', '/*/admin'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
