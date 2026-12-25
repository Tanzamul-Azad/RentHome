"""Production: HTTPS only, behind a proxy that sets X-Forwarded-Proto."""

from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa: F403
from .base import (
    DATABASES,
    EMAIL_BACKEND,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    REDIS_URL,
    SITE_STAGE,
    env,
)

if SITE_STAGE not in ("preview", "live"):
    raise ImproperlyConfigured("SITE_STAGE must be preview or live")
if SITE_STAGE == "live" and not (
    EMAIL_BACKEND.endswith("smtp.EmailBackend") or (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)
):
    raise ImproperlyConfigured("Configure SMTP or Google sign-in before launch")
# Several API servers share rate limits, sessions and jobs only through Redis.
if not REDIS_URL:
    raise ImproperlyConfigured("Set REDIS_URL in production.")
DATABASES["default"].setdefault("OPTIONS", {})
DATABASES["default"]["OPTIONS"].setdefault(
    "options", f"-c statement_timeout={env.int('DATABASE_STATEMENT_TIMEOUT_MS', default=5000)}"
)

CSRF_TRUSTED_ORIGINS = env.list("DJANGO_CSRF_TRUSTED_ORIGINS")
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
# Off when an edge proxy (Caddy in infra/deploy) already sends every visitor to HTTPS, so the web
# server's own internal requests to http://api:8000 are not redirected.
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_SAMESITE = "Lax"
SECURE_HSTS_SECONDS = 60 * 60 * 24 * 365
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
SESSION_COOKIE_NAME = "__Host-sessionid"
CSRF_COOKIE_NAME = "__Host-csrftoken"
# HSTS preload is hard to undo (browsers ship the list); the founder decides at launch.
SILENCED_SYSTEM_CHECKS = ["security.W021"]
