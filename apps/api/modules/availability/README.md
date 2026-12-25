# Module: availability

**Owns:** attestations, reminder schedules, expiry, one-tap SMS links.
**Phase:** MVP.

**Built (25 Dec 2026):** `send_reminders` (daily) asks a lister 7, 10 and 13 days after the last confirmation, once per stage. `POST /v1/vacancy/look` and `/vacancy/answer` read a signed link; the key travels in the body, never in an address.

Jobs carry the version they were created for, so an old reminder can never reopen a closed unit.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
