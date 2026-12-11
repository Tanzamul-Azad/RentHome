# apps/api/common

Cross-cutting pieces used by every module:
- DRF authentication and permission classes (role plus resource policy)
- the idempotency middleware
- RFC 9457 error handling
- cursor pagination
- rate limits (django-ratelimit or DRF throttles)
- the outbox model and publisher
- logging without personal data

Nothing domain-specific lives here.
