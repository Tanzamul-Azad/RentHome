import { describe, expect, it } from 'vitest';
import { costOf, PAGE_SIZE, type SearchQuery } from '@renthome/contracts';
import { findListings, hiddenByUnknown, openCount } from './data';
import { searchHref } from './href';

const now = new Date('2026-12-11T12:00:00+06:00');
const query = (patch: Partial<SearchQuery> = {}): SearchQuery => ({
  has: [],
  sort: 'fresh',
  ...patch,
});

describe('budget and unknown costs', () => {
  it('leaves out places whose total is only a lower bound, unless asked for', () => {
    const strict = findListings(query({ max: 7000 }), now);
    expect(strict.every((listing) => !costOf(listing).monthlyIsPartial)).toBe(true);
    expect(strict.every((listing) => costOf(listing).monthly <= 7000)).toBe(true);

    const withUnknown = findListings(query({ max: 7000, unknown: '1' }), now);
    expect(withUnknown.some((listing) => costOf(listing).monthlyIsPartial)).toBe(true);
    expect(hiddenByUnknown(query({ max: 7000 }), now)).toBe(withUnknown.length - strict.length);
  });

  it('hides nothing without a budget, or once unknown costs are shown', () => {
    expect(hiddenByUnknown(query(), now)).toBe(0);
    expect(hiddenByUnknown(query({ max: 7000, unknown: '1' }), now)).toBe(0);
    const all = findListings(query(), now);
    expect(all.some((listing) => costOf(listing).monthlyIsPartial)).toBe(true);
  });
});

describe('pages of results', () => {
  it('opens whole pages, at least one, never past the end', () => {
    expect(openCount(query(), 57)).toBe(PAGE_SIZE);
    expect(openCount(query({ shown: 40 }), 57)).toBe(40);
    expect(openCount(query({ shown: 35 }), 57)).toBe(40);
    expect(openCount(query({ shown: 80 }), 57)).toBe(57);
    expect(openCount(query(), 7)).toBe(7);
  });

  it('starts again at the first page when the search changes', () => {
    const paged = query({ type: 'seat', shown: 40 });
    expect(searchHref('en', paged, { area: 'rampura' })).toBe('/en/search?type=seat&area=rampura');
    expect(searchHref('en', paged, { shown: 60 })).toBe('/en/search?type=seat&shown=60');
  });
});
