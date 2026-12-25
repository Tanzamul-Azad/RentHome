"""Staff roles as Django groups, kept in step after every migrate.

- Reviewer: decides reports, approves or rejects listings and records verification checks.
- Finance: writes down what came in and went out.
- Support: looks up accounts and their sign-in history, suspends and restores them, reads
  reports, answers questions from the help page and decides which stories are shown.
No role can change prices, delete data or grant roles; that stays with admins.
An admin gives a role in the console (People); the first admin comes from `manage.py make_admin`.
"""

from typing import Any

from django.contrib.auth.models import Group, Permission, User

NO_ROLE = "none"
ADMIN = "admin"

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
    "Finance": [
        "commerce.view_entry",
        "commerce.add_entry",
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
        "reputation.view_story",
        "reputation.change_story",
        "inventory.view_listing",
        "messaging.view_reveal",
        "analytics.view_searchday",
    ],
}


ROLE_NAMES = [NO_ROLE, *ROLES, ADMIN]

# The console's sections, in the order it shows them, and what each one needs.
SECTIONS = {
    "overview": "analytics.view_searchday",
    "places": "inventory.change_listing",
    "reports": "trust.change_report",
    "questions": "trust.change_question",
    "stories": "reputation.change_story",
    "people": "identity.view_account",
    "money": "commerce.view_entry",
    "log": "audit.view_entry",
}


def sections_of(user: User) -> list[str]:
    if not user.is_staff:
        return []
    return [name for name, needed in SECTIONS.items() if user.has_perm(needed)]


def role_of(user: User) -> str:
    if user.is_superuser:
        return ADMIN
    named = next((group.name for group in user.groups.all() if group.name in ROLES), NO_ROLE)
    return named if user.is_staff else NO_ROLE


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
