import 'server-only';
import { connection } from 'next/server';
import { blocks, costOf, type SearchQuery } from '@renthome/contracts';
import { sampleAvailableFrom } from '@renthome/contracts/fixtures';
import { findListings } from './data';
import type { Facet } from './facet-count';

/** Facets for every listing of the current type, so the sheet can count any mix of its own filters. */
export async function sheetFacets(query: SearchQuery, now: Date): Promise<Facet[]> {
  await connection();
  const base = { type: query.type, has: [], sort: query.sort } satisfies SearchQuery;
  return findListings(base, now).map((listing) => ({
    area: blocks[listing.block].area,
    monthly: costOf(listing).monthly,
    partial: costOf(listing).monthlyIsPartial,
    gender: listing.gender,
    date: sampleAvailableFrom(listing.id, now),
    features: listing.features,
  }));
}
