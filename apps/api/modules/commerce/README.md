# Module: commerce

**Owns:** campaigns, boosts, sponsors, orders, ledger.
**Phase:** Phase 3; the money book is built.

**Built (25 Dec 2026):** a money book kept by hand (`Entry`, whole taka). `/v1/staff/money` gives a month and the six before it, `/export` a spreadsheet, and `/{reference}/reverse` undoes a mistake with a second entry. The database refuses to change or delete a row (ADR 0017). Nothing is sold on the site yet, so nothing is written here by itself.

Sponsored items are always labelled.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
