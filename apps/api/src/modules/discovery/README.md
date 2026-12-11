# Module: discovery

**Owns:** search, ranking, saved searches, alerts.
**Phase:** MVP.

Reads only the public projection (`discoverable_units`). Ranking rules are transparent.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
