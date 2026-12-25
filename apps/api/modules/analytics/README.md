# Module: analytics

**Owns:** event emission, metric snapshots.
**Phase:** MVP.

**Built (25 Dec 2026):** `GET /v1/staff/pilot`, counted from real rows against the gates in the plan. A figure with nothing to count is unknown, never zero.

No personal data in events. Event names follow the event dictionary in docs.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
