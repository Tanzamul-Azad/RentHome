"""Public search answers, kept briefly in the shared cache and by browsers and CDNs.

Every answer is stored under the projection's current version; any change to the projection
gives it a new version once committed, so a cached answer never outlives a change by more than
the commit. Without changes, an answer lives SEARCH_CACHE_SECONDS (freshness labels move slowly).
"""

import hashlib
import secrets
from collections.abc import Callable
from typing import Any

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from rest_framework.request import Request
from rest_framework.response import Response

VERSION_KEY = "discovery:version"


def _bump() -> None:
    cache.set(VERSION_KEY, secrets.token_hex(4), None)


def projection_changed() -> None:
    transaction.on_commit(_bump)


def public_answer(request: Request, build: Callable[[], Any]) -> Response:
    seconds = int(settings.SEARCH_CACHE_SECONDS)
    version = cache.get(VERSION_KEY) or "0"
    path = hashlib.sha256(request.get_full_path().encode()).hexdigest()
    key = f"public:{version}:{path}"
    body = cache.get(key)
    if body is None:
        body = build()
        cache.set(key, body, seconds)
    response = Response(body)
    response["Cache-Control"] = f"public, max-age={seconds}, stale-while-revalidate={seconds * 2}"
    return response
