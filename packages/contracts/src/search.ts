import { z } from 'zod';
import { AreaId, BlockId } from './areas';
import { CommutePlace } from './landmarks';
import { Category, Feature, ListingCard } from './listing';

export const budgetSteps = [5000, 7000, 10000, 15000] as const;
export const sorts = ['fresh', 'price'] as const;
export type Sort = (typeof sorts)[number];

/** Search filters as they appear in the URL. Bad values fall back to "no filter" instead of failing. */
export const SearchQuery = z.object({
  type: Category.optional().catch(undefined),
  area: AreaId.optional().catch(undefined),
  near: CommutePlace.optional().catch(undefined),
  max: z.coerce.number().int().positive().optional().catch(undefined),
  by: z.iso.date().optional().catch(undefined),
  /** Who can stay: "1" is places only for them, "open" is every place they can take. */
  men: z.enum(['1', 'open']).optional().catch(undefined),
  women: z.enum(['1', 'open']).optional().catch(undefined),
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
  // A native single-select on the landing submits one field. Keep existing saved URLs valid.
  if (first.audience === 'female' || first.audience === 'male') {
    first.women = first.audience === 'female' ? '1' : undefined;
    first.men = first.audience === 'male' ? '1' : undefined;
  }
  const query = SearchQuery.parse(first);
  if (query.women) delete query.men;
  return query;
}

const count = z.number().int().nonnegative();

/** `GET /v1/listings`: one page of matching places. */
export const SearchResult = z.object({
  results: z.array(ListingCard),
  total: count,
  /** With a budget: how many more places match if unknown costs are included. */
  hiddenByUnknown: count,
});
export type SearchResult = z.infer<typeof SearchResult>;

/** `GET /v1/listings/summary`: about all the places a search matches. */
export const SearchSummary = z.object({
  blocks: z.array(
    z.object({
      block: BlockId,
      count: z.number().int().positive(),
      /** The cheapest monthly total in the block. */
      monthly: count,
      /** Every place at that price has an unknown part: the price is a lower bound. */
      monthlyIsPartial: z.boolean(),
      /** Position of the block's first place in the results. */
      firstIndex: count,
      firstId: z.string(),
      /** When an owner in the block last said a place is vacant. */
      confirmedAt: z.iso.datetime(),
    }),
  ),
  oldestConfirmedAt: z.iso.datetime().nullable(),
  /** For each filter in use (type, area, near, max, women, men, by or a feature): matches without it. */
  countsWithout: z.record(z.string(), count),
});
export type SearchSummary = z.infer<typeof SearchSummary>;

/** `GET /v1/describe-search`: a search in the person's own words, as filters. */
export const DescribedSearch = z.object({
  /** An encoded search query; empty when nothing was understood. */
  params: z.string(),
  /** Words that match no filter. */
  unused: z.array(z.string()),
});
export type DescribedSearch = z.infer<typeof DescribedSearch>;

export {
  audienceOf,
  audienceQuery,
  audiences,
  PAGE_SIZE,
  searchQueryToParams,
} from './search-params';
export type { Audience } from './search-params';
