import type { AccountDetails, SearchQuery } from '@renthome/contracts';

/**
 * The search a person's own answers describe. A search holds one type and one area, so several
 * picks leave that filter open; places only for the other gender are left out.
 */
export function mySearch({
  gender,
  preferences,
}: Pick<AccountDetails, 'gender' | 'preferences'>): SearchQuery {
  const { categories, areas, maxBudget } = preferences;
  return {
    type: categories.length === 1 ? categories[0] : undefined,
    area: areas.length === 1 ? areas[0] : undefined,
    max: maxBudget ?? undefined,
    women: gender === 'woman' ? 'open' : undefined,
    men: gender === 'man' ? 'open' : undefined,
    has: [],
    sort: 'fresh',
  };
}
