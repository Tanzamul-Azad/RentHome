# Module: verification

**Owns:** review cases, the six check types, evidence refs, reviewer decisions, QA sampling.
**Phase:** MVP.

**Built (13 Dec 2026):** `Check` (one passed check per kind, with its date) and `services.checks_for()`, `replace_checks()`. Review cases and evidence come next.

Evidence lives in the private bucket and is read through a separate, audited access path.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
