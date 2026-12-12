import {
  blocks,
  costOf,
  PAGE_SIZE,
  type ListingCard as Listing,
  type SearchQuery,
} from '@renthome/contracts';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { searchHref } from './href';
import type { MapBlock } from './map-types';

export function mapBlocks(
  listings: Listing[],
  locale: Locale,
  t: Dictionary,
  query: SearchQuery,
): MapBlock[] {
  const byBlock = Map.groupBy(listings, (l) => l.block);
  return [...byBlock].map(([id, items]) => {
    const costs = items.map(costOf);
    const minimum = Math.min(...costs.map((c) => c.monthly));
    const amount = formatTaka(minimum, locale);
    const partial = costs.every((c) => c.monthly !== minimum || c.monthlyIsPartial);
    const price = items.length > 1 || partial ? fill(t.listing.from, { amount }) : amount;
    const block = blocks[id];
    const name = block.name[locale];
    return {
      id,
      href:
        searchHref(locale, query, {
          shown:
            Math.ceil((listings.findIndex((item) => item.block === id) + 1) / PAGE_SIZE) *
            PAGE_SIZE,
        }) +
        '#result-' +
        items[0]?.id,
      center: block.center,
      price,
      label:
        items.length === 1
          ? fill(t.search.map.blockOne, { block: name, amount: price })
          : fill(t.search.map.block, {
              block: name,
              count: formatNumber(items.length, locale),
              amount,
            }),
    };
  });
}
