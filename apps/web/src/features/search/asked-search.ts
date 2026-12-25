import 'server-only';
import { DescribedSearch, parseSearchQuery, type SearchQuery } from '@renthome/contracts';
import { serverGet } from '@/lib/server-api';

/** The search in an address, whether it came as filters or as the person's own words (`q`). */
export interface AskedSearch {
  query: SearchQuery;
  /** What the person wrote; empty when the address holds filters. */
  words: string;
  /** Words with no filter for them. */
  unused: string[];
  /** At least one filter came out of the words. */
  understood: boolean;
}

export async function askedSearch(
  params: Record<string, string | string[] | undefined>,
): Promise<AskedSearch> {
  const words = [params.q].flat()[0]?.trim() ?? '';
  if (!words) return { query: parseSearchQuery(params), words: '', unused: [], understood: false };
  const found = await serverGet(
    `/v1/describe-search?${new URLSearchParams({ q: words })}`,
    DescribedSearch,
  );
  return {
    query: parseSearchQuery(Object.fromEntries(new URLSearchParams(found.params))),
    words,
    unused: found.unused,
    understood: found.params !== '',
  };
}
