import 'server-only';
import { blocks, ListingDetail, type ListingCard } from '@renthome/contracts';
import { sampleListing, sampleListingIds, sampleListings } from '@renthome/contracts/fixtures';

/** Every id that has a detail page, for static generation of the page shell. */
export function listingIds(): string[] {
  return sampleListingIds;
}

/** One listing, validated against the public contract, or null when it does not exist. */
export function findListing(id: string, now: Date): ListingDetail | null {
  const listing = sampleListing(id, now);
  return listing && ListingDetail.parse(listing);
}

const SHELL_REFERENCE = new Date('2026-01-01T00:00:00Z');

/**
 * The time-free part of a listing (photos, cost, facts), for the prerendered page shell and metadata.
 * Time fields in the result are not meaningful; anything time-based goes through `findListing`.
 */
export function findListingShell(id: string): ListingDetail | null {
  return findListing(id, SHELL_REFERENCE);
}

/** Other vacant places in the same area, freshest first. */
export function nearbyListings(listing: ListingCard, now: Date, limit = 3): ListingCard[] {
  const area = blocks[listing.block].area;
  return sampleListings(now)
    .filter((other) => other.id !== listing.id && blocks[other.block].area === area)
    .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt))
    .slice(0, limit);
}
