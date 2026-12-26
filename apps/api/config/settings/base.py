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
    "config.admin.StaffAdminConfig",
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
    "modules.messaging",
    "modules.availability",
    "modules.analytics",
    "modules.reputation",
    "modules.audit",
    "modules.commerce",
    "modules.authority",
    "modules.ai",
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

# Where the map libraries are, on systems that do not keep them in a standard place (Windows).
GDAL_LIBRARY_PATH = env("GDAL_LIBRARY_PATH", default="") or None
GEOS_LIBRARY_PATH = env("GEOS_LIBRARY_PATH", default="") or None

# postgis://user:password@host:5432/name
DATABASES = {"default": env.db("DATABASE_URL")}
DATABASES["default"]["CONN_MAX_AGE"] = env.int("DATABASE_CONN_MAX_AGE", default=60)
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True
# A query running longer than this is cancelled, so one slow search cannot hold a connection.
# 0 turns it off (run migrations on large tables with DATABASE_STATEMENT_TIMEOUT_MS=0).
_statement_timeout = env.int("DATABASE_STATEMENT_TIMEOUT_MS", default=0)
if _statement_timeout:
    DATABASES["default"]["OPTIONS"] = {"options": f"-c statement_timeout={_statement_timeout}"}
# An optional read replica for search (see common/db_router.py).
if env("DATABASE_REPLICA_URL", default=""):
    DATABASES["replica"] = env.db("DATABASE_REPLICA_URL")
    DATABASES["replica"]["CONN_MAX_AGE"] = DATABASES["default"]["CONN_MAX_AGE"]
    DATABASES["replica"]["CONN_HEALTH_CHECKS"] = True
DATABASE_ROUTERS = ["common.db_router.ReplicaRouter"]
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Argon2id first; accounts with an older hash move to Argon2 at their next sign-in.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
    "django.contrib.auth.hashers.ScryptPasswordHasher",
]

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
# Listing photos, under names nobody can guess. Files here are public once their address is known.
MEDIA_URL = "/media/"
MEDIA_ROOT = env.path("MEDIA_ROOT", default=str(BASE_DIR / "media"))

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
    "DEFAULT_THROTTLE_RATES": {
        "auth": env("AUTH_RATE", default="20/min"),
        "writes": env("WRITE_RATE", default="120/min"),
        "assistant": env("ASSISTANT_RATE", default="15/min"),
    },
    # How many proxies (load balancer, CDN) sit in front of the API: the client address is read
    # from X-Forwarded-For that many hops from the right. 0 trusts no header.
    "NUM_PROXIES": env.int("NUM_PROXIES", default=0),
}

# Sign-in codes (identity). A code works for AUTH_CODE_TTL seconds and allows AUTH_CODE_ATTEMPTS
# wrong tries before a lock of AUTH_CODE_LOCK seconds.
AUTH_CODE_TTL = 300
AUTH_CODE_RESEND = env.int("AUTH_CODE_RESEND", default=60)
AUTH_CODE_ATTEMPTS = 5
AUTH_CODE_LOCK = 300
AUTH_CODES_PER_HOUR = env.int("AUTH_CODES_PER_HOUR", default=5)
# Passwords: this many wrong tries for one account within the window lock it for the window.
AUTH_PASSWORD_FAILURES = 10
AUTH_PASSWORD_WINDOW = 15 * 60
# Browser tests only: every code is this value. Refused by a system check unless DEBUG is on.
AUTH_TEST_CODE = ""
# Staff also give a code from an authenticator app before the console opens (ADR 0020).
STAFF_SECOND_STEP = env.bool("STAFF_SECOND_STEP", default=True)

# "console" logs messages (development); "disabled" refuses SMS until a gateway is chosen.
SITE_STAGE = env("SITE_STAGE", default="preview")
SMS_URL = env("SMS_URL", default="")
SMS_TOKEN = env("SMS_TOKEN", default="")
# Both an explicit start date and a configured provider are required in live mode.
BACKUP_MARKER = env("BACKUP_MARKER", default="")
CHECKOUT_START = env("CHECKOUT_START", default="")
CHECKOUT_URL = env("CHECKOUT_URL", default="")
CHECKOUT_TOKEN = env("CHECKOUT_TOKEN", default="")
CHECKOUT_ORIGIN = env("CHECKOUT_ORIGIN", default="")
SMS_SEND_ENABLED = env.bool("SMS_SEND_ENABLED", default=False)
ALLOW_CONSOLE_SMS = False
EMAIL_TIMEOUT = 6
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
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="FindSpace <no-reply@localhost>")
ADVERTISING_INBOX = env("ADVERTISING_INBOX", default="").strip()

# "Continue with Google" shows only when both are set (docs/FOUNDER_SETUP.md §5).
GOOGLE_CLIENT_ID = env("GOOGLE_CLIENT_ID", default="")
GOOGLE_CLIENT_SECRET = env("GOOGLE_CLIENT_SECRET", default="")

