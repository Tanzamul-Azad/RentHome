import {
  blocks,
  checkKinds,
  type BlockId,
  type Category,
  type CheckKind,
  type PhotoKind,
} from '@findspace/contracts';
import { fill, formatNumber, formatShortDate, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { formatTotal } from '@/features/listing/format-total';
import { samplePhoto } from '@/features/listing/sample-photo';

/** The words a workspace row needs, picked from the dictionary on the server. */
export interface UnitText {
  categoryIn: string;
  category: Record<Category, string>;
  photoKind: Record<PhotoKind, string>;
  photoOf: string;
  checkNames: Record<CheckKind, string>;
  from: string;
  untitled: string;
  unknown: string;
}

/** What a row is built from: a public listing, or a lister's own place (which may be unfinished). */
export interface UnitSource {
  id: string;
  category: Category | null;
  block: BlockId | null;
  rent: number | null;
  serviceCharge: number | null;
  utilitiesEstimate: number | null;
  confirmedAt: string | null;
  photos: { url: string; kind: PhotoKind }[];
  checks: { kind: CheckKind; at: string }[];
}

export interface Unit {
  id: string;
  name: string;
  amount: string;
  monthly: number;
  partial: boolean;
  rent: string;
  confirmedAt: string | null;
  photos: { url: string; alt: string; label: string }[];
  checks: { kind: CheckKind; label: string; date: string | null }[];
}

type Costs = Pick<UnitSource, 'rent' | 'serviceCharge' | 'utilitiesEstimate'>;

/** The full monthly cost in words: "from" while a part is unknown, "unknown" without a rent. */
export function monthlyAmount(costs: Costs, locale: Locale, text: UnitText) {
  const { rent, serviceCharge, utilitiesEstimate } = costs;
  const monthly = (rent ?? 0) + (serviceCharge ?? 0) + (utilitiesEstimate ?? 0);
  const partial = serviceCharge === null || utilitiesEstimate === null;
  const amount = rent === null ? text.unknown : formatTotal(monthly, partial, locale, text.from);
  return { monthly, partial, amount };
}

export function toUnit(item: UnitSource, locale: Locale, text: UnitText): Unit {
  return {
    id: item.id,
    name:
      item.category && item.block
        ? fill(text.categoryIn, {
            category: text.category[item.category],
            block: blocks[item.block].name[locale],
          })
        : text.untitled,
    ...monthlyAmount(item, locale, text),
    rent: item.rent === null ? text.unknown : formatTaka(item.rent, locale),
    confirmedAt: item.confirmedAt,
    photos: item.photos.map((photo, index) => ({
      url: samplePhoto(photo.url),
      alt: text.photoKind[photo.kind],
      label: fill(text.photoOf, {
        n: formatNumber(index + 1, locale),
        total: formatNumber(item.photos.length, locale),
      }),
    })),
    checks: checkKinds.map((kind) => {
      const check = item.checks.find((c) => c.kind === kind);
      return {
        kind,
        label: text.checkNames[kind],
        date: check ? formatShortDate(new Date(check.at), locale) : null,
      };
    }),
  };
}
