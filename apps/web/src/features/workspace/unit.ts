import {
  blocks,
  checkKinds,
  type BlockId,
  type Category,
  type CheckKind,
  type PhotoKind,
} from '@renthome/contracts';
import { fill, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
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

export function toUnit(item: UnitSource, locale: Locale, text: UnitText): Unit {
  const monthly = (item.rent ?? 0) + (item.serviceCharge ?? 0) + (item.utilitiesEstimate ?? 0);
  const partial = item.serviceCharge === null || item.utilitiesEstimate === null;
  return {
    id: item.id,
    name:
      item.category && item.block
        ? fill(text.categoryIn, {
            category: text.category[item.category],
            block: blocks[item.block].name[locale],
          })
        : text.untitled,
    amount: item.rent === null ? text.unknown : formatTotal(monthly, partial, locale, text.from),
    monthly,
    partial,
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
