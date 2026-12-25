"""What staff see and do about people's accounts (the console's People section)."""

from collections.abc import Iterable
from datetime import datetime
from typing import Any

from django.contrib.auth.models import Group, User
from django.db import transaction
from django.db.models import Q, QuerySet

from common import events
from common.problems import ApiProblem
from modules.audit import services as audit
from modules.notifications import services as notifications

from . import security
from .models import Account, EventKind, Intent, SecurityEvent
from .roles import ADMIN, NO_ROLE, ROLES, role_of

# An account its owner deleted: nothing of theirs is left, only the public id in our records.
ERASED = Q(user__is_active=False, user__email="", phone__isnull=True)

GROUPS = ("all", "owners", "suspended", "staff")
HISTORY = 12


def _matching(text: str) -> Q:
    """Any part of a name or email, a whole or partial number, or an account id."""
    digits = "".join(ch for ch in text if ch.isdecimal())
    found = Q(public_id=text) | Q(user__email__icontains=text)
    for word in text.split():
        found |= (
            Q(first_name__icontains=word)
            | Q(last_name__icontains=word)
            | Q(first_name_bn__icontains=word)
        )
    if len(digits) >= 4:
        # +880 17… and 017… are the same number; int() reads Bangla digits too.
        latin = "".join(str(int(digit)) for digit in digits)
        found |= Q(phone__contains=latin.removeprefix("88"))
    return found


def _in_group(group: str) -> QuerySet[Account]:
    people = Account.objects.exclude(ERASED).select_related("user").prefetch_related("user__groups")
    if group == "owners":
        return people.filter(intent__in=[Intent.LIST, Intent.BOTH])
    if group == "suspended":
        return people.filter(user__is_active=False)
    if group == "staff":
        return people.filter(user__is_staff=True)
    return people


def ids_matching(text: str) -> list[str]:
    """Accounts a search for a person finds, for lists of what belongs to people."""
    return list(Account.objects.filter(_matching(text)).values_list("public_id", flat=True)[:200])


def _row(account: Account) -> dict[str, Any]:
    return {
        "id": account.public_id,
        "firstName": account.first_name,
        "lastName": account.last_name,
        "intent": account.intent or None,
        "phoneMasked": notifications.mask(account.phone) if account.phone else None,
        "emailMasked": notifications.mask(account.user.email) if account.user.email else None,
        "since": account.created_at.isoformat(),
        "suspended": not account.user.is_active,
        "role": role_of(account.user),
    }


def directory(text: str, group: str, offset: int, limit: int) -> dict[str, Any]:
    people = _in_group(group)
    if text:
        people = people.filter(_matching(text))
    page = people.order_by("-created_at", "-pk")[offset : offset + limit]
    return {"people": [_row(account) for account in page], "total": people.count()}


def _account(public_id: str) -> Account:
    account = Account.objects.select_related("user").filter(public_id=public_id).first()
    if account is None:
        raise ApiProblem(404, "NOT_FOUND")
    return account


def _is_erased(account: Account) -> bool:
    return Account.objects.filter(ERASED, pk=account.pk).exists()


def one(public_id: str, viewer: User) -> dict[str, Any]:
    account = _account(public_id)
    changeable = _refusal(account, viewer) is None
    return {
        **_row(account),
        "erased": _is_erased(account),
        "occupation": account.occupation or None,
        "profileComplete": account.profile_complete,
        "google": account.social_logins.filter(provider="google").exists(),
        "history": [_event(event) for event in _events().filter(account=public_id)[:HISTORY]],
        "mayChangeAccess": changeable and viewer.has_perm("identity.change_account"),
        "mayChangeRole": changeable and viewer.is_superuser,
    }


def contact(public_id: str, by: str) -> dict[str, Any]:
    """The full number and email, to call or write to someone. Who asked is written down."""
    account = _account(public_id)
    with transaction.atomic():
        audit.record(by, audit.Action.CONTACT_SEEN, public_id)
    return {"phone": account.phone, "email": account.user.email or None}


def _refusal(account: Account, by: User) -> str | None:
    """Why this member of staff may not change this account."""
    if _is_erased(account):
        return "ERASED_ACCOUNT"
    if account.user_id == by.pk:
        return "OWN_ACCOUNT"
    if account.user.is_staff and not by.is_superuser:
        return "STAFF_ACCOUNT"
    return None


def _may_change(account: Account, by: User) -> None:
    refusal = _refusal(account, by)
    if refusal:
        raise ApiProblem(403, refusal)


@transaction.atomic
def set_access(public_id: str, suspended: bool, reason: str, by: User, now: datetime) -> None:
    account = _account(public_id)
    _may_change(account, by)
    if account.user.is_active != suspended:
        raise ApiProblem(409, "ALREADY_DECIDED")
    set_suspended(public_id, suspended, by.account.public_id, now, reason)


@transaction.atomic
def set_suspended(
    public_id: str, suspended: bool, by: str, now: datetime, reason: str = ""
) -> None:
    """Stop (or allow again) an account. A suspended account is signed out everywhere at its next
    request, cannot sign in, and its places leave search."""
    account = _account(public_id)
    account.user.is_active = not suspended
    account.user.save(update_fields=["is_active"])
    security.record(EventKind.SUSPENDED if suspended else EventKind.RESTORED, public_id, now, by=by)
    action = audit.Action.PERSON_SUSPENDED if suspended else audit.Action.PERSON_RESTORED
    audit.record(by, action, public_id, reason)
    events.publish(events.ACCOUNT_CHANGED, public_id)


@transaction.atomic
def set_role(public_id: str, role: str, by: User) -> None:
    account = _account(public_id)
    _may_change(account, by)
    give_role(account, role, by.account.public_id)


def give_role(account: Account, role: str, by: str) -> None:
    """One role at a time. "admin" may do everything; NO_ROLE takes staff rights away."""
    user = account.user
    user.is_staff = role != NO_ROLE
    user.is_superuser = role == ADMIN
    user.save(update_fields=["is_staff", "is_superuser"])
    user.groups.set(Group.objects.filter(name=role) if role in ROLES else [])
    audit.record(by, audit.Action.ROLE_CHANGED, account.public_id, role)


def _events() -> QuerySet[SecurityEvent]:
    return SecurityEvent.objects.order_by("-pk")


def _event(event: SecurityEvent) -> dict[str, Any]:
    return {
        "id": event.pk,
        "at": event.at.isoformat(),
        "account": event.account,
        "kind": event.kind,
        "method": event.method,
        "network": event.network,
    }


def full_names(public_ids: Iterable[str]) -> dict[str, str]:
    """First and last names, for staff pages only. A deleted account has none."""
    found = Account.objects.exclude(ERASED).filter(public_id__in=set(public_ids))
    return {a.public_id: f"{a.first_name} {a.last_name}".strip() or a.public_id for a in found}


def sign_ins(before: int | None, limit: int) -> dict[str, Any]:
    """Sign-ins, failed tries, locks and suspensions of everyone, newest first."""
    rows = _events()
    if before:
        rows = rows.filter(pk__lt=before)
    page = list(rows[: limit + 1])
    names = full_names([event.account for event in page])
    return {
        "events": [{**_event(e), "name": names.get(e.account)} for e in page[:limit]],
        "next": page[limit - 1].pk if len(page) > limit else None,
    }
