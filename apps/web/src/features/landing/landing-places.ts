import { costOf, placeName, type ListingCard } from '@findspace/contracts';
import { fill, formatAgo, formatNumber, formatShortDate } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { samplePhoto } from '@/features/listing/sample-photo';
import { formatTotal } from '../listing/format-total';
import type { Place } from './place-card';

/** A listing as the landing's card shows it. */
export function toPlace(item: ListingCard, locale: Locale, t: LandingDictionary, now: Date): Place {
  const l = t.listing;
  const cost = costOf(item);
  const amount = (value: number) => formatTotal(value, cost.monthlyIsPartial, locale, l.from);
  const values = {
    category: l.category[item.category],
    block: placeName(item.block, locale),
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
