import { z } from 'zod';
import { AreaId } from './areas';
import { Category, Feature } from './listing';

export const budgetSteps = [5000, 7000, 10000, 15000] as const;
export const sorts = ['fresh', 'price'] as const;
export type Sort = (typeof sorts)[number];

/** Search filters as they appear in the URL. Bad values fall back to "no filter" instead of failing. */
export const SearchQuery = z.object({
  type: Category.optional().catch(undefined),
  area: AreaId.optional().catch(undefined),
  max: z.coerce.number().int().positive().optional().catch(undefined),
  women: z.literal('1').optional().catch(undefined),
  has: z
    .string()
    .optional()
    .transform(
      (value) =>
        [
          ...new Set((value ?? '').split(',').filter((f) => Feature.safeParse(f).success)),
        ] as Feature[],
    )
    .catch([]),
  sort: z.enum(sorts).catch('fresh'),
  /** Include places whose monthly total is only a lower bound (a part is unknown). */
  unknown: z.literal('1').optional().catch(undefined),
  /** How many results are open; rounded to whole pages where it is used. */
  shown: z.coerce.number().int().positive().max(1000).optional().catch(undefined),
});
export type SearchQuery = z.infer<typeof SearchQuery>;

type RawParams = Record<string, string | string[] | undefined>;

export function parseSearchQuery(params: RawParams): SearchQuery {
  const first = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  return SearchQuery.parse(first);
}

export { PAGE_SIZE, searchQueryToParams } from './search-params';
