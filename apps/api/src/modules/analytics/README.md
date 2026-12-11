# Module: analytics

**Owns:** event emission, metric snapshots.
**Phase:** MVP.

No personal data in events. Event names follow the event dictionary in docs.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
