"""Local development: the Docker stack in infra/docker."""

from .base import *  # noqa: F403
from .base import DATABASES, env

DEBUG = True
# The development server answers on a new thread each time. Kept connections would pile up.
DATABASES["default"]["CONN_MAX_AGE"] = 0
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "api"])
CSRF_TRUSTED_ORIGINS = env.list("DJANGO_CSRF_TRUSTED_ORIGINS", default=["http://localhost:3000"])

ALLOW_CONSOLE_SMS = True
SMS_BACKEND = env("SMS_BACKEND", default="console")
AUTH_TEST_CODE = env("AUTH_TEST_CODE", default="")
# Off here, so the sample staff open the console at once; set it to try the second step.
STAFF_SECOND_STEP = env.bool("STAFF_SECOND_STEP", default=False)
