from datetime import timedelta

from django.conf import settings
from django.http import HttpRequest
from django.utils import timezone
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView

from common.problems import ApiProblem

_SECOND_STEP = "second_step_at"
# A working day; after that the console asks for a new code.
_SECOND_STEP_LASTS = timedelta(hours=12)


def pass_second_step(request: Request) -> None:
    """Remember in this session that the person gave a correct code (identity/second_step.py)."""
    request.session[_SECOND_STEP] = timezone.now().timestamp()


def second_step_passed(request: Request | HttpRequest) -> bool:
    if not settings.STAFF_SECOND_STEP:
        return True
    at = float(request.session.get(_SECOND_STEP, 0))
    return at > (timezone.now() - _SECOND_STEP_LASTS).timestamp()


def require_second_step(request: Request) -> None:
    if not second_step_passed(request):
        raise ApiProblem(403, "SECOND_STEP_NEEDED")


class StaffPermission(BasePermission):
    """Staff with the Django permission named by the view's `required_permission`
    ("app_label.codename"), given through a role group (modules/identity/roles.py), who also gave
    the second step's code."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        permission = str(getattr(view, "required_permission", ""))
        allowed = bool(
            permission
            and user.is_authenticated
            and getattr(user, "is_staff", False)
            and user.has_perm(permission)
        )
        if allowed:
            require_second_step(request)
        return allowed
