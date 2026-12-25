import { costOf, type ListingCard, type SearchQuery } from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

/**
 * Why a place is in these results, for the filters that are not obvious from the card: the budget
 * (with the room left under it) and audience. Empty when neither filter is on.
 */
export function whyItMatches(
  listing: ListingCard,
  query: SearchQuery,
  locale: Locale,
  t: Dictionary['search']['why'],
): string[] {
  const reasons: string[] = [];
  if (query.max) {
    const cost = costOf(listing);
    const room = query.max - cost.monthly;
    if (cost.monthlyIsPartial) reasons.push(t.mayFit);
    else if (room > 0) reasons.push(fill(t.under, { amount: formatTaka(room, locale) }));
    else reasons.push(t.atBudget);
  }
  const everyone = listing.gender === 'any';
  if (query.women) reasons.push(everyone ? t.openWomen : t.women);
  else if (query.men) reasons.push(everyone ? t.openMen : t.men);
  return reasons;
}
