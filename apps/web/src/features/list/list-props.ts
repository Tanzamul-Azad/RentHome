import 'server-only';
import { areas, blockIds, blocks } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import type { BlockOption, ListText } from './step-types';

/** Plain data for the client steps, so the browser never loads the schema library. */
export function listProps(locale: Locale, t: Dictionary): { t: ListText; blocks: BlockOption[] } {
  return {
    t: {
      list: t.list,
      categories: t.listing.category,
      categoryIn: t.listing.categoryIn,
      features: t.listing.features,
      options: {
        ...t.detail.suits,
        ...t.detail.amenities,
        smoke: t.detail.rules.no_smoking,
        guests: t.detail.rules.guests_daytime,
      },
      suitsTitle: t.detail.suits.title,
      facts: t.detail.facts,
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
      areaId: blocks[id].area,
    })),
  };
}
