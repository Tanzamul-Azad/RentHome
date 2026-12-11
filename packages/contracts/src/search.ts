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
});
export type SearchQuery = z.infer<typeof SearchQuery>;

type RawParams = Record<string, string | string[] | undefined>;

export function parseSearchQuery(params: RawParams): SearchQuery {
  const first = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  return SearchQuery.parse(first);
}

/** The URL form of a query; empty and default values are left out so links stay short. */
export function searchQueryToParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  if (query.area) params.set('area', query.area);
  if (query.max) params.set('max', String(query.max));
  if (query.women) params.set('women', query.women);
  if (query.has.length > 0) params.set('has', query.has.join(','));
  if (query.sort !== 'fresh') params.set('sort', query.sort);
  return params;
}
