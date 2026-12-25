"""Staff roles as Django groups, kept in step after every migrate.

- Reviewer: decides reports, approves or rejects listings and records verification checks.
- Support: looks up accounts and their sign-in history, suspends and restores them, reads
  reports and answers questions from the help page.
Neither role can change prices, delete data or grant roles; that stays with admins.
A person gets a role in Django Admin (Users → groups) and needs "staff status" to sign in there.
"""

from typing import Any

from django.contrib.auth.models import Group, Permission

ROLES: dict[str, list[str]] = {
    "Reviewer": [
        "trust.view_report",
        "trust.change_report",
        "inventory.view_listing",
        "inventory.change_listing",
        "inventory.view_photo",
        "inventory.view_commute",
        "verification.view_check",
        "verification.add_check",
        "verification.change_check",
        "analytics.view_searchday",
    ],
    "Support": [
        "identity.view_account",
        "identity.change_account",
        "identity.view_preferences",
        "identity.view_securityevent",
        "notifications.view_delivery",
        "trust.view_report",
        "trust.view_question",
        "trust.change_question",
        "inventory.view_listing",
        "messaging.view_reveal",
        "analytics.view_searchday",
    ],
}


def ensure_roles(**kwargs: Any) -> None:
    for name, codes in ROLES.items():
        group, _ = Group.objects.get_or_create(name=name)
        wanted = []
        for code in codes:
            app_label, codename = code.split(".")
            permission = Permission.objects.filter(
                content_type__app_label=app_label, codename=codename
            ).first()
            if permission:
                wanted.append(permission)
        group.permissions.set(wanted)
