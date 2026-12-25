import { describe, expect, it } from 'vitest';
import { byDistance, type AreaRow } from './landing-areas';

const row = (id: string, vacant: number, du?: number): AreaRow => ({
  id,
  name: id,
  center: [90.4, 23.7],
  vacant,
  minutes: du === undefined ? {} : { du },
});

describe('byDistance', () => {
  it('puts areas with something vacant first, the nearest on top', () => {
    const rows = [row('far', 2, 40), row('empty', 0, 5), row('near', 1, 15)];
    expect(byDistance(rows, 'du').map(({ id }) => id)).toEqual(['near', 'far', 'empty']);
  });

  it('keeps the order when no travel times are known', () => {
    const rows = [row('a', 1), row('b', 1), row('c', 1)];
    expect(byDistance(rows, 'nsu').map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });
});
