import { describe, expect, it } from 'vitest';
import type { TravelMode } from '@findspace/contracts';
import { differences } from './compare-facts';

const place = (monthly: number, moveIn: number | null, minutes: number, partial = false) => ({
  cost: { monthly, moveIn, monthlyIsPartial: partial },
  listing: {
    commutes: [{ to: 'bracu' as const, minutes, mode: 'bus' as TravelMode }],
  },
});

describe('differences', () => {
  it('names the cheaper and the closer place', () => {
    expect(differences(place(5800, 11600, 30), place(6600, 11000, 12))).toEqual([
      { kind: 'monthly', better: 0, amount: 800 },
      { kind: 'moveIn', better: 1, amount: 600 },
      { kind: 'closer', better: 1, minutes: 18, to: 'bracu' },
    ]);
  });

  it('says nothing about money while a cost is unknown', () => {
    expect(differences(place(5800, 11600, 30), place(5000, 9000, 30, true))).toEqual([]);
  });

  it('leaves out an unknown advance and a trip a few minutes longer', () => {
    expect(differences(place(5800, null, 30), place(5800, 9000, 27))).toEqual([]);
  });
});
