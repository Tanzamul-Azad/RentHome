import 'server-only';
import { connection } from 'next/server';
import { areas, blocks, SearchSummary } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import { serverGet } from '@/lib/server-api';
import { dhakaPlaces } from './dhaka-places';
import type { BlockTable, NamedPlace, VacantBlock } from './near';

/** Dhaka's neighbourhoods in one language, in reading order for the picker. */
export function namedPlaces(locale: Locale): NamedPlace[] {
  return dhakaPlaces
    .map((place) => ({ name: place.name[locale], at: place.at }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

/** Every block's area and position, to read the API's counts with. */
export function blockTable(locale: Locale): BlockTable {
  return Object.fromEntries(
    Object.values(blocks).map((block) => [
      block.id,
      { area: block.area, areaName: areas[block.area][locale], at: block.center },
    ]),
  );
}

/** What is vacant at this request, or null when the API cannot be reached. */
export async function vacantNow(table: BlockTable): Promise<VacantBlock[] | null> {
  await connection();
  const summary = await serverGet('/v1/listings/summary', SearchSummary).catch(() => null);
  if (!summary) return null;
  return summary.blocks.flatMap(({ block, count, confirmedAt }) => {
    const known = table[block];
    return known ? [{ ...known, count, confirmedAt }] : [];
  });
}
