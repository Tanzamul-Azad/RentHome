# Module: geo

**Owns:** divisions, districts, thanas, areas, polygons, bn/en/transliterated synonyms.
**Phase:** MVP.

Seeded from census boundaries and OSM. Public maps show an approximate area circle, never a precise pin.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
