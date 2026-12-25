from django.contrib import admin
from django.db.models import QuerySet
from django.forms import ModelForm
from django.http import HttpRequest

from common import events

from .models import Check


@admin.register(Check)
class CheckAdmin(admin.ModelAdmin[Check]):
    list_display = ["listing", "kind", "checked_at"]
    list_filter = ["kind"]
    search_fields = ["listing"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(self, request: HttpRequest, obj: Check | None = None) -> bool:
        return False

    def save_model(
        self, request: HttpRequest, obj: Check, form: ModelForm[Check], change: bool
    ) -> None:
        super().save_model(request, obj, form, change)
        events.publish(events.CHECKS_CHANGED, obj.listing)

    def delete_model(self, request: HttpRequest, obj: Check) -> None:
        listing = obj.listing
        super().delete_model(request, obj)
        events.publish(events.CHECKS_CHANGED, listing)

    def delete_queryset(self, request: HttpRequest, queryset: QuerySet[Check]) -> None:
        listings = set(queryset.values_list("listing", flat=True))
        super().delete_queryset(request, queryset)
        for listing in listings:
            events.publish(events.CHECKS_CHANGED, listing)
