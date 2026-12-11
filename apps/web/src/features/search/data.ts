import 'server-only';
import { blocks, costOf, type ListingCard, type SearchQuery } from '@renthome/contracts';
import { sampleListings } from '@renthome/contracts/fixtures';

/** True while results come from fixtures. Drives the "sample listings" notice; false once the API is wired. */
export const usingSampleData = true;

function matches(listing: ListingCard, query: SearchQuery): boolean {
  if (query.type && listing.category !== query.type) return false;
  if (query.area && blocks[listing.block].area !== query.area) return false;
  if (query.max && costOf(listing).monthly > query.max) return false;
  if (query.women && listing.gender !== 'female') return false;
  return query.has.every((feature) => listing.features.includes(feature));
}

function compare(sort: SearchQuery['sort']) {
  return (a: ListingCard, b: ListingCard) =>
    sort === 'price'
      ? costOf(a).monthly - costOf(b).monthly
      : Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt);
}

export function findListings(query: SearchQuery, now: Date): ListingCard[] {
  return sampleListings(now)
    .filter((listing) => matches(listing, query))
    .sort(compare(query.sort));
}

/** For an empty result: the single filter whose removal brings back the most places. */
export function bestFilterToDrop(
  query: SearchQuery,
  now: Date,
): { patch: Partial<SearchQuery>; count: number; key: string } | null {
  const candidates: { key: string; patch: Partial<SearchQuery> }[] = [
    ...(query.type ? [{ key: 'type', patch: { type: undefined } }] : []),
    ...(query.area ? [{ key: 'area', patch: { area: undefined } }] : []),
    ...(query.max ? [{ key: 'max', patch: { max: undefined } }] : []),
    ...(query.women ? [{ key: 'women', patch: { women: undefined } }] : []),
    ...query.has.map((feature) => ({
      key: feature,
      patch: { has: query.has.filter((f) => f !== feature) },
    })),
  ];
  let best: { patch: Partial<SearchQuery>; count: number; key: string } | null = null;
  for (const candidate of candidates) {
    const count = findListings({ ...query, ...candidate.patch }, now).length;
    if (count > 0 && (!best || count > best.count)) best = { ...candidate, count };
  }
  return best;
}
