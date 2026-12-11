# Module: ai

**Owns:** the AI gateway: prompts, model routing, cost limits, evals.
**Phase:** Should / Phase 2.

Every AI feature sits behind a feature flag and has a golden set in `evals/`.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
