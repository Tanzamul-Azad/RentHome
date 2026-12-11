# Module: authority

**Owns:** owner and representative grants, scope, validity, revocation.
**Phase:** MVP.

Revoking a grant removes the unit from discovery in the same transaction.

Boundary: other modules use this one only through its exported service and its domain events. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
