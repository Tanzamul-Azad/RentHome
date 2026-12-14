# Module: geo

**Owns:** divisions, districts, thanas, areas, polygons, bn/en/transliterated synonyms.
**Phase:** MVP.

**Built (13 Dec 2026):** `Area` and `Block` (approximate centre point) with the pilot areas as a data migration; `services.areas()`, `block()`, `area_slugs()`; `GET /v1/areas`.

Seeded from census boundaries and OSM. Public maps show an approximate area circle, never a precise pin.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
