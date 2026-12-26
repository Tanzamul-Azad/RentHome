import type { SearchQuery } from '@findspace/contracts';
import { searchQueryToParams } from '@findspace/contracts/search-params';
import type { Locale } from '@findspace/i18n/locales';

/**
 * A search URL for `locale`, with `patch` applied on top of the current query. A changed search
 * starts again at the first page unless the patch says how many to show.
 */
export function searchHref(
  locale: Locale,
  query: SearchQuery,
  patch: Partial<SearchQuery> = {},
): string {
  const params = searchQueryToParams({ ...query, shown: undefined, ...patch }).toString();
  return params ? `/${locale}/search?${params}` : `/${locale}/search`;
}
