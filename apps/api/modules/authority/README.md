# Module: authority

**Owns:** owner and representative grants, scope, validity, revocation.
**Phase:** MVP.

A submission binds a representative to one place. The owner signs in by SMS and approves in their own workspace. Requests expire after 48 hours, grants after 90 days. Either withdrawal or expiry invalidates review. The staff checks remain separate. SMS is off by default.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
