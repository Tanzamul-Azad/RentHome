import { describe, expect, it } from 'vitest';
import { ListingCard, ListingDetail } from '@renthome/contracts';
import { sampleListing, sampleListingIds, sampleListings } from '@renthome/contracts/fixtures';

const now = new Date('2026-12-11T12:00:00+06:00');

describe('sample listings', () => {
  const listings = sampleListings(now);

  it('are enough to page through and every one matches the contract', () => {
    expect(listings.length).toBeGreaterThan(40);
    for (const listing of listings)
      expect(ListingCard.safeParse(listing).success, listing.id).toBe(true);
  });

  it('have unique ids, and every id opens a valid detail page', () => {
    expect(new Set(sampleListingIds).size).toBe(sampleListingIds.length);
    for (const id of sampleListingIds) {
      const detail = sampleListing(id, now);
      expect(detail, id).not.toBeNull();
      expect(ListingDetail.safeParse(detail).success, id).toBe(true);
    }
  });

  it('come out the same on every run, so pages and tests are stable', () => {
    expect(sampleListings(now)).toEqual(listings);
  });

  it('confirm every place in the past, and generated ones carry the owner-permission check', () => {
    for (const listing of listings) {
      expect(Date.parse(listing.confirmedAt), listing.id).toBeLessThanOrEqual(now.getTime());
    }
    const generated = listings.filter((listing) => Number(listing.id.slice(2)) >= 110);
    expect(generated.length).toBe(48);
    for (const listing of generated) {
      expect(
        listing.checks.map((check) => check.kind),
        listing.id,
      ).toContain('owner_permission');
    }
  });
});
