# Module: authority

**Owns:** owner and representative grants, scope, validity, revocation.
**Phase:** MVP.

Revoking a grant removes the unit from discovery in the same transaction.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
