from django.contrib import admin, messages
from django.db.models import QuerySet
from django.http import HttpRequest
from django.utils import timezone

from . import services
from .models import Account, Preferences, SecurityEvent
from .staff import ERASED


@admin.register(Account)
class AccountAdmin(admin.ModelAdmin[Account]):
    list_display = [
        "public_id",
        "first_name",
        "last_name",
        "intent",
        "occupation",
        "is_active",
        "profile_complete",
        "created_at",
    ]
    list_filter = ["intent", "occupation", "gender", "profile_complete", "user__is_active"]
    search_fields = ["public_id", "first_name", "last_name", "phone", "user__email"]
    readonly_fields = ["user", "public_id", "created_at", "terms_accepted_at", "version"]
    list_select_related = ["user"]
    actions = ["suspend", "restore"]

    @admin.display(boolean=True, description="Active")
    def is_active(self, account: Account) -> bool:
        return account.user.is_active

    @admin.action(description="Suspend: sign out and stop signing in; their places leave search")
    def suspend(self, request: HttpRequest, accounts: QuerySet[Account]) -> None:
        self._set(request, accounts, suspended=True)

    @admin.action(description="Restore suspended accounts")
    def restore(self, request: HttpRequest, accounts: QuerySet[Account]) -> None:
        self._set(request, accounts, suspended=False)

    def _set(self, request: HttpRequest, accounts: QuerySet[Account], *, suspended: bool) -> None:
        by = services.account_id(request.user) or ""
        for account in accounts.exclude(ERASED):
            services.set_suspended(account.public_id, suspended, by, timezone.now())
        word = "Suspended" if suspended else "Restored"
        count = accounts.exclude(ERASED).count()
        self.message_user(request, f"{word} {count} account(s).", messages.SUCCESS)


@admin.register(Preferences)
class PreferencesAdmin(admin.ModelAdmin[Preferences]):
    list_display = ["account", "max_budget", "move_in", "updated_at"]


@admin.register(SecurityEvent)
class SecurityEventAdmin(admin.ModelAdmin[SecurityEvent]):
    """Read-only: the log is evidence, so nobody edits or adds to it by hand."""

    list_display = ["at", "kind", "account", "method", "network", "by"]
    list_filter = ["kind", "method"]
    search_fields = ["account", "network"]
    date_hierarchy = "at"

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(self, request: HttpRequest, obj: object = None) -> bool:
        return False

    def has_delete_permission(self, request: HttpRequest, obj: object = None) -> bool:
        return False
