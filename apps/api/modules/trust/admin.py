from django.contrib import admin
from django.forms import ModelForm
from django.http import HttpRequest
from django.utils import timezone

from .models import Report, Status


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin[Report]):
    list_display = ["reference", "listing", "reason", "status", "created_at"]
    list_filter = ["status", "reason"]
    search_fields = ["reference", "listing"]
    readonly_fields = ["reference", "listing", "reason", "details", "reporter", "created_at"]
    fields = [*readonly_fields, "status", "decision_note", "decided_at"]

    def save_model(
        self, request: HttpRequest, obj: Report, form: ModelForm[Report], change: bool
    ) -> None:
        if obj.status != Status.OPEN and obj.decided_at is None:
            obj.decided_at = timezone.now()
        super().save_model(request, obj, form, change)
