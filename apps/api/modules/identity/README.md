# Module: identity

**Owns:** users, auth methods, sessions, phone OTP, role profiles, consents.
**Phase:** MVP.

**Built (14 Dec 2026):** `Account` (public id, phone, names in Latin and Bangla script, sign-up answers, consent time) beside Django's user, `Preferences`, and `CodeChallenge` (a keyed hash of each 6-digit code, 5 minutes, 5 tries then a 5-minute lock, one resend a minute, 5 an hour). Endpoints under `/v1/auth/` and `/v1/me/profile`, `/v1/me/preferences`. Passwords use Django's default hasher until argon2 is approved as a new dependency.

**Google (25 Dec 2026):** `google.py` runs the code flow with PKCE; `SocialLogin` links Google's id for a person to our account; `GET /v1/auth/methods` lists the ways in that are set up (ADR 0014).

**People and roles (25 Dec 2026):** `staff.py` finds people, shows masked contact details, suspends, restores and gives roles; `roles.py` says what each role may do and which console sections it opens. `manage.py make_admin <email>` makes the first admin (ADR 0017). A deleted account is not a suspended one: nobody can restore it.

Planned: step-up auth for sensitive actions. Passwords hashed with argon2id; opaque session tokens in httpOnly cookies.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
