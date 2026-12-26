import { blocks, PAGE_SIZE, type SearchQuery, type SearchSummary } from '@findspace/contracts';
import { fill, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { searchHref } from './href';
import type { MapBlock } from './map-types';

/** A list opened further than this is slow on a phone: the marker opens the place itself instead. */
const DEEPEST = 5 * PAGE_SIZE;

/** One marker per block with matches, from the API's summary of the whole result. */
export function mapBlocks(
  summary: SearchSummary,
  locale: Locale,
  t: Dictionary,
  query: SearchQuery,
): MapBlock[] {
  return summary.blocks.map((entry) => {
    const amount = formatTaka(entry.monthly, locale);
    const price =
      entry.count > 1 || entry.monthlyIsPartial ? fill(t.listing.from, { amount }) : amount;
    const block = blocks[entry.block];
    const name = block.name[locale];
    return {
      id: entry.block,
      href:
        entry.firstIndex < DEEPEST
          ? searchHref(locale, query, {
              shown: Math.ceil((entry.firstIndex + 1) / PAGE_SIZE) * PAGE_SIZE,
            }) +
            '#result-' +
            entry.firstId
          : `/${locale}/listing/${entry.firstId}`,
      center: block.center,
      price,
      label:
        entry.count === 1
          ? fill(t.search.map.blockOne, { block: name, amount: price })
          : fill(t.search.map.block, {
              block: name,
              count: formatNumber(entry.count, locale),
              amount,
            }),
    };
  });
}
