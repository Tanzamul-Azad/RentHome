# Module: availability

**Owns:** attestations, reminder schedules, expiry, one-tap SMS links.
**Phase:** MVP.

Jobs carry the version they were created for, so an old reminder can never reopen a closed unit.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
