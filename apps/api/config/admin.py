from django.contrib.admin import AdminSite
from django.contrib.admin.apps import AdminConfig
from django.http import HttpRequest

from common.permissions import second_step_passed


class StaffSite(AdminSite):
    """Django Admin asks for the console's second step too, or it would be the way around it."""

    def has_permission(self, request: HttpRequest) -> bool:
        return super().has_permission(request) and second_step_passed(request)


class StaffAdminConfig(AdminConfig):
    default_site = "config.admin.StaffSite"
