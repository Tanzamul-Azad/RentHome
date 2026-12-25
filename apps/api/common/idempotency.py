"""Idempotency-Key handling for state-changing requests (REQUIREMENTS: every POST takes one).

The browser sends one key per user action and the same key when it retries that action. The first
successful answer is stored and replayed for the same key, so a retry after a lost response never
does the work twice. Keys are scoped to the account or session that sent them.
"""

import json
import re
from collections.abc import Callable
from datetime import datetime, timedelta
from functools import wraps
from typing import Any

from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from rest_framework.request import Request
from rest_framework.response import Response

from . import locks
from .models import IdempotencyRecord
from .problems import ApiProblem

# A key older than this no longer replays (and may be purged).
KEEP_FOR = timedelta(hours=24)
_KEY = re.compile(r"^[A-Za-z0-9_-]{8,64}$")


def require_key(request: Request) -> str:
    """The request's Idempotency-Key, or a 400 problem when it is missing or malformed."""
    key = request.headers.get("Idempotency-Key", "")
    if not _KEY.fullmatch(key):
        raise ApiProblem(400, "IDEMPOTENCY_KEY_REQUIRED")
    return key


def _scope(request: Request) -> str:
    if request.user.is_authenticated:
        return f"u:{request.user.pk}"
    session = request._request.session
    if session.session_key is None:
        session.save()
    return f"s:{session.session_key}"


def idempotent[View: Callable[..., Response]](view: View) -> View:
    """Wrap a view method: replay the stored answer for a repeated key, store a new success."""

    @wraps(view)
    def wrapper(self: Any, request: Request, *args: Any, **kwargs: Any) -> Response:
        key = require_key(request)
        scope = _scope(request)
        # The same key arriving twice at once (a double tap on a slow connection) waits for the
        # first to finish, then gets its answer.
        content = (
            request.data
            if isinstance(request.data, bytes)
            else json.dumps(request.data, sort_keys=True, separators=(",", ":")).encode()
        )
        fingerprint = salted_hmac(
            "write", request.get_full_path().encode() + b"\0" + content, algorithm="sha256"
        ).hexdigest()
        with transaction.atomic():
            locks.until_commit(f"idempotency:{scope}:{key}")
            found = IdempotencyRecord.objects.filter(
                scope=scope, key=key, created_at__gte=timezone.now() - KEEP_FOR
            ).first()
            if found is not None:
                if (
                    found.method != request.method
                    or found.path != request.path
                    or found.fingerprint != fingerprint
                ):
                    raise ApiProblem(422, "IDEMPOTENCY_KEY_REUSED")
                return Response(found.body, status=found.status)
            response = view(self, request, *args, **kwargs)
            if 200 <= response.status_code < 300:
                IdempotencyRecord.objects.update_or_create(
                    scope=scope,
                    key=key,
                    defaults={
                        "fingerprint": fingerprint,
                        "method": request.method,
                        "path": request.path,
                        "status": response.status_code,
                        "body": response.data,
                        "created_at": timezone.now(),
                    },
                )
            return response

    return wrapper  # type: ignore[return-value]


def forget_user(user_id: int) -> None:
    IdempotencyRecord.objects.filter(scope=f"u:{user_id}").delete()


def purge(now: datetime | None = None) -> int:
    """Delete records too old to replay. Returns how many were removed."""
    moment = now or timezone.now()
    deleted, _ = IdempotencyRecord.objects.filter(created_at__lt=moment - KEEP_FOR).delete()
    return deleted
