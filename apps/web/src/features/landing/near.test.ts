import { describe, expect, it } from 'vitest';
import { neighbourhood, vacantAround, type VacantBlock } from './near';

const block = (area: string, at: [number, number], count: number, hour: string): VacantBlock => ({
  area,
  areaName: area,
  at,
  count,
  confirmedAt: `2026-12-24T${hour}:00:00Z`,
});
const blocks = [
  block('rampura', [90.4232, 23.7618], 9, '06'),
  block('rampura', [90.4168, 23.7642], 4, '08'),
  block('aftabnagar', [90.444, 23.769], 5, '07'),
];
const places = [
  { name: 'Rampura', at: [90.4208, 23.7652] as const },
  { name: 'Dhanmondi', at: [90.3742, 23.7461] as const },
];

describe('what is vacant around a visitor', () => {
  it('counts every place when no location is given', () => {
    expect(vacantAround(null, blocks)).toEqual({
      kind: 'all',
      count: 18,
      confirmedAt: '2026-12-24T08:00:00Z',
    });
  });

  it('counts the closest area, as a search of that area would', () => {
    const here = vacantAround([90.4208, 23.7652], blocks);
    expect(here).toMatchObject({ kind: 'area', area: 'rampura', count: 13 });
    expect(here.kind === 'area' && here.km).toBeLessThan(0.6);
  });

  it('measures how far that area is', () => {
    const away = vacantAround([90.3742, 23.7461], blocks);
    expect(away).toMatchObject({ kind: 'area', area: 'rampura', count: 13 });
    expect(away.kind === 'area' && away.km).toBeCloseTo(4.8, 0);
  });

  it('shows everything to someone outside Dhaka, and says when nothing is vacant', () => {
    expect(vacantAround([91.8, 22.35], blocks).kind).toBe('all');
    expect(vacantAround([90.42, 23.76], []).kind).toBe('none');
  });

  it('names a neighbourhood only when it is close', () => {
    expect(neighbourhood([90.42, 23.766], places)).toBe('Rampura');
    expect(neighbourhood([90.4, 23.87], places)).toBeNull();
  });
});
