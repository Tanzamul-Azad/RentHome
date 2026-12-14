# ADR 0010: Sign-in, idempotent writes and CSRF are built on Django itself

Date: 14 Dec 2026 · Status: accepted; sending, password hashing and the cache are superseded by ADR 0011

**Context:** The web already calls `/v1/auth/*`, `/v1/me/*` and `/v1/reports` with problem+json codes, an `Idempotency-Key` on every write and an `X-CSRFToken` header. The plan named django-allauth for sign-in, argon2 for passwords and Celery for sending. The house rule is to ask the founder before adding third-party code, and the SMS gateway, Google and Facebook apps and email sender do not exist yet.

**Decision:**
- **Sign-in** is the `identity` module on Django's own users and sessions: 6-digit codes by SMS or email, stored as an HMAC of the code (5 minutes, 5 tries then a 5-minute lock, one resend a minute, 5 an hour per destination), and email with a password. Google and Facebook answer 503 `PROVIDER_FAILED` until their apps exist. A fixed development code (`AUTH_TEST_CODE`) is refused by a system check when `DEBUG` is off.
- **Sending** goes through `notifications.services` (SMS backend chosen by `SMS_BACKEND`, email by `EMAIL_URL`), called in-process for now, with a delivery log that keeps a masked address and no message text.
- **Idempotency:** `common/idempotency.py` stores each successful answer per person (or per session when signed out) and key for 24 hours, and replays it for a repeated key. The same key on another endpoint is 422 `IDEMPOTENCY_KEY_REUSED`.
- **CSRF:** signed-out writes use Django's CSRF check through a DRF permission (`common/csrf.py`); the token comes from the `csrftoken` cookie set by `GET /v1/auth/session`. The browser reaches the API through the web's own origin (`/api`), so cookies stay first-party.

**Consequences:**
- No new packages were added. Adding allauth later means moving social sign-in onto it; the endpoints and the web stay the same.
- Passwords use Django's default hasher until argon2 is approved.
- Codes and alerts are sent inside the request until Celery and Redis arrive; a slow SMS gateway would slow sign-in. `send_alerts` and `purge_idempotency_keys` run from a scheduler until then.
