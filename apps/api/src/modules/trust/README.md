# Module: trust

**Owns:** reports, cases, sanctions, appeals.
**Phase:** MVP.

Case state machine; every decision has a reason code.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
