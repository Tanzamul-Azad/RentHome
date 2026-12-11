# Module: inventory

**Owns:** buildings, units, listing versions, media refs, the listing state machine.
**Phase:** MVP.

Core domain. Optimistic concurrency on every listing version.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
