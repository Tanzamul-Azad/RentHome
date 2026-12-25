import { cache } from 'react';
import { connection } from 'next/server';
import { blocks, categories, costOf, SearchResult, type ListingCard } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { samplePhoto } from '@/features/listing/sample-photo';
import { serverGet } from '@/lib/server-api';
import { formatTotal } from '../listing/format-total';
import type { Place } from './place-card';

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

/** The room confirmed most recently, which the landing uses as its worked example. */
export async function exampleRoom(): Promise<ListingCard | undefined> {
  const found = await freshPlaces();
  return found?.all.find((item) => item.category === 'room') ?? found?.all[0];
}

/** A listing as the landing's card shows it. */
export function toPlace(item: ListingCard, locale: Locale, t: LandingDictionary, now: Date): Place {
  const l = t.listing;
  const cost = costOf(item);
  const amount = (value: number) => formatTotal(value, cost.monthlyIsPartial, locale, l.from);
  const values = {
    category: l.category[item.category],
    block: blocks[item.block].name[locale],
  };
  return {
    id: item.id,
    photo: samplePhoto(item.photoUrl),
    alt: fill(l.photoAlt, values),
    title: fill(l.categoryIn, values),
    fresh: now.getTime() - Date.parse(item.confirmedAt) < 86_400_000,
    confirmed: fill(l.confirmed, { ago: formatAgo(new Date(item.confirmedAt), now, locale) }),
    travel: fill(l.commute, {
      min: formatNumber(item.commute.minutes, locale),
      place: l.places[item.commute.to],
    }),
    check: item.checks[0]
      ? fill(l.checks[item.checks[0].kind], {
          date: formatShortDate(new Date(item.checks[0].at), locale),
        })
      : '',
    monthly: amount(cost.monthly),
    period: cost.monthlyIsPartial ? l.perMonthOnly : l.perMonth,
    moveIn:
      cost.moveIn === null ? l.moveInUnknown : fill(l.moveIn, { amount: amount(cost.moveIn) }),
  };
}
