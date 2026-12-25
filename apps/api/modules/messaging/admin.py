from django.contrib import admin
from django.http import HttpRequest

from .models import Reveal


@admin.register(Reveal)
class RevealAdmin(admin.ModelAdmin[Reveal]):
    """Who saw whose number, for support. Messages are private and have no admin page."""

    list_display = ["at", "listing", "renter", "lister"]
    search_fields = ["listing", "renter", "lister"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(self, request: HttpRequest, obj: Reveal | None = None) -> bool:
        return False
