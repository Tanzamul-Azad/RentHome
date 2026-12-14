import 'server-only';
import { cacheLife } from 'next/cache';
import { blocks, ListingDetail, SearchResult, type ListingCard } from '@renthome/contracts';
import { serverFind, serverGet } from '@/lib/server-api';

/** One listing as search shows it right now, or null when it is not shown (or never existed). */
export function findListing(id: string): Promise<ListingDetail | null> {
  return serverFind(`/v1/listings/${encodeURIComponent(id)}`, ListingDetail);
}

/**
 * The same, kept for a minute, for the page shell and metadata. Anything that depends on the time
 * (freshness, availability, checks) is rendered from `findListing` per request.
 */
export async function findListingShell(id: string): Promise<ListingDetail | null> {
  'use cache';
  cacheLife('minutes');
  return findListing(id);
}

/** Other vacant places in the same area, freshest first. */
export async function nearbyListings(listing: ListingCard, limit = 3): Promise<ListingCard[]> {
  const area = blocks[listing.block].area;
  const result = await serverGet(`/v1/listings?area=${area}&limit=${limit + 1}`, SearchResult);
  return result.results.filter((other) => other.id !== listing.id).slice(0, limit);
}
