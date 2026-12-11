# Module: ai

**Owns:** the AI gateway: prompts, model routing, cost limits, evals.
**Phase:** Should / Phase 2.

Every AI feature sits behind a feature flag and has a golden set in `evals/`.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
