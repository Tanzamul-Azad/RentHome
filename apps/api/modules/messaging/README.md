# Module: messaging

**Owns:** enquiries, conversations, messages, phone reveals, blocks.
**Phase:** MVP.

**Built (25 Dec 2026):** conversations about a place (`/v1/me/messages`), unread counts, reply, block, and a warning beside messages that ask for money early, ask for a code or carry a link (`signals.py`). `/v1/listings/{id}/number` shows a number only when the lister agreed. `measure_reply_times` works out "usually replies within" from real answers, and leaves it unknown below three.

Idempotent sends. A phone number is revealed only with consent, and every reveal is logged.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
