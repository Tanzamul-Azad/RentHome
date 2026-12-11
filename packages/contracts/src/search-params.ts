import type { SearchQuery } from './search';

/*
 * No Zod here: pages that only build search links (the header, sign-in) import this file
 * directly (`@renthome/contracts/search-params`) and stay small.
 */

/** The URL form of a query; empty and default values are left out so links stay short. */
export function searchQueryToParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  if (query.area) params.set('area', query.area);
  if (query.max) params.set('max', String(query.max));
  if (query.women) params.set('women', query.women);
  if (query.has.length > 0) params.set('has', query.has.join(','));
  if (query.sort !== 'fresh') params.set('sort', query.sort);
  return params;
}
