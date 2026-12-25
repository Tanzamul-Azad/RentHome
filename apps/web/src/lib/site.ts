import 'server-only';

/** Who designed and built the site: the credit in the footer, on the about page and in its metadata. */
export const developer = { name: 'Tanzamul Azad', url: 'https://tanzamul.dev' };

/** The public address of the site, for absolute links (sitemap, robots). See .env.example. */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/** Before launch the database holds example places, and the footer says so. See .env.example. */
export const isPreview = () => process.env.SITE_STAGE !== 'live';
