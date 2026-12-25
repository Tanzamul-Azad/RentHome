"""Tests: fast password hashing, nothing sent anywhere."""

from .base import *  # noqa: F403

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

ALLOW_CONSOLE_SMS = True
SMS_SEND_ENABLED = False
CHECKOUT_START = CHECKOUT_TOKEN = CHECKOUT_URL = CHECKOUT_ORIGIN = BACKUP_MARKER = ""
SITE_STAGE = "preview"
SMS_BACKEND = "console"
# Never a real call to the model, whatever the developer has in .env.
OPENAI_API_KEY = ""
GEMINI_API_KEY = ""
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"] = {  # noqa: F405
    "auth": "1000/min",
    "writes": "1000/min",
    "assistant": "1000/min",
}
# The limits the tests check, whatever the local stack sets for the browser tests.
AUTH_CODE_RESEND = 60
AUTH_CODES_PER_HOUR = 5
# test_second_step.py turns it on.
STAFF_SECOND_STEP = False
# No shared cache in tests: every answer is computed, and no test sees another's cached answer.
CACHES = {"default": {"BACKEND": "django.core.cache.backends.dummy.DummyCache"}}
CELERY_TASK_ALWAYS_EAGER = True
# Uploaded photos stay in memory.
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}
