from django.contrib import admin
from django.http import HttpRequest

from .models import Delivery


@admin.register(Delivery)
class DeliveryAdmin(admin.ModelAdmin[Delivery]):
    list_display = ["sent_at", "template", "channel", "to_masked"]
    list_filter = ["channel", "template"]
    readonly_fields = ["channel", "to_masked", "template", "sent_at"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False
