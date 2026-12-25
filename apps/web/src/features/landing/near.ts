/**
 * What is vacant closest to a point in Dhaka, worked out in the browser from the public counts per
 * block, so a visitor's position never leaves their device.
 */

export type Point = readonly [longitude: number, latitude: number];

/** One neighbourhood by name, in the page's language. */
export interface NamedPlace {
  name: string;
  at: Point;
}

/** A block with something vacant in it. */
export interface VacantBlock {
  area: string;
  areaName: string;
  at: Point;
  count: number;
  /** When an owner there last said a place is vacant. */
  confirmedAt: string;
}

/** Block id to its area and position. */
export type BlockTable = Record<string, Pick<VacantBlock, 'area' | 'areaName' | 'at'>>;

export interface Vacancy {
  count: number;
  confirmedAt: string;
}

/** Further than this from every named neighbourhood, we do not guess a name. */
const NAMED_WITHIN_KM = 3;
/** Further than this from every place we have, the visitor is not in Dhaka. */
const DHAKA_KM = 25;

/** Distance between two points, in kilometres. */
export function kmBetween([lng1, lat1]: Point, [lng2, lat2]: Point): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function closest<T extends { at: Point }>(at: Point, options: T[]) {
  let best: { option: T; km: number } | null = null;
  for (const option of options) {
    const km = kmBetween(at, option.at);
    if (!best || km < best.km) best = { option, km };
  }
  return best;
}

/** The neighbourhood a point is in or next to, or null when none is near enough to name. */
export function neighbourhood(at: Point, places: NamedPlace[]): string | null {
  const found = closest(at, places);
  return found && found.km <= NAMED_WITHIN_KM ? found.option.name : null;
}

function sum(blocks: VacantBlock[]): Vacancy | null {
  const [first, ...rest] = blocks;
  if (!first) return null;
  return rest.reduce<Vacancy>(
    (all, block) => ({
      count: all.count + block.count,
      confirmedAt: block.confirmedAt > all.confirmedAt ? block.confirmedAt : all.confirmedAt,
    }),
    { count: first.count, confirmedAt: first.confirmedAt },
  );
}

export type Around =
  /** Nothing vacant anywhere. */
  | { kind: 'none' }
  /** No point given, or one outside Dhaka: everything there is. */
  | ({ kind: 'all' } & Vacancy)
  /** The closest area with something vacant. Its count is what a search of that area shows. */
  | ({ kind: 'area'; area: string; areaName: string; km: number } & Vacancy);

export function vacantAround(at: Point | null, blocks: VacantBlock[]): Around {
  const all = sum(blocks);
  if (!all) return { kind: 'none' };
  const nearest = at && closest(at, blocks);
  if (!nearest || nearest.km > DHAKA_KM) return { kind: 'all', ...all };
  const { area, areaName } = nearest.option;
  const there = sum(blocks.filter((block) => block.area === area)) ?? all;
  return { kind: 'area', area, areaName, km: nearest.km, ...there };
}
