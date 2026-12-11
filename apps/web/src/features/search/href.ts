import type { SearchQuery } from '@renthome/contracts';
import { searchQueryToParams } from '@renthome/contracts/search-params';
import type { Locale } from '@renthome/i18n/locales';

/** A search URL for `locale`, with `patch` applied on top of the current query. */
export function searchHref(
  locale: Locale,
  query: SearchQuery,
  patch: Partial<SearchQuery> = {},
): string {
  const params = searchQueryToParams({ ...query, ...patch }).toString();
  return params ? `/${locale}/search?${params}` : `/${locale}/search`;
}
