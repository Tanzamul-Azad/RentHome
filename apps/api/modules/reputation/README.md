# Module: reputation

**Owns:** reviews, mutual confirmations, aggregates.
**Phase:** Phase 2.

Never show a rating before real reviews exist.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
