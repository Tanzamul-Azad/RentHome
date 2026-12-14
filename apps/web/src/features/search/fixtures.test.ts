import { existsSync } from 'node:fs';
import { samplePhoto } from '../listing/sample-photo';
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

  it('ships each demo gallery image locally and leaves other media untouched', () => {
    const photos = new Set(
      sampleListingIds.flatMap((id) => sampleListing(id, now)!.photos.map((photo) => photo.url)),
    );
    for (const url of photos) {
      const path = samplePhoto(url);
      expect(path).toMatch(/^\/sample\//);
      expect(existsSync('public' + path), path).toBe(true);
    }
    const original = 'https://example.com/owner.jpg';
    expect(samplePhoto(original)).toBe(original);
  });

  it('keeps the freshest five covers distinct and common-area shots out of covers', () => {
    const recent = [...listings]
      .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt))
      .slice(0, 5);
    expect(new Set(recent.map((l) => l.photoUrl)).size).toBe(5);
    const shared = new Set(
      sampleListingIds.flatMap((id) =>
        sampleListing(id, now)!
          .photos.filter((photo) => photo.kind !== 'room')
          .map((photo) => photo.url),
      ),
    );
    for (const l of listings) expect(shared.has(l.photoUrl), l.id).toBe(false);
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
