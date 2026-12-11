# Module: inventory

**Owns:** buildings, units, listing versions, media refs, the listing state machine.
**Phase:** MVP.

Core domain. Optimistic concurrency on every listing version.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
