from datetime import datetime, timedelta
from typing import Any
from uuid import UUID

from django.conf import settings
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from django.utils.crypto import salted_hmac

from common import locks
from common.problems import ApiProblem
from modules.identity import services as identity
from modules.notifications import services as notifications

from .models import Grant


def _key(phone: str) -> str:
    return salted_hmac("authority.phone", phone, algorithm="sha256").hexdigest()


def invite(
    listing: str, agent: str, phone: str, block: str, rent: int, floor: int, now: datetime
) -> None:
    recipient = identity.normalize("sms", phone)
    contact = identity.contact(agent)
    if not contact or recipient == contact.phone:
        raise ApiProblem(400, "INVALID_INPUT")
    digest = _key(recipient)
    locks.until_commit(f"invite-agent:{agent}")
    locks.until_commit(f"invite-owner:{digest}")
    recent = Grant.objects.filter(requested_at__gt=now - timedelta(days=1))
    if recent.filter(recipient=digest).count() >= 3 or recent.filter(agent=agent).count() >= 10:
        raise ApiProblem(429, "TOO_MANY_ATTEMPTS")
    close(listing)
    Grant.objects.create(
        listing=listing,
        agent=agent,
        recipient=digest,
        block=block,
        rent=rent,
        floor=floor,
        requested_at=now,
        expires_at=now + timedelta(days=2),
    )
    notifications.send_sms(
        recipient,
        f"Find Space: {listing} বাসা ভাড়া দেওয়ার অনুমতি চাওয়া হয়েছে। "
        "৪৮ ঘণ্টার মধ্যে ফোন দিয়ে সাইন ইন করুন। কোড কাউকে দেবেন না। "
        f"{settings.SITE_URL.rstrip('/')}/bn/host",
        "owner_request",
    )


def close(listing: str) -> None:
    Grant.objects.filter(listing=listing, closed_at=None).update(
        closed_at=timezone.now(), version=F("version") + 1, recipient=""
    )


def approved(listings: list[str]) -> set[tuple[str, str]]:
    if not listings:
        return set()
    return set(
        Grant.objects.filter(
            listing__in=listings,
            closed_at=None,
            accepted_at__isnull=False,
            expires_at__gt=timezone.now(),
        ).values_list("listing", "agent")
    )


def valid_until(listing: str, agent: str) -> datetime | None:
    grant = Grant.objects.filter(
        listing=listing,
        agent=agent,
        accepted_at__isnull=False,
        closed_at=None,
        expires_at__gt=timezone.now(),
    ).first()
    return grant.expires_at if grant else None


def _mine(account: str) -> Q:
    contact = identity.contact(account)
    query = Q(owner=account)
    if contact and contact.phone:
        query |= Q(owner="", recipient=_key(contact.phone))
    return query


def permissions(account: str) -> list[dict[str, Any]]:
    rows = list(
        Grant.objects.filter(
            _mine(account), closed_at=None, expires_at__gt=timezone.now()
        ).order_by("-requested_at")
    )
    names = identity.first_names([row.agent for row in rows])
    return [
        {
            "id": str(row.id),
            "listing": row.listing,
            "agent": row.agent,
            "names": names.get(row.agent, {}),
            "block": row.block,
            "floor": row.floor,
            "rent": row.rent,
            "version": row.version,
            "expires": row.expires_at.isoformat(),
            "active": bool(row.accepted_at),
        }
        for row in rows
    ]


@transaction.atomic
def decide(pk: UUID, account: str, version: int, approve: bool, phone_login: int) -> None:
    from modules.inventory import services as inventory

    now = timezone.now()
    rows = Grant.objects.filter(_mine(account), pk=pk, closed_at=None)
    listing = rows.values_list("listing", flat=True).first()
    if not listing:
        raise ApiProblem(404, "NOT_FOUND")
    inventory.lock_represented(listing)
    grant = rows.select_for_update().first()
    if (
        not grant
        or grant.expires_at <= now
        or grant.version != version
        or (approve and grant.accepted_at)
    ):
        raise ApiProblem(409, "VERSION_CONFLICT")
    if approve:
        if not 0 <= now.timestamp() - phone_login < 600:
            raise ApiProblem(403, "PHONE_LOGIN_REQUIRED")
        grant.accepted_at = now
        grant.expires_at = now + timedelta(days=90)
        grant.owner = account
        grant.recipient = ""
        grant.version += 1
        grant.save()
    else:
        inventory.withdraw_permission(listing)


def sweep(query: Q) -> int:
    from modules.inventory import services as inventory

    count = 0
    rows = Grant.objects.filter(query, closed_at=None)
    for pk, listing in list(rows.values_list("pk", "listing")):
        with transaction.atomic():
            inventory.lock_represented(listing)
            if rows.filter(pk=pk).exists():
                inventory.withdraw_permission(listing)
                count += 1
    return count


def forget(account: str) -> None:
    sweep(Q(owner=account))
    Grant.objects.filter(owner=account).update(owner="")
