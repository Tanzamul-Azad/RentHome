import type { SearchQuery } from './search';

/*
 * No Zod here: pages that only build search links (the header, sign-in) import this file
 * directly (`@renthome/contracts/search-params`) and stay small.
 */

/** Results per page; "Show more" opens this many again. */
export const PAGE_SIZE = 20;

/** The URL form of a query; empty and default values are left out so links stay short. */
export function searchQueryToParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  if (query.area) params.set('area', query.area);
  if (query.max) params.set('max', String(query.max));
  if (query.women) params.set('women', query.women);
  else if (query.men) params.set('men', '1');
  if (query.by) params.set('by', query.by);
  if (query.has.length > 0) params.set('has', query.has.join(','));
  if (query.sort !== 'fresh') params.set('sort', query.sort);
  if (query.unknown) params.set('unknown', query.unknown);
  if (query.shown && query.shown > PAGE_SIZE) params.set('shown', String(query.shown));
  return params;
}
