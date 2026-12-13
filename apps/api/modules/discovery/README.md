# Module: discovery

**Owns:** search, ranking, saved searches, alerts.
**Phase:** MVP.

**Built (13 Dec 2026):** the `discoverable_units` table, refreshed in the same transaction by inventory and verification events, `GET /v1/listings` (filters, budget lower bounds, sort, paging), `/v1/listings/summary` and `/v1/listings/facets`. The web's search page reads all three. Saved searches and alerts come next.

Reads only the public projection (`discoverable_units`). Ranking rules are transparent.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
