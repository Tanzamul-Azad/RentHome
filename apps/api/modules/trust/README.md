# Module: trust

**Owns:** reports, cases, sanctions, appeals.
**Phase:** MVP.

**Built (14 Dec 2026):** `POST /v1/reports` (anyone, one per Idempotency-Key) files a `Report` with a reference people can quote. Staff set the status and a note in Django Admin; the decision time is recorded.

Case state machine; every decision has a reason code.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
