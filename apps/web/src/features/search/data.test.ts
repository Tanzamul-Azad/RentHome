import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, type SearchQuery, type SearchSummary } from '@findspace/contracts';
import { bestFilterToDrop, openCount } from './data';
import { searchHref } from './href';

const query = (patch: Partial<SearchQuery> = {}): SearchQuery => ({
  type: [],
  area: [],
  has: [],
  sort: 'fresh',
  ...patch,
});

describe('the filter to drop', () => {
  const summary = (countsWithout: Record<string, number>): SearchSummary => ({
    blocks: [],
    oldestConfirmedAt: null,
    countsWithout,
  });

  it('picks the filter whose removal brings back the most places', () => {
    const q = query({ type: ['seat'], max: 5000, has: ['lift'] });
    expect(bestFilterToDrop(q, summary({ type: 3, max: 9, lift: 4 }))).toEqual({
      key: 'max',
      count: 9,
      patch: { max: undefined },
    });
    expect(bestFilterToDrop(q, summary({ type: 0, max: 0, lift: 2 }))?.patch).toEqual({ has: [] });
  });

  it('gives up the area only when nothing else helps', () => {
    const q = query({ area: ['dhanmondi'], max: 5000 });
    expect(bestFilterToDrop(q, summary({ area: 40, max: 3 }))?.key).toBe('max');
    expect(bestFilterToDrop(q, summary({ area: 40, max: 0 }))).toEqual({
      key: 'area',
      count: 40,
      patch: { area: [] },
    });
  });

  it('offers nothing when no single removal helps', () => {
    expect(bestFilterToDrop(query({ area: ['rampura'] }), summary({ area: 0 }))).toBeNull();
    expect(bestFilterToDrop(query(), summary({}))).toBeNull();
  });
});

describe('pages of results', () => {
  it('opens whole pages, at least one, never past the end', () => {
    expect(openCount(query(), 57)).toBe(PAGE_SIZE);
    expect(openCount(query({ shown: 48 }), 57)).toBe(48);
    expect(openCount(query({ shown: 35 }), 57)).toBe(48);
    expect(openCount(query({ shown: 80 }), 57)).toBe(57);
    expect(openCount(query(), 7)).toBe(7);
  });

  it('starts again at the first page when the search changes', () => {
    const paged = query({ type: ['seat'], shown: 40 });
    expect(searchHref('en', paged, { area: ['rampura'] })).toBe(
      '/en/search?type=seat&area=rampura',
    );
    expect(searchHref('en', paged, { shown: 60 })).toBe('/en/search?type=seat&shown=60');
  });
});
