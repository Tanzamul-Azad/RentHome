# ADR 0015: Cover all of Dhaka from the start

Date: 25 Dec 2026 · Status: accepted

**Context:** The plan was a pilot in Rampura, Banasree and Aftabnagar. The founder decided on 25 Dec 2026 to cover all of Dhaka: people hunt across areas, and "every To-Let in one place" is not true if the place is three areas wide.

**Decision:**
- The catalogue has 21 areas with 56 blocks. `packages/contracts/src/areas.ts` holds them; a migration in `modules/geo` puts the same rows in the database, and a test compares the two.
- Travel times come from 12 places people commute to (`landmarks.ts`), estimated from the straight-line distance. A place page shows the nearest six.
- Area centres are approximate, taken from OpenStreetMap. They place a circle, never a building.
- An area without a vacant place says "None yet". It is not hidden and not filled with invented counts.

**Consequences:**
- The promise that a person checks each place now needs people who can travel across Dhaka. Until there are, staff can open the review queue area by area; the site shows only places that passed.
- Search, the lister flow and the profile must stay quick with 21 areas, so an area is picked from a list and only then a block.
- To add an area: add it to `areas.ts`, write the matching migration, and run the contracts and geo tests.
