# Module: identity

**Owns:** users, auth methods, sessions, phone OTP, role profiles, consents.
**Phase:** MVP.

**Built (14 Dec 2026):** `Account` (public id, phone, names in Latin and Bangla script, sign-up answers, consent time) beside Django's user, `Preferences`, and `CodeChallenge` (a keyed hash of each 6-digit code, 5 minutes, 5 tries then a 5-minute lock, one resend a minute, 5 an hour). Endpoints under `/v1/auth/` and `/v1/me/profile`, `/v1/me/preferences`. Passwords use Django's default hasher until argon2 is approved as a new dependency. Google and Facebook wait for the founder's apps.

Step-up auth for sensitive actions. Passwords hashed with argon2id; opaque session tokens in httpOnly cookies.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
