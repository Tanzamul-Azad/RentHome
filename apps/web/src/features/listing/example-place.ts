import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { categories, costOf, SearchResult, type ListingCard } from '@findspace/contracts';
import { serverGet } from '@/lib/server-api';

/** The freshest places of each type and how many there are, as search shows them; null when the API is down. */
export const freshPlaces = cache(async () => {
  await connection();
  try {
    const found = await Promise.all(
      categories.map((type) => serverGet(`/v1/listings?type=${type}&limit=20`, SearchResult)),
    );
    const totals = Object.fromEntries(
      categories.map((type, index) => [type, found[index]!.total]),
    ) as Record<(typeof categories)[number], number>;
    const all: ListingCard[] = found
      .flatMap((result) => result.results)
      .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt));
    return { all, totals, total: found.reduce((sum, result) => sum + result.total, 0) };
  } catch {
    return null;
  }
});

const WEEK = 7 * 86_400_000;

/**
 * The place our pages explain things with: vacant now, its whole cost known, confirmed this week if
 * any was, with the most checks. Null when there is none.
 */
export async function examplePlace(): Promise<ListingCard | null> {
  const found = await freshPlaces();
  const known = (found?.all ?? []).filter((item) => {
    const cost = costOf(item);
    return !cost.monthlyIsPartial && cost.moveIn !== null;
  });
  const recent = known.filter((item) => Date.now() - Date.parse(item.confirmedAt) < WEEK);
  const [best] = (recent.length ? recent : known).sort((a, b) => b.checks.length - a.checks.length);
  return best ?? null;
}
