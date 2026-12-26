import { costOf, placeName } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { BudgetSlider } from './budget-slider';
import { examplePlace } from '../listing/example-place';

/**
 * What will it cost in total? Worked out from a room that is vacant now: its bills and months of
 * advance, with the rent to play with. Streamed in, so it carries no reveal attributes.
 */
export async function LandingBudget({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const place = await examplePlace();
  if (!place) return null;
  return (
    <BudgetSlider
      locale={locale}
      t={t.landing.budget}
      rent={place.rent}
      bills={costOf(place).monthly - place.rent}
      months={place.advanceMonths ?? 0}
      place={{
        href: `/${locale}/listing/${place.id}`,
        title: fill(t.listing.categoryIn, {
          category: t.listing.category[place.category],
          block: placeName(place.block, locale),
        }),
      }}
    />
  );
}
