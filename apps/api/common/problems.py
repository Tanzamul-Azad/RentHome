"""RFC 9457 `application/problem+json` errors with a stable `code` (packages/contracts `Problem`).

Screens map `code` to bn/en text; `detail` is for logs and developers, never shown to people.
"""

import logging
import math
import uuid
from typing import Any

from django.core.exceptions import PermissionDenied
from django.http import Http404, HttpRequest, JsonResponse
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)

CONTENT_TYPE = "application/problem+json"


class ApiProblem(exceptions.APIException):
    """Raise from a view or service to answer with a specific problem code."""

    def __init__(self, status_code: int, code: str, detail: str = "", **extra: Any) -> None:
        super().__init__(detail=detail or code, code=code)
        self.status_code = status_code
        self.problem_code = code
        self.extra = extra


def problem(status_code: int, code: str, **fields: Any) -> dict[str, Any]:
    return {
        "status": status_code,
        "code": code,
        **{k: v for k, v in fields.items() if v is not None},
    }


def _field_errors(detail: Any, prefix: str = "") -> list[dict[str, str]]:
    """Flatten DRF's nested validation errors to [{field, code}]."""
    if isinstance(detail, dict):
        return [
            error
            for key, value in detail.items()
            for error in _field_errors(value, f"{prefix}.{key}" if prefix else str(key))
        ]
    if isinstance(detail, list):
        if all(isinstance(item, exceptions.ErrorDetail) for item in detail):
            return [
                {"field": prefix or "non_field_errors", "code": str(item.code)} for item in detail
            ]
        return [
            error
            for index, value in enumerate(detail)
            for error in _field_errors(value, f"{prefix}.{index}")
        ]
    if isinstance(detail, exceptions.ErrorDetail):
        return [{"field": prefix or "non_field_errors", "code": str(detail.code)}]
    return []


_CODES: list[tuple[type[Exception], str]] = [
    (ApiProblem, ""),
    (exceptions.ValidationError, "VALIDATION"),
    (exceptions.NotAuthenticated, "NOT_SIGNED_IN"),
    (exceptions.AuthenticationFailed, "NOT_SIGNED_IN"),
    (exceptions.PermissionDenied, "FORBIDDEN"),
    (exceptions.NotFound, "NOT_FOUND"),
    (exceptions.MethodNotAllowed, "METHOD_NOT_ALLOWED"),
    (exceptions.NotAcceptable, "NOT_ACCEPTABLE"),
    (exceptions.UnsupportedMediaType, "UNSUPPORTED_MEDIA_TYPE"),
    (exceptions.ParseError, "BAD_REQUEST"),
    (exceptions.Throttled, "RATE_LIMITED"),
]


def problem_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    if isinstance(exc, Http404):
        exc = exceptions.NotFound()
    elif isinstance(exc, PermissionDenied):
        exc = exceptions.PermissionDenied()

    response = exception_handler(exc, context)
    if response is None:
        # Unexpected: logged with a reference people can quote to support; nothing internal leaks.
        ref = uuid.uuid4().hex[:10]
        logger.exception("Unhandled API error ref=%s", ref, exc_info=exc)
        return Response(
            problem(status.HTTP_500_INTERNAL_SERVER_ERROR, "SERVER_ERROR", ref=ref),
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content_type=CONTENT_TYPE,
        )

    if isinstance(exc, exceptions.NotAuthenticated | exceptions.AuthenticationFailed):
        # Session auth has no WWW-Authenticate scheme, so DRF says 403; signed out is 401.
        response.status_code = status.HTTP_401_UNAUTHORIZED
    code = next((name for kind, name in _CODES if isinstance(exc, kind)), "ERROR")
    body = problem(response.status_code, code)
    if isinstance(exc, ApiProblem):
        body = problem(response.status_code, exc.problem_code, **exc.extra)
    elif isinstance(exc, exceptions.ValidationError):
        body["errors"] = _field_errors(exc.detail)
    elif isinstance(exc, exceptions.Throttled):
        wait: float | None = getattr(exc, "wait", None)  # set by DRF; missing from the stubs
        if wait is not None:
            body["retryAfter"] = math.ceil(wait)

    response.data = body
    response.content_type = CONTENT_TYPE
    return response


def not_found(request: HttpRequest, exception: Exception | None = None) -> JsonResponse:
    """Plain Django 404s (unknown paths) in the same format as the API's."""
    return JsonResponse(problem(404, "NOT_FOUND"), status=404, content_type=CONTENT_TYPE)


def server_error(request: HttpRequest) -> JsonResponse:
    return JsonResponse(problem(500, "SERVER_ERROR"), status=500, content_type=CONTENT_TYPE)
