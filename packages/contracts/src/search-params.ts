import type { SearchQuery } from './search';

/*
 * No Zod here: pages that only build search links (the header, sign-in) import this file
 * directly (`@findspace/contracts/search-params`) and stay small.
 */

/** Results per page; "Show more" opens this many again. */
export const PAGE_SIZE = 24;

/** The one "who can stay" choice, as menus hold it. "" is no preference. */
export type Audience = '' | 'female-open' | 'female' | 'male-open' | 'male';
export const audiences: readonly Audience[] = ['', 'female-open', 'female', 'male-open', 'male'];

export function audienceOf(query: Pick<SearchQuery, 'women' | 'men'>): Audience {
  if (query.women) return query.women === 'open' ? 'female-open' : 'female';
  if (query.men) return query.men === 'open' ? 'male-open' : 'male';
  return '';
}

export function audienceQuery(audience: Audience): Pick<SearchQuery, 'women' | 'men'> {
  const how = audience.endsWith('-open') ? 'open' : '1';
  return {
    women: audience.startsWith('female') ? how : undefined,
    men: audience.startsWith('male') ? how : undefined,
  };
}

/** The URL form of a query; empty and default values are left out so links stay short. */
export function searchQueryToParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.type.length > 0) params.set('type', query.type.join(','));
  if (query.area.length > 0) params.set('area', query.area.join(','));
  if (query.near) params.set('near', query.near);
  if (query.max) params.set('max', String(query.max));
  if (query.women) params.set('women', query.women);
  else if (query.men) params.set('men', query.men);
  if (query.by) params.set('by', query.by);
  if (query.has.length > 0) params.set('has', query.has.join(','));
  if (query.sort !== 'fresh') params.set('sort', query.sort);
  if (query.unknown) params.set('unknown', query.unknown);
  if (query.shown && query.shown > PAGE_SIZE) params.set('shown', String(query.shown));
  return params;
}
