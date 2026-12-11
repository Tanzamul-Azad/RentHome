# Module: identity

**Owns:** users, auth methods, sessions, phone OTP, role profiles, consents.
**Phase:** MVP.

Step-up auth for sensitive actions. Passwords hashed with argon2id; opaque session tokens in httpOnly cookies.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
