"""Local development: the Docker stack in infra/docker."""

from .base import *  # noqa: F403
from .base import env

DEBUG = True
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "api"])
CSRF_TRUSTED_ORIGINS = env.list("DJANGO_CSRF_TRUSTED_ORIGINS", default=["http://localhost:3000"])

SMS_BACKEND = env("SMS_BACKEND", default="console")
AUTH_TEST_CODE = env("AUTH_TEST_CODE", default="")
