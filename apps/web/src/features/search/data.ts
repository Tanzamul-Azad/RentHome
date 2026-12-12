import 'server-only';
import { blocks, costOf, PAGE_SIZE, type ListingCard, type SearchQuery } from '@renthome/contracts';
import { sampleAvailableFrom, sampleListings } from '@renthome/contracts/fixtures';

/** True while results come from fixtures. Drives the "sample listings" notice; false once the API is wired. */
export const usingSampleData = true;

function matches(listing: ListingCard, query: SearchQuery, now: Date): boolean {
  if (query.type && listing.category !== query.type) return false;
  if (query.area && blocks[listing.block].area !== query.area) return false;
  if (query.max) {
    const cost = costOf(listing);
    if (cost.monthly > query.max) return false;
    // A lower bound under budget may still be over it: left out unless asked for (§10.1).
    if (cost.monthlyIsPartial && !query.unknown) return false;
  }
  if (query.women && listing.gender !== 'female') return false;
  if (query.men && listing.gender !== 'male') return false;
  if (query.by) {
    const available = sampleAvailableFrom(listing.id, now);
    if (!available || available > query.by) return false;
  }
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
    .filter((listing) => matches(listing, query, now))
    .sort(compare(query.sort));
}

/** How many more places a budget search would show if unknown costs were included. */
export function hiddenByUnknown(query: SearchQuery, now: Date): number {
  if (!query.max || query.unknown) return 0;
  return findListings({ ...query, unknown: '1' }, now).length - findListings(query, now).length;
}

/** The open results: whole pages, at least one, never past the end. */
export function openCount(query: SearchQuery, total: number): number {
  const asked = Math.ceil((query.shown ?? PAGE_SIZE) / PAGE_SIZE) * PAGE_SIZE;
  return Math.min(Math.max(asked, PAGE_SIZE), total);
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
    ...(query.men ? [{ key: 'men', patch: { men: undefined } }] : []),
    ...(query.by ? [{ key: 'by', patch: { by: undefined } }] : []),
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
