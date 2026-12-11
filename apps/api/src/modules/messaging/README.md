# Module: messaging

**Owns:** enquiries, conversations, messages, phone reveals, blocks.
**Phase:** MVP.

Idempotent sends. A phone number is revealed only with consent, and every reveal is logged.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
