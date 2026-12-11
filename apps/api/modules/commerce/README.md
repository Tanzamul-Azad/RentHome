# Module: commerce

**Owns:** campaigns, boosts, sponsors, orders, ledger.
**Phase:** Phase 3.

Ledger entries are immutable. Sponsored items are always labelled.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
