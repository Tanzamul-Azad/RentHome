# Module: trust

**Owns:** reports, cases, sanctions, appeals.
**Phase:** MVP.

Case state machine; every decision has a reason code.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
