"""A renter's own lists: saved places and new-match alerts (packages/contracts/src/me.ts)."""

from datetime import datetime, timedelta
from typing import Any

from django.conf import settings
from django.db import transaction
from django.http import QueryDict

from common import locks
from common.problems import ApiProblem
from modules.geo import services as geo
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.notifications import services as notifications
from modules.notifications import templates

from .models import Alert, SavedPlace
from .params import parse_query
from .services import _matching, iso


def saved_ids(account: str) -> list[str]:
    return list(SavedPlace.objects.filter(account=account).values_list("listing", flat=True))


def save(account: str, listing: str) -> None:
    if not inventory.exists(listing):
        raise ApiProblem(404, "NOT_FOUND")
    SavedPlace.objects.get_or_create(account=account, listing=listing)


def unsave(account: str, listing: str) -> None:
    SavedPlace.objects.filter(account=account, listing=listing).delete()


def forget(account: str) -> None:
    """A deleted account's saved places and alerts go with it (identity's ACCOUNT_DELETED)."""
    SavedPlace.objects.filter(account=account).delete()
    Alert.objects.filter(account=account).delete()


def alert_json(alert: Alert) -> dict[str, Any]:
    return {
        "id": alert.public_id,
        "query": alert.query,
        "channels": {"sms": alert.sms, "email": alert.email},
        "frequency": alert.frequency,
        "createdAt": iso(alert.created_at),
    }


def alerts(account: str) -> list[dict[str, Any]]:
    return [alert_json(alert) for alert in Alert.objects.filter(account=account)]


def stop_alert(account: str, alert: str) -> None:
    """Stop one of the person's own alerts. Safe to repeat."""
    Alert.objects.filter(account=account, public_id=alert).delete()


@transaction.atomic
def set_alert(
    account: str, query: str, sms: bool, email: bool, frequency: str, now: datetime
) -> dict[str, Any]:
    """Create the alert for a search, replacing an earlier one for the same search."""
    contact = identity.contact(account)
    if contact is None or (sms and not contact.phone) or (email and not contact.email):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "channels", "code": "NO_CHANNEL"}])
    locks.until_commit(f"alerts:{account}")
    Alert.objects.filter(account=account, query=query).delete()
    alert = Alert.objects.create(
        account=account,
        query=query,
        sms=sms,
        email=email,
        frequency=frequency,
        checked_at=now,
    )
    return alert_json(alert)


def _due(alert: Alert, now: datetime) -> bool:
    if alert.frequency == "instant" or alert.last_sent_at is None:
        return True
    return alert.last_sent_at <= now - timedelta(hours=23)


def send_due(now: datetime) -> int:
    """Send each due alert that has new matches. Returns how many messages were sent."""
    areas = geo.area_slugs()
    sent = 0
    for alert in Alert.objects.iterator(chunk_size=500):
        if not _due(alert, now):
            continue
        query = parse_query(QueryDict(alert.query), areas)
        new = _matching(query, now, query.include_unknown).filter(
            listed_at__gt=alert.checked_at, listed_at__lte=now
        )
        count = new.count()
        alert.checked_at = now
        if count:
            sent += _notify(alert, count)
            alert.last_sent_at = now
        alert.save(update_fields=["checked_at", "last_sent_at"])
    return sent


def _notify(alert: Alert, count: int) -> int:
    contact = identity.contact(alert.account)
    if contact is None:
        return 0
    link = f"{settings.SITE_URL}/{contact.lang}/search?{alert.query}"
    text = templates.ALERT_TEXT[contact.lang].format(count=count, link=link)
    sent = 0
    if alert.sms and contact.phone and notifications.sms_available():
        notifications.send_sms(contact.phone, text, "new_matches")
        sent += 1
    if alert.email and contact.email:
        notifications.send_email(
            contact.email, templates.ALERT_SUBJECT[contact.lang], text, "new_matches"
        )
        sent += 1
    return sent
