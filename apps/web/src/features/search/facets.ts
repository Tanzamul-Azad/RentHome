import 'server-only';
import { connection } from 'next/server';
import { SearchFacets, type SearchQuery } from '@renthome/contracts';
import { serverGet } from '@/lib/server-api';
import type { Facet } from './facet-count';

/** Facets for every listing of the current type, so the sheet can count any mix of its own filters. */
export async function sheetFacets(query: SearchQuery): Promise<Facet[]> {
  await connection();
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  const { facets } = await serverGet(`/v1/listings/facets?${params}`, SearchFacets);
  return facets.map((facet) => ({
    area: facet.area,
    monthly: facet.monthly,
    partial: facet.monthlyIsPartial,
    gender: facet.gender,
    date: facet.availableFrom,
    features: facet.features,
  }));
}
