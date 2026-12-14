# Module: discovery

**Owns:** search, ranking, saved searches, alerts.
**Phase:** MVP.

**Built (13 Dec 2026):** the `discoverable_units` table, refreshed in the same transaction by inventory and verification events, `GET /v1/listings` (filters, budget lower bounds, sort, paging), `/v1/listings/summary` and `/v1/listings/facets`. The web's search page reads all three. Also `/v1/listings/{id}` and `/v1/listings/details` (the public detail, stored in the projection with the lister's first name from identity), saved places (`/v1/me/saved`) and new-match alerts (`/v1/me/alerts`, sent by `manage.py send_alerts`).

Reads only the public projection (`discoverable_units`). Ranking rules are transparent.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
