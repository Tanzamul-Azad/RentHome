import 'server-only';
import { cacheLife } from 'next/cache';
import {
  areaCenter,
  areaIds,
  areas,
  AreaList,
  blocks,
  landmarks,
  SearchSummary,
} from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { serverGet } from '@/lib/server-api';
import { byDistance, campusIds, type AreaRow, type CampusId, type Zone } from './landing-areas';

export interface AreasData {
  /** Every area; the nearest to the first campus with something vacant come first. */
  rows: AreaRow[];
  /** Blocks with something vacant. */
  zones: Zone[];
  /** False when the API could not be reached: counts are left out rather than shown as zero. */
  counted: boolean;
}

async function fromApi() {
  'use cache';
  cacheLife({ stale: 0, revalidate: 10, expire: 25 });
  const [summary, list] = await Promise.all([
    serverGet('/v1/listings/summary?by=now', SearchSummary),
    serverGet('/v1/areas', AreaList),
  ]);
  return { summary, list };
}

/** Vacant places and travel times per area, from the API; streamed separately from the landing shell. */
export async function areasData(locale: Locale): Promise<AreasData> {
  const found = await fromApi().catch(() => null);
  const markers = found?.summary.blocks ?? [];
  const rows = areaIds.map((id) => ({
    id,
    name: areas[id][locale],
    center: areaCenter(id),
    vacant: markers
      .filter(({ block }) => blocks[block].area === id)
      .reduce((sum, { count }) => sum + count, 0),
    minutes: found?.list.find((area) => area.id === id)?.minutes ?? {},
  }));
  return {
    rows: byDistance(rows, campusIds[0]),
    zones: markers.map(({ block, count }) => ({ center: blocks[block].center, count })),
    counted: found !== null,
  };
}

export const campusPlaces: Record<CampusId, [number, number]> = {
  du: landmarks.du,
  nsu: landmarks.nsu,
  bracu: landmarks.bracu,
  ewu: landmarks.ewu,
  jnu: landmarks.jnu,
};
