"""Tests: fast password hashing, nothing sent anywhere."""

from .base import *  # noqa: F403

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

SMS_BACKEND = "console"
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"] = {"auth": "1000/min"}  # noqa: F405
# The limits the tests check, whatever the local stack sets for the browser tests.
AUTH_CODE_RESEND = 60
AUTH_CODES_PER_HOUR = 5
