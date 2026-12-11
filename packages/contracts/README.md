# packages/contracts

Data shapes for the frontend, kept in sync with the Django API.

| File | What |
|---|---|
| `src/listing.ts` | `ListingCard`, the public projection of a vacant unit in search. It has no address and no phone. Unknown money parts are `null` (shown as unknown, never as zero). |
| `src/areas.ts` | Areas and blocks with approximate centroids. A block is the most precise location the public UI shows. |
| `src/search.ts` | `SearchQuery` (URL filters, lenient parsing), `parseSearchQuery` and `searchQueryToParams`. |
| `src/cost.ts` | `costOf`: true monthly total, whether it is partial, and the cash needed to move in. |
| `src/search-params.ts` | `searchQueryToParams`: a search query as URL parameters. Import it from `@renthome/contracts/search-params` in code that every page loads: the package root brings in Zod and every schema (about 30 KB gzip, measured on sign-in). |
| `src/fixtures/` | Synthetic sample listings (`sampleListings(now)`), used until the API exists. Photos are stock placeholders, never presented as real. |

Later, the TypeScript types and client will be generated from the Django API's OpenAPI 3.1 document (drf-spectacular) and checked in CI.

**Rules:**
- If a field is not in a public schema here, it must never appear in a public response. A contract test enforces this.
- Changing a schema is a breaking change unless it only adds optional fields. Note it in the PR.
