"""Settings shared by every environment. Secrets and hosts come only from environment variables."""

from datetime import timedelta
from pathlib import Path

import django_stubs_ext
import environ

django_stubs_ext.monkeypatch()

BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env()

SECRET_KEY = env("DJANGO_SECRET_KEY")
DEBUG = False
ALLOWED_HOSTS: list[str] = env.list("DJANGO_ALLOWED_HOSTS", default=[])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.gis",
    "django.contrib.postgres",
    "rest_framework",
    "drf_spectacular",
    "common",
    "modules.identity",
    "modules.notifications",
    "modules.geo",
    "modules.inventory",
    "modules.verification",
    "modules.discovery",
    "modules.trust",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# postgis://user:password@host:5432/name
DATABASES = {"default": env.db("DATABASE_URL")}
DATABASES["default"]["CONN_MAX_AGE"] = env.int("DATABASE_CONN_MAX_AGE", default=60)
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en"
TIME_ZONE = "Asia/Dhaka"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    # Closed by default: a public endpoint says so on its view.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "common.problems.problem_exception_handler",
    "UNAUTHENTICATED_USER": "django.contrib.auth.models.AnonymousUser",
    # Per client address, on the sign-in calls (views with throttle_scope = "auth").
    "DEFAULT_THROTTLE_RATES": {"auth": env("AUTH_RATE", default="20/min")},
}

# Sign-in codes (identity). A code works for AUTH_CODE_TTL seconds and allows AUTH_CODE_ATTEMPTS
# wrong tries before a lock of AUTH_CODE_LOCK seconds.
AUTH_CODE_TTL = 300
AUTH_CODE_RESEND = env.int("AUTH_CODE_RESEND", default=60)
AUTH_CODE_ATTEMPTS = 5
AUTH_CODE_LOCK = 300
AUTH_CODES_PER_HOUR = env.int("AUTH_CODES_PER_HOUR", default=5)
# Browser tests only: every code is this value. Refused by a system check unless DEBUG is on.
AUTH_TEST_CODE = ""

# "console" logs messages (development); "disabled" refuses SMS until a gateway is chosen.
SMS_BACKEND = env("SMS_BACKEND", default="disabled")
# smtp+tls://user:password@host:587 in production; the console in development.
_email = env.email_url("EMAIL_URL", default="consolemail://")
EMAIL_BACKEND = _email["EMAIL_BACKEND"]
EMAIL_HOST = _email.get("EMAIL_HOST", "")
EMAIL_PORT = _email.get("EMAIL_PORT") or 25
EMAIL_HOST_USER = _email.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = _email.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = _email.get("EMAIL_USE_TLS", False)
EMAIL_USE_SSL = _email.get("EMAIL_USE_SSL", False)
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="bharaghor <no-reply@localhost>")

# The public web address, for links in messages (alerts).
SITE_URL = env("SITE_URL", default="http://localhost:3000")

# The web reads the CSRF token from this cookie and sends it back in X-CSRFToken.
CSRF_COOKIE_NAME = "csrftoken"
SESSION_COOKIE_AGE = 60 * 60 * 24 * 30

SPECTACULAR_SETTINGS = {
    "TITLE": "bharaghor API",
    "DESCRIPTION": "Verified, currently vacant seats, rooms, mess and flats in Dhaka.",
    "VERSION": "1",
    "OAS_VERSION": "3.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "CategoryEnum": ["seat", "room", "mess", "flat"],
        "ListingGenderEnum": ["female", "male", "any"],
        "PersonGenderEnum": ["woman", "man", "unsaid"],
    },
}

# A place leaves search when its vacancy has not been confirmed within this window. Interim value
# until the availability module sets an adaptive cadence per category (MASTER_PLAN §4, F-ML5).
LISTING_CONFIRM_WINDOW = timedelta(days=env.int("LISTING_CONFIRM_WINDOW_DAYS", default=14))

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain"}},
    "root": {"handlers": ["console"], "level": env("LOG_LEVEL", default="INFO")},
}
