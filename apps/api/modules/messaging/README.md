# Module: messaging

**Owns:** enquiries, conversations, messages, phone reveals, blocks.
**Phase:** MVP.

Idempotent sends. A phone number is revealed only with consent, and every reveal is logged.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
