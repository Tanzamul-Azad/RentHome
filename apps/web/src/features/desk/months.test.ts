import { describe, expect, it } from 'vitest';
import { dhakaDay, shiftMonth } from './months';

describe('shiftMonth', () => {
  it('crosses a new year both ways', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  });
});

describe('dhakaDay', () => {
  it('is already tomorrow in Dhaka late in the UTC evening', () => {
    expect(dhakaDay(Date.parse('2026-12-31T19:00:00Z'))).toBe('2027-01-01');
  });
});
