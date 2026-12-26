import { blocks, type Conversation } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

export type PlaceWords = Pick<Dictionary['listing'], 'categoryIn' | 'category'>;

/** "Room in Banasree C"; just the block or the kind when the other is not known. */
export function placeName(
  { category, block }: Pick<Conversation['place'], 'category' | 'block'>,
  words: PlaceWords,
  locale: Locale,
): string {
  const kind = category ? words.category[category] : '';
  const area = block ? blocks[block].name[locale] : '';
  return kind && area ? fill(words.categoryIn, { category: kind, block: area }) : kind || area;
}
