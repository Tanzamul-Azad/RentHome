import { expect, it } from 'vitest';
import { sampleListing, sampleListings } from '@renthome/contracts/fixtures';

// Fixed so the file is stable; the API's seed command shifts every time by (its now − generatedAt).
const now = new Date('2026-12-11T06:00:00Z');

/**
 * The API's sample data (apps/api/seed/sample-listings.json) is exactly these fixtures, so pages and
 * browser tests behave the same on fixtures and on the API. After changing fixtures: `vitest -u`.
 */
it('the API seed file matches the sample listings', async () => {
  const listings = sampleListings(now).map((card) => {
    const detail = sampleListing(card.id, now);
    return {
      ...card,
      availableFrom: detail?.availableFrom ?? null,
      photos: detail?.photos ?? [],
    };
  });
  const file = `${JSON.stringify({ generatedAt: now.toISOString(), listings }, null, 2)}\n`;
  await expect(file).toMatchFileSnapshot('../../../../api/seed/sample-listings.json');
});
