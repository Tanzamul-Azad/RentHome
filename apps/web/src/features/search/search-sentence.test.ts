import { describe, expect, it } from 'vitest';
import type { SearchQuery } from '@renthome/contracts';
import bn from '@renthome/i18n/messages/bn';
import en from '@renthome/i18n/messages/en';
import siteBn from '@renthome/i18n/messages/site.bn';
import siteEn from '@renthome/i18n/messages/site.en';
import type { Dictionary } from '@/i18n/dictionary';
import { alertQuery, searchSentence } from './search-sentence';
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
