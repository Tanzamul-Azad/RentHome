import { costOf, type ListingCard, type SearchQuery } from '@findspace/contracts';
import { fill, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

/**
 * How a place answers the filters that are not obvious from the card: the budget (how far under it,
 * or over it for the closest places of an empty result) and audience. Empty when neither filter is on.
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
    if (room < 0) reasons.push(fill(t.over, { amount: formatTaka(-room, locale) }));
    else if (cost.monthlyIsPartial) reasons.push(t.mayFit);
    else if (room > 0) reasons.push(fill(t.under, { amount: formatTaka(room, locale) }));
    else reasons.push(t.atBudget);
  }
  const everyone = listing.gender === 'any';
  if (query.women) reasons.push(everyone ? t.openWomen : t.women);
  else if (query.men) reasons.push(everyone ? t.openMen : t.men);
  return reasons;
}
