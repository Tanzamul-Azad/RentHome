# Module: verification

**Owns:** review cases, the six check types, evidence refs, reviewer decisions, QA sampling.
**Phase:** MVP.

Evidence lives in the private bucket and is read through a separate, audited access path.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
