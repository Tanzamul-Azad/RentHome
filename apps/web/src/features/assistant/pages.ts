import type { SitePage } from '@findspace/contracts/assistant';
import type { Locale } from '@findspace/i18n/locales';

const paths: Record<SitePage, string> = {
  search: '/search',
  saved: '/me/saved',
  messages: '/messages',
  account: '/me',
  host: '/host',
  post: '/list',
  help: '/help',
  write: '/help#write',
  report: '/help#report',
  safety: '/safety',
  about: '/about',
  terms: '/terms',
  privacy: '/privacy',
  signin: '/signin',
  signup: '/signup',
};

/** Where a page the assistant names is. A report started on a home's page already names the home. */
export function pageHref(locale: Locale, page: SitePage, listing: string | null): string {
  if (page === 'report' && listing) return `/${locale}/help?listing=${listing}#report`;
  return `/${locale}${paths[page]}`;
}
