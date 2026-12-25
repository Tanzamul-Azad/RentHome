"""A renter's own lists: saved places and new-match alerts (packages/contracts/src/me.ts)."""

from datetime import date, datetime, timedelta
from typing import Any

from django.conf import settings
from django.db import transaction
from django.db.models import F, Func, QuerySet, Value
from django.utils import timezone

from common import locks
from common.jobs import run_later
from common.lang import Lang, amount, day, number
from common.problems import ApiProblem
from modules.geo import services as geo
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.notifications import services as notifications
from modules.notifications import templates

from .fresh import fresh
from .models import Alert, DiscoverableUnit, SavedPlace
from .params import read_query
from .services import _matching, iso

# A message names this many places; the link shows the rest.
NAMED = 3
MAX_UNSEEN = 50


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


def alert_json(alert: Alert, shown: set[str]) -> dict[str, Any]:
    return {
        "id": alert.public_id,
        "query": alert.query,
        "channels": {"sms": alert.sms, "email": alert.email},
        "frequency": alert.frequency,
        "createdAt": iso(alert.created_at),
        "newPlaces": [place for place in alert.unseen if place in shown],
    }


def alerts(account: str, now: datetime) -> list[dict[str, Any]]:
    found = list(Alert.objects.filter(account=account))
    told = {place for alert in found for place in alert.unseen}
    shown = set(fresh(now).filter(pk__in=told).values_list("pk", flat=True)) if told else set()
    return [alert_json(alert, shown) for alert in found]


def stop_alert(account: str, alert: str) -> None:
    """Stop one of the person's own alerts. Safe to repeat."""
    Alert.objects.filter(account=account, public_id=alert).delete()


def seen(account: str, alert: str) -> None:
    """The person has opened what this alert found. Safe to repeat."""
    Alert.objects.filter(account=account, public_id=alert).update(unseen=[])


def _suiting(alert: Alert, areas: set[str], now: datetime) -> QuerySet[DiscoverableUnit]:
    """The places that suit an alert now, newest first. A person's own places are not news."""
    query = read_query(alert.query, areas)
    return (
        _matching(query, now, query.include_unknown)
        .exclude(lister=alert.account)
        .order_by("-confirmed_at", "public_id")
    )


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
    alert = Alert(
        account=account,
        query=query,
        sms=sms,
        email=email,
        frequency=frequency,
        checked_at=now,
    )
    # The person has these in front of them: only what comes after is news.
    alert.known = list(_suiting(alert, geo.area_slugs(), now).values_list("pk", flat=True))
    alert.save()
    return alert_json(alert, set())


def _due(alert: Alert, now: datetime) -> bool:
    if alert.frequency == "instant" or alert.last_sent_at is None:
        return True
    return alert.last_sent_at <= now - timedelta(hours=23)


def send_due(now: datetime) -> int:
    """Send each due alert that has new matches. Returns how many messages were sent."""
    areas = geo.area_slugs()
    ids = Alert.objects.values_list("pk", flat=True)
    return sum(_look(pk, areas, now) for pk in ids.iterator(chunk_size=500))


@transaction.atomic
def _look(pk: int, areas: set[str], now: datetime) -> int:
    """Compare what suits one alert now with what suited it before, and tell the person."""
    alert = Alert.objects.select_for_update(skip_locked=True).filter(pk=pk).first()
    if alert is None or not _due(alert, now):
        return 0
    suiting = list(_suiting(alert, areas, now).values_list("pk", flat=True))
    before = None if alert.known is None else set(alert.known)
    alert.known = suiting
    alert.checked_at = now
    new = [] if before is None else [place for place in suiting if place not in before]
    return _tell(alert, new, now)


def place_opened(place: str) -> None:
    """A place came into search, or now suits more people: tell those waiting for one like it
    right away, in the background (PLACE_OPENED)."""
    if Alert.objects.filter(frequency="instant").exists():
        from . import tasks

        run_later(tasks.tell_waiting, place)


def place_closed(place: str) -> None:
    """A place left search. If it comes back, that is news again (PLACE_CLOSED)."""
    Alert.objects.filter(known__contains=[place]).update(
        known=Func(F("known"), Value(place), function="array_remove")
    )


def tell_waiting(place: str, now: datetime) -> int:
    """Tell every "at once" alert this place suits and has not heard of it."""
    areas = geo.area_slugs()
    waiting = Alert.objects.filter(frequency="instant", known__isnull=False).exclude(
        known__contains=[place]
    )
    sent = 0
    for pk in waiting.values_list("pk", flat=True).iterator(chunk_size=500):
        with transaction.atomic():
            alert = Alert.objects.select_for_update().filter(pk=pk).first()
            if alert is None or alert.known is None or place in alert.known:
                continue
            if _suiting(alert, areas, now).filter(pk=place).exists():
                alert.known = [*alert.known, place]
                sent += _tell(alert, [place], now)
    return sent


def _tell(alert: Alert, new: list[str], now: datetime) -> int:
    """Save what the alert knows and send what is new. Returns how many messages went out."""
    sent = 0
    if new:
        alert.last_sent_at = now
        alert.unseen = [*new, *(old for old in alert.unseen if old not in new)][:MAX_UNSEEN]
        sent = _notify(alert, new)
    alert.save(update_fields=["checked_at", "last_sent_at", "known", "unseen"])
    return sent


def _place_text(unit: DiscoverableUnit, lang: Lang, today: date) -> str:
    """ "Room in East Rampura, Tk 6,500 a month, vacant now"."""
    block = geo.block(unit.block)
    when = (
        templates.FREE_NOW[lang]
        if unit.available_from <= today
        else templates.FREE_FROM[lang].format(date=day(unit.available_from, lang))
    )
    price = templates.PRICE_FROM if unit.monthly_is_partial else templates.PRICE
    return templates.ALERT_PLACE[lang].format(
        place=templates.PLACE_NAME[lang][unit.category],
        block=(block.name_bn if lang == "bn" else block.name_en) if block else "",
        price=price[lang].format(amount=amount(unit.monthly_total, lang)),
        when=when,
    )


def _notify(alert: Alert, new: list[str]) -> int:
    contact = identity.contact(alert.account)
    if contact is None:
        return 0
    lang: Lang = contact.lang
    site = f"{settings.SITE_URL}/{lang}"
    today = timezone.localdate()
    units = {unit.pk: unit for unit in DiscoverableUnit.objects.filter(pk__in=new[:NAMED])}
    named = [_place_text(units[pk], lang, today) for pk in new[:NAMED] if pk in units]
    if len(new) == 1:
        link = f"{site}/listing/{new[0]}"
        subject = templates.ALERT_ONE_SUBJECT[lang].format(place=named[0])
        text = templates.ALERT_ONE[lang].format(place=named[0], link=link)
    else:
        count = number(len(new), lang)
        link = f"{site}/search?{alert.query}"
        subject = templates.ALERT_MANY_SUBJECT[lang].format(count=count)
        text = templates.ALERT_MANY[lang].format(count=count, places="\n".join(named), link=link)
    sent = 0
    if alert.sms and contact.phone and notifications.sms_available():
        notifications.send_sms(contact.phone, text, "new_matches")
        sent += 1
    if alert.email and contact.email:
        stop = templates.ALERT_STOP[lang].format(link=f"{site}/me")
        notifications.send_email(contact.email, subject, f"{text}\n\n{stop}", "new_matches")
        sent += 1
    return sent
