# Module: audit

**Owns:** append-only audit log.
**Phase:** MVP.

**Built (25 Dec 2026):** `services.record()` writes one line inside the caller's transaction: who, what, about whom or what, and a short note. A trigger in the database refuses to change or delete a line. Every staff action writes one, and so does showing a person's contact details. `GET /v1/staff/log` reads it, for admins (ADR 0017). Changes made in Django Admin are recorded too (`admin_changes.py`).

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
