from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView


class StaffPermission(BasePermission):
    """Staff with the Django permission named by the view's `required_permission`
    ("app_label.codename"), given through a role group (modules/identity/roles.py)."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        permission = str(getattr(view, "required_permission", ""))
        return bool(
            permission
            and user.is_authenticated
            and getattr(user, "is_staff", False)
            and user.has_perm(permission)
        )
