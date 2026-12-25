from django.contrib import admin
from django.db.models import QuerySet
from django.http import HttpRequest
from django.utils import timezone

from modules.identity import services as identity

from . import services
from .models import Status, Story


@admin.register(Story)
class StoryAdmin(admin.ModelAdmin[Story]):
    """Staff read a story and show or decline it. Nobody can write or reword one for a person."""

    list_display = ["written_at", "status", "role", "area", "text", "sample"]
    list_filter = ["status", "sample", "role"]
    search_fields = ["account", "text"]
    readonly_fields = [
        "account",
        "role",
        "text",
        "area",
        "language",
        "status",
        "sample",
        "written_at",
        "decided_at",
    ]
    actions = ["show_in_public", "decline"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    @admin.action(description="Show in public", permissions=["change"])
    def show_in_public(self, request: HttpRequest, chosen: QuerySet[Story]) -> None:
        self._decide(request, chosen, Status.PUBLISHED)

    @admin.action(description="Do not show", permissions=["change"])
    def decline(self, request: HttpRequest, chosen: QuerySet[Story]) -> None:
        self._decide(request, chosen, Status.DECLINED)

    def _decide(self, request: HttpRequest, chosen: QuerySet[Story], status: Status) -> None:
        by = identity.signed_in_id(request.user)
        for story in chosen:
            services.decide(story.pk, status, story.written_at, by, timezone.now())
        self.message_user(request, f"{len(chosen)} {status.label.lower()}.")
