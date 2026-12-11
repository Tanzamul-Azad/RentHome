# Module: audit

**Owns:** append-only audit log.
**Phase:** MVP.

Every staff action and every sensitive read is written here. Nothing is updated or deleted.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
