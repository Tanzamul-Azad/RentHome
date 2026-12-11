import 'server-only';
import { areas, blockIds, blocks } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import type { BlockOption, ListText } from './list-steps';

/** Plain data for the client steps, so the browser never loads the schema library. */
export function listProps(locale: Locale, t: Dictionary): { t: ListText; blocks: BlockOption[] } {
  return {
    t: {
      list: t.list,
      categories: t.listing.category,
      features: t.listing.features,
      gender: t.listing.gender,
      perMonth: t.list.cost.perMonth,
      perMonthOnly: t.listing.perMonthOnly,
      unknown: t.detail.cost.unknown,
      from: t.listing.from,
    },
    blocks: blockIds.map((id) => ({
      id,
      name: blocks[id].name[locale],
      area: areas[blocks[id].area][locale],
    })),
  };
}
