# Module: commerce

**Owns:** campaigns, boosts, sponsors, orders, ledger.
**Phase:** Phase 3.

Ledger entries are immutable. Sponsored items are always labelled.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