# The assistant's language model (ADR 0018). Without a key the assistant answers from rules alone.
# Google's free tier is asked first, then OpenAI, which is paid.
GEMINI_API_KEY = env("GEMINI_API_KEY", default="")
GEMINI_MODEL = env("GEMINI_MODEL", default="gemini-3.5-flash-lite")
OPENAI_API_KEY = env("OPENAI_API_KEY", default="")
OPENAI_MODEL = env("OPENAI_MODEL", default="gpt-6-luna")
# Calls to the model in a day, over everyone; a question takes two or three.
ASSISTANT_CALLS_PER_DAY = env.int("ASSISTANT_CALLS_PER_DAY", default=900)

# The public web address, for links in messages (alerts) and for Google to return to.
SITE_URL = env("SITE_URL", default="http://localhost:3000")

# The web reads the CSRF token from this cookie and sends it back in X-CSRFToken.
CSRF_COOKIE_NAME = "csrftoken"
SESSION_COOKIE_AGE = 60 * 60 * 24 * 30
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
# Staff pages live here; set ADMIN_PATH to something less guessable in production.
ADMIN_PATH = env("ADMIN_PATH", default="admin/")

# Redis, when set, holds the shared cache (rate limits, cached search answers, sessions) and is
# the Celery broker. Without it (tests, a single developer machine) the cache is per process and
# background jobs run inside the request.
REDIS_URL = env("REDIS_URL", default="")
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "KEY_PREFIX": "bharaghor",
            "TIMEOUT": 300,
        }
    }
    SESSION_ENGINE = "django.contrib.sessions.backends.cached_db"
else:
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
# Public search answers are kept this many seconds (and dropped when a listing changes).
SEARCH_CACHE_SECONDS = env.int("SEARCH_CACHE_SECONDS", default=30)

CELERY_BROKER_URL = REDIS_URL or "memory://"
# CELERY_EAGER runs jobs inside the request even with Redis: a developer machine without a worker.
CELERY_TASK_ALWAYS_EAGER = not REDIS_URL or env.bool("CELERY_EAGER", default=False)
CELERY_TASK_EAGER_PROPAGATES = True
# A job is acknowledged after it finishes, so a worker that dies mid-job leaves it for another.
CELERY_TASK_ACKS_LATE = True
CELERY_WORKER_PREFETCH_MULTIPLIER = 1
CELERY_TASK_TIME_LIMIT = 120
CELERY_TIMEZONE = TIME_ZONE
# The schedule (alerts, nightly clean-up) is in config/celery.py.

SPECTACULAR_SETTINGS = {
    "TITLE": "FindSpace API",
    "DESCRIPTION": "Verified, currently vacant seats, rooms, mess and flats in Dhaka.",
    "VERSION": "1",
    "OAS_VERSION": "3.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "CategoryEnum": ["seat", "room", "mess", "flat"],
        "ListingGenderEnum": ["female", "male", "any"],
        "PersonGenderEnum": ["woman", "man", "unsaid"],
        "LandmarkEnum": "modules.geo.travel.LANDMARK_SLUGS",
        "CheckKindEnum": "modules.verification.models.CheckKind.values",
        "PhotoKindEnum": "modules.inventory.models.PhotoKind.values",
        "SentBackReasonEnum": "modules.inventory.models.SentBackReason.values",
        "ReportReasonEnum": "modules.trust.models.Reason.values",
        "StoryRoleEnum": "modules.reputation.models.Role.values",
        "MessageRoleEnum": ["renter", "lister"],
        "StaffRoleEnum": "modules.identity.roles.ROLE_NAMES",
        "AccountEventEnum": "modules.identity.models.EventKind.values",
        "MoneyKindEnum": "modules.commerce.models.Kind.values",
        "MoneyCategoryEnum": "modules.commerce.models.Category.values",
        "ReportStatusEnum": "modules.trust.models.Status.values",
        "StoryStatusEnum": "modules.reputation.models.Status.values",
        "QuestionTopicEnum": "modules.trust.models.Topic.values",
        "AssistantTopicEnum": "modules.ai.reply.TOPICS",
        "VisitAnswerEnum": ["agreed", "declined", "cancelled"],
        "PlaceStateEnum": ["live", "off", "waiting", "sent_back", "draft"],
        "VisitStateEnum": "modules.messaging.models.VisitState.values",
        "SitePageEnum": "modules.ai.reply.PAGES",
    },
}

# A place leaves search when its vacancy has not been confirmed within this window. Interim value
# until the availability module sets an adaptive cadence per category (MASTER_PLAN §4, F-ML5).
LISTING_CONFIRM_WINDOW = timedelta(days=env.int("LISTING_CONFIRM_WINDOW_DAYS", default=14))
# The rent guide shows a range only from this many comparable places (ADR 0016).
RENT_GUIDE_MIN = env.int("RENT_GUIDE_MIN", default=10)
# How many listers one renter may contact in a day, so nobody can collect everyone's number.
NEW_CONVERSATIONS_PER_DAY = env.int("NEW_CONVERSATIONS_PER_DAY", default=20)
REVEALS_PER_DAY = env.int("REVEALS_PER_DAY", default=10)

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain"}},
    "root": {"handlers": ["console"], "level": env("LOG_LEVEL", default="INFO")},
}
