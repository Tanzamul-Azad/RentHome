# Module: authority

**Owns:** owner and representative grants, scope, validity, revocation.
**Phase:** MVP.

Pilot restriction under ADR 0021. Representatives may keep drafts. Submission and publication require the owner's own declaration and a documented review. A future grant flow must support direct owner consent, expiry and same-transaction withdrawal on revocation.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
