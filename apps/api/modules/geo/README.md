# Module: geo

**Owns:** divisions, districts, thanas, areas, polygons, bn/en/transliterated synonyms.
**Phase:** MVP.

**Built (13 Dec 2026):** `Area` and `Block` (approximate centre point) as data migrations: 21 areas and 56 blocks across Dhaka (ADR 0015), kept equal to `packages/contracts/src/areas.ts` by a test; `services.areas()`, `block()`, `area_slugs()`; `GET /v1/areas` with rough travel times to 12 places people commute to (`travel.py`).

Seeded from census boundaries and OSM. Public maps show an approximate area circle, never a precise pin.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
