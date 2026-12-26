import { blocks, type PlaceGlimpse } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import type { DeskProps } from './desk-props';

/** "Room in Banasree C", or that the place has no name yet. */
export function glimpseName(place: PlaceGlimpse, { unitText, locale }: DeskProps): string {
  return place?.category && place.block
    ? fill(unitText.categoryIn, {
        category: unitText.category[place.category],
        block: blocks[place.block].name[locale],
      })
    : unitText.untitled;
}
