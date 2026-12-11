# apps/api/src/common

Cross-cutting pieces used by every module: auth and policy guards, the idempotency interceptor, RFC 9457 error mapping,
cursor pagination, request logging (no personal data), rate limits. Nothing domain-specific lives here.
