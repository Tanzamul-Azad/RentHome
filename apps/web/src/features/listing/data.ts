import 'server-only';
import { cacheLife } from 'next/cache';
import { blocks, ListingDetail, SearchResult, type ListingCard } from '@renthome/contracts';
import { serverFind, serverGet } from '@/lib/server-api';

/** One listing as search shows it right now, or null when it is not shown (or never existed). */
export function findListing(id: string): Promise<ListingDetail | null> {
  return serverFind(`/v1/listings/${encodeURIComponent(id)}`, ListingDetail);
}

async function keptListing(id: string): Promise<ListingDetail | null> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  return findListing(id);
}

/**
 * The same, for the page shell and metadata: refreshed every minute, and never shown when it is more
 * than five minutes old, so nobody reads a price or a rule the owner has since changed. Anything
 * that depends on the time (freshness, availability, checks) comes from `findListing` per request.
 * "Not here" is never taken from the cache: the place may have been approved a second ago, and an
 * alert is sending people to it.
 */
export async function findListingShell(id: string): Promise<ListingDetail | null> {
  return (await keptListing(id)) ?? findListing(id);
}

/** Other vacant places in the same area, freshest first. */
export async function nearbyListings(listing: ListingCard, limit = 3): Promise<ListingCard[]> {
  const area = blocks[listing.block].area;
  const result = await serverGet(`/v1/listings?area=${area}&limit=${limit + 1}`, SearchResult);
  return result.results.filter((other) => other.id !== listing.id).slice(0, limit);
}

/** What to offer when a place is gone. A page that already says "not here" never fails over this. */
export async function freshestListings(limit = 3): Promise<ListingCard[]> {
  try {
    return (await serverGet(`/v1/listings?limit=${limit}`, SearchResult)).results;
  } catch {
    return [];
  }
}
