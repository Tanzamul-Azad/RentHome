import 'server-only';
import {
  PAGE_SIZE,
  SearchResult,
  SearchSummary,
  searchQueryToParams,
  type ListingCard,
  type SearchQuery,
} from '@findspace/contracts';
import { serverGet } from '@/lib/server-api';

/**
 * Whether a place comes from the API's `seed_sample` data, whose ids are `s-` and a number. Drives
 * the "preview listing" note, which goes away by itself as real places replace them.
 */
export const isSample = (id: string) => /^s-\d+$/.test(id);

/** The API returns at most this many places per request. */
const API_PAGE_SIZE = 100;

/** The filters and sort of `query` as API parameters (paging is added per request). */
function filterParams(query: SearchQuery): URLSearchParams {
  const params = searchQueryToParams(query);
  params.delete('shown');
  return params;
}

/** The open results: whole pages, at least one, never past the end. */
export function openCount(query: SearchQuery, total: number): number {
  const asked = Math.ceil((query.shown ?? PAGE_SIZE) / PAGE_SIZE) * PAGE_SIZE;
  return Math.min(Math.max(asked, PAGE_SIZE), total);
}

export interface Results {
  /** The open places, in order: up to `openCount(query, total)`. */
  listings: ListingCard[];
  total: number;
  /** With a budget: places left out because their total is only a lower bound. */
  hidden: number;
}

/** The places the results page opens, fetched in API-sized pages in parallel. */
export async function searchListings(query: SearchQuery): Promise<Results> {
  const wanted = openCount(query, Number.POSITIVE_INFINITY);
  const page = (offset: number) => {
    const params = filterParams(query);
    params.set('offset', String(offset));
    params.set('limit', String(Math.min(API_PAGE_SIZE, wanted - offset)));
    return serverGet(`/v1/listings?${params}`, SearchResult);
  };
  // Keep a bounded window even for links deep into large result sets.
  const start = Math.max(0, wanted - 10 * PAGE_SIZE);
  const first = await page(start);
  if (start && first.total <= start)
    return searchListings({ ...query, shown: Math.max(1, first.total) });
  const offsets: number[] = [];
  for (
    let offset = start + API_PAGE_SIZE;
    offset < Math.min(wanted, first.total);
    offset += API_PAGE_SIZE
  ) {
    offsets.push(offset);
  }
  const rest = await Promise.all(offsets.map(page));
  return {
    listings: [first, ...rest].flatMap((result) => result.results),
    total: first.total,
    hidden: first.hiddenByUnknown,
  };
}

/** Map markers, the oldest confirmation and the counts without each filter, for all matches. */
export function searchSummary(query: SearchQuery): Promise<SearchSummary> {
  return serverGet(`/v1/listings/summary?${filterParams(query)}`, SearchSummary);
}

/**
 * For a short or empty result: the single filter whose removal brings back the most places. The
 * area goes last: someone who asked for Dhanmondi is not helped by the rest of the city.
 */
export function bestFilterToDrop(
  query: SearchQuery,
  summary: SearchSummary,
): { patch: Partial<SearchQuery>; count: number; key: string } | null {
  const candidates: { key: string; patch: Partial<SearchQuery> }[] = [
    ...(query.type.length > 0 ? [{ key: 'type', patch: { type: [] } }] : []),
    ...(query.near ? [{ key: 'near', patch: { near: undefined } }] : []),
    ...(query.max ? [{ key: 'max', patch: { max: undefined } }] : []),
    ...(query.women ? [{ key: 'women', patch: { women: undefined } }] : []),
    ...(query.men ? [{ key: 'men', patch: { men: undefined } }] : []),
    ...(query.by ? [{ key: 'by', patch: { by: undefined } }] : []),
    ...query.has.map((feature) => ({
      key: feature,
      patch: { has: query.has.filter((f) => f !== feature) },
    })),
  ];
  let best: { patch: Partial<SearchQuery>; count: number; key: string } | null = null;
  for (const candidate of candidates) {
    const count = summary.countsWithout[candidate.key] ?? 0;
    if (count > 0 && (!best || count > best.count)) best = { ...candidate, count };
  }
  const everywhere = summary.countsWithout.area ?? 0;
  if (!best && query.area.length > 0 && everywhere > 0)
    return { key: 'area', patch: { area: [] }, count: everywhere };
  return best;
}

/** How many of the closest places an empty result shows. */
const CLOSEST = 6;

/**
 * What to show when nothing matches: the cheapest places without the one filter that keeps most
 * out, or, when no single filter does, whatever is vacant in the same areas for the same people.
 */
export async function closestPlaces(
  query: SearchQuery,
  drop: { patch: Partial<SearchQuery> } | null,
): Promise<ListingCard[]> {
  if (!drop && query.area.length === 0) return [];
  const { area, women, men } = query;
  const wider: SearchQuery = drop
    ? { ...query, ...drop.patch }
    : { type: [], area, women, men, has: [], sort: 'price' };
  const params = filterParams({ ...wider, sort: 'price' });
  params.set('limit', String(CLOSEST));
  return (await serverGet(`/v1/listings?${params}`, SearchResult)).results;
}
