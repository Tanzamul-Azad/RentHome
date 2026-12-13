import { describe, expect, it } from 'vitest';
import { parseSearchQuery, type SearchQuery, type SearchSummary } from '@renthome/contracts';
import bn from '@renthome/i18n/messages/bn';
import en from '@renthome/i18n/messages/en';
import siteBn from '@renthome/i18n/messages/site.bn';
import siteEn from '@renthome/i18n/messages/site.en';
import type { Dictionary } from '@/i18n/dictionary';
import { alertQuery, searchSentence } from './search-sentence';
import { sampleListings, sampleAvailableFrom } from '@renthome/contracts/fixtures';
import { mapBlocks } from './map-blocks';
import { countMatches, noChoice, sheetHref } from './facet-count';
import { whyItMatches } from './why-it-matches';

const query = (patch: Partial<SearchQuery> = {}): SearchQuery => ({
  has: [],
  sort: 'fresh',
  ...patch,
});
const tEn: Dictionary = { ...en, ...siteEn };
const tBn: Dictionary = { ...bn, ...siteBn };

describe('the search as a sentence', () => {
  it('reads naturally in English and Bangla', () => {
    const q = query({
      type: 'seat',
      area: 'rampura',
      max: 7000,
      women: '1',
      has: ['wifi', 'lift'],
    });
    expect(searchSentence(q, 'en', tEn)).toBe(
      'Seats in Rampura, up to ৳7,000 a month, women only, with Wi-Fi and Lift',
    );
    expect(searchSentence(q, 'bn', tBn)).toMatch(/^রামপুরা এলাকায় সিট, মাসে ৳৭,০০০ পর্যন্ত/);
  });

  it('names the whole pilot area when no area is chosen', () => {
    expect(searchSentence(query(), 'en', tEn)).toBe('Places in Rampura, Banasree and Aftabnagar');
  });

  it('watches the filters only, not paging, order or the unknown-cost choice', () => {
    expect(alertQuery(query({ type: 'room', sort: 'price', shown: 40, unknown: '1' }))).toBe(
      'type=room',
    );
  });
});

describe('why a place matches', () => {
  const base = { rent: 5000, serviceCharge: 500, utilitiesEstimate: 500 } as const;
  const listing = (patch: object) => ({ ...base, ...patch }) as Parameters<typeof whyItMatches>[0];

  it('says how far under the budget it is, or that it is at the budget', () => {
    expect(whyItMatches(listing({}), query({ max: 7000 }), 'en', tEn.search.why)).toEqual([
      '৳1,000 under your budget',
    ]);
    expect(whyItMatches(listing({}), query({ max: 6000 }), 'en', tEn.search.why)).toEqual([
      'Within your budget',
    ]);
  });

  it('never claims a place with an unknown cost is under budget', () => {
    const partial = listing({ utilitiesEstimate: null });
    expect(whyItMatches(partial, query({ max: 9000, unknown: '1' }), 'en', tEn.search.why)).toEqual(
      ['May fit your budget: a cost is unknown'],
    );
  });

  it('says nothing when no budget or women-only filter is on', () => {
    expect(whyItMatches(listing({}), query({ type: 'seat' }), 'en', tEn.search.why)).toEqual([]);
  });
});

describe('search consistency across cards, alerts, the phone sheet and the map', () => {
  const now = new Date('2026-12-11T18:01:00Z');
  const listings = sampleListings(now);
  it('preserves a single audience and a valid date through the sheet and alert', () => {
    const choice = { ...noChoice, audience: 'male', by: '2026-12-13' };
    const href = sheetHref('/en/search', 'sort=price', choice);
    const q = parseSearchQuery(
      Object.fromEntries(new URL(href, 'https://example.test').searchParams),
    );
    expect(parseSearchQuery({ audience: 'male' }).men).toBe('1');
    expect(parseSearchQuery({ audience: 'female' }).women).toBe('1');
    expect(alertQuery(q)).toBe('men=1&by=2026-12-13');
    expect(whyItMatches(listings[0]!, q, 'en', tEn.search.why)).toEqual(['Men only']);
    expect(parseSearchQuery({ women: '1', men: '1' }).men).toBeUndefined();
    expect(parseSearchQuery({ by: '2026-02-30' }).by).toBeUndefined();
    const facets = listings.flatMap((l) => {
      const date = sampleAvailableFrom(l.id, now);
      return date
        ? [{ area: '', monthly: 0, partial: false, gender: l.gender, features: l.features, date }]
        : [];
    });
    const expected = facets.filter((f) => f.gender === 'male' && f.date <= '2026-12-13').length;
    expect(expected).toBeGreaterThan(0);
    expect(countMatches(facets, choice, false)).toBe(expected);
  });
  it('uses Dhaka midnight for sample move-in dates', () => {
    expect(sampleAvailableFrom('s-101', new Date('2026-12-11T17:59:00Z'))).toBe('2026-12-11');
    expect(sampleAvailableFrom('s-101', now)).toBe('2026-12-12');
  });
  it('shows a lower bound even for one result with an unknown cost', () => {
    const summary = (monthly: number, monthlyIsPartial: boolean, count = 1): SearchSummary => ({
      blocks: [
        { block: 'east-rampura', count, monthly, monthlyIsPartial, firstIndex: 23, firstId: 's-9' },
      ],
      oldestConfirmedAt: null,
      countsWithout: {},
    });
    const block = mapBlocks(summary(6000, true), 'en', tEn, query())[0]!;
    expect(block.price).toBe('from ৳6,000');
    expect(block.label).toContain(block.price);
    expect(block.href).toBe('/en/search?shown=40#result-s-9');
    const bangla = mapBlocks(summary(6000, true), 'bn', tBn, query())[0]!;
    expect(bangla.price).toBe('৳৬,০০০ থেকে');
    expect(bangla.label).toContain(bangla.price);
    expect(mapBlocks(summary(6000, false), 'en', tEn, query())[0]?.price).toBe('৳6,000');
    expect(mapBlocks(summary(6000, false, 2), 'en', tEn, query())[0]?.price).toBe('from ৳6,000');
  });
});
