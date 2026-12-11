# Module: notifications

**Owns:** bn/en templates, preferences, channels, delivery log.
**Phase:** MVP.

Quiet hours and dedupe. Templates exist in both languages.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
