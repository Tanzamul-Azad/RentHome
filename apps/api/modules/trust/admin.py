from django.contrib import admin
from django.forms import ModelForm
from django.http import HttpRequest
from django.utils import timezone

from modules.identity import services as identity

from . import services
from .models import Question, Report, Status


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


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin[Question]):
    """Unanswered questions come first. Saving an answer sends it when the person left an email."""

    list_display = ["reference", "topic", "reply_to", "created_at", "answered_at"]
    list_filter = ["topic", ("answered_at", admin.EmptyFieldListFilter)]
    search_fields = ["reference", "reply_to", "account"]
    readonly_fields = [
        "reference",
        "topic",
        "text",
        "reply_to",
        "language",
        "account",
        "created_at",
        "answered_at",
    ]
    fields = [*readonly_fields, "answer"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def get_readonly_fields(self, request: HttpRequest, obj: Question | None = None) -> list[str]:
        # An answer that was sent stays as it was sent.
        return (
            [*self.readonly_fields, "answer"] if obj and obj.answered_at else self.readonly_fields
        )

    def save_model(
        self, request: HttpRequest, obj: Question, form: ModelForm[Question], change: bool
    ) -> None:
        if not obj.answer or obj.answered_at:
            return
        if services.answer(obj, identity.signed_in_id(request.user), timezone.now()):
            self.message_user(request, f"Answer sent to {obj.reply_to}.")
        else:
            self.message_user(request, f"Saved. Now call {obj.reply_to} with this answer.")
