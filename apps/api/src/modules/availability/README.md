# Module: availability

**Owns:** attestations, reminder schedules, expiry, one-tap SMS links.
**Phase:** MVP.

Jobs carry the version they were created for, so an old reminder can never reopen a closed unit.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
