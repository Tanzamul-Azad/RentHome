import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blockIds, ListingCard, ListingDetail } from '@findspace/contracts';
import seed from '../../../../api/seed/sample-listings.json';
import { samplePhoto } from '../listing/sample-photo';

/** The places `seed_sample` puts in the database. Every time in the file is relative to this one. */
const { listings } = seed;
const generatedAt = Date.parse(seed.generatedAt);

describe('the sample places in the API seed', () => {
  it('match the contract, with ids of their own', () => {
    expect(new Set(listings.map((listing) => listing.id)).size).toBe(listings.length);
    for (const listing of listings) {
      expect(ListingCard.safeParse(listing).success, listing.id).toBe(true);
      expect(ListingDetail.safeParse(listing).success, listing.id).toBe(true);
    }
  });

  it('are enough to page through and reach every block', () => {
    expect(listings.length).toBeGreaterThan(40);
    expect(new Set(listings.map((listing) => listing.block))).toEqual(new Set(blockIds));
  });

  it('ship each photo locally and leave other media untouched', () => {
    const photos = new Set(listings.flatMap(({ photos }) => photos.map((photo) => photo.url)));
    for (const url of photos) {
      const path = samplePhoto(url);
      expect(path).toMatch(/^\/sample\//);
      expect(existsSync('public' + path), path).toBe(true);
    }
    const original = 'https://example.com/owner.jpg';
    expect(samplePhoto(original)).toBe(original);
  });

  it('keep the freshest five covers distinct and common-area shots out of covers', () => {
    const recent = [...listings]
      .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt))
      .slice(0, 5);
    expect(new Set(recent.map((listing) => listing.photoUrl)).size).toBe(5);
    const shared = new Set(
      listings.flatMap(({ photos }) =>
        photos.filter((photo) => photo.kind !== 'room').map((photo) => photo.url),
      ),
    );
    for (const listing of listings) expect(shared.has(listing.photoUrl), listing.id).toBe(false);
  });

  it('were confirmed and checked in the past', () => {
    for (const listing of listings) {
      expect(Date.parse(listing.confirmedAt), listing.id).toBeLessThanOrEqual(generatedAt);
      for (const check of listing.checks)
        expect(Date.parse(check.at), listing.id).toBeLessThanOrEqual(generatedAt);
    }
  });
});
