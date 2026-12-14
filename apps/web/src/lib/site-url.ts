import 'server-only';

/** The public address of the site, for absolute links (sitemap, robots). See .env.example. */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}
