"""CSRF checks for API calls made before sign-in (DRF checks CSRF only for signed-in sessions)."""

from typing import Any

from django.http import HttpRequest, HttpResponse
from django.middleware.csrf import CsrfViewMiddleware
from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from .problems import ApiProblem


class _Check(CsrfViewMiddleware):
    def _reject(self, request: HttpRequest, reason: str) -> Any:
        return reason


def _no_response(request: HttpRequest) -> HttpResponse:
    return HttpResponse()


class CsrfProtected(BasePermission):
    """Refuse a state-changing request without a matching CSRF token, signed in or not.

    The web reads the token from the `csrftoken` cookie that `GET /v1/auth/session` sets.
    """

    def has_permission(self, request: Request, view: Any) -> bool:
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        check = _Check(_no_response)
        check.process_request(request._request)
        if check.process_view(request._request, None, (), {}):  # type: ignore[arg-type]
            raise ApiProblem(403, "CSRF_FAILED")
        return True
