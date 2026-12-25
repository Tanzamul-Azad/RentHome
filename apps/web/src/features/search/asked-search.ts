import 'server-only';
import { parseSearchQuery } from '@renthome/contracts';

/** Only allow structured filters in addresses. Raw words stay in the search input. */
export function askedSearch(params: Record<string, string | string[] | undefined>) {
  return parseSearchQuery(params);
}
