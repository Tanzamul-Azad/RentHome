import 'server-only';
import { connection } from 'next/server';
import { areas, blocks, SearchSummary } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { serverGet } from '@/lib/server-api';
import type { BlockTable, VacantBlock } from './near';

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
