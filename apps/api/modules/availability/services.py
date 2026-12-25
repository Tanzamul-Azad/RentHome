"""The availability module's public interface: "still vacant?" reminders and one-tap answers.

A reminder carries a signed link that works without signing in. The link names one place at one
version, so it can only answer for that place, and stops working after any change to it.
"""

from datetime import datetime, timedelta
from typing import Any

from django.conf import settings
from django.core import signing
from django.db import transaction

from common.problems import ApiProblem
from modules.geo import services as geo
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.notifications import services as notifications
from modules.notifications import templates

from .models import Reminder

# Days after a confirmation. The place leaves search at LISTING_CONFIRM_WINDOW (14 days).
STAGES = (timedelta(days=7), timedelta(days=10), timedelta(days=13))
_SALT = "availability.answer"


def _token(public_id: str, version: int) -> str:
    return signing.dumps([public_id, version], salt=_SALT, compress=True)


def _open(token: str) -> tuple[inventory.Vacancy, int]:
    """The place a link is about, or why the link no longer works."""
    try:
        public_id, version = signing.loads(
            token, salt=_SALT, max_age=settings.LISTING_CONFIRM_WINDOW
        )
    except signing.BadSignature as error:
        raise ApiProblem(410, "LINK_EXPIRED") from error
    place = inventory.vacancy(public_id)
    if place is None:
        raise ApiProblem(410, "LINK_EXPIRED")
    if place.version != version:
        raise ApiProblem(409, "LINK_USED")
    return place, version


def _place_json(place: inventory.Vacancy) -> dict[str, Any]:
    return {
        "category": place.category,
        "block": place.block,
        "rent": place.rent,
        "photoUrl": place.photo_url,
        "confirmedAt": place.confirmed_at.isoformat() if place.confirmed_at else None,
    }


def look(token: str) -> dict[str, Any]:
    """What the link is about, so the lister sees which place they answer for."""
    place, _ = _open(token)
    return _place_json(place)


@transaction.atomic
def answer(token: str, action: str, now: datetime) -> None:
    """ "Still vacant" or "rented", from the link alone."""
    place, version = _open(token)
    inventory.change_availability(
        place.lister, place.public_id, version, inventory.Change(action=action, at=now)
    )


def _stage(age: timedelta) -> int:
    return sum(age >= after for after in STAGES)


def send_due(now: datetime) -> int:
    """Remind listers whose confirmation is growing old. Returns how many were sent."""
    sent = 0
    oldest = now - settings.LISTING_CONFIRM_WINDOW
    places = inventory.confirmed_between(oldest, now - STAGES[0])
    contacts = identity.contacts({place.lister for place in places})
    blocks = {block.slug: block for area in geo.areas() for block in area.blocks}
    for place in places:
        assert place.confirmed_at is not None  # confirmed_between only returns confirmed places
        # A missed day never sends two at once: only the latest stage counts.
        stage = _stage(now - place.confirmed_at)
        with transaction.atomic():
            reservation, new = Reminder.objects.get_or_create(
                listing=place.public_id,
                confirmed_at=place.confirmed_at,
                stage=stage,
                defaults={"sent_at": now},
            )
            if new:
                if _remind(place, contacts.get(place.lister), blocks.get(place.block)):
                    sent += 1
                else:
                    reservation.delete()
    return sent


def _remind(
    place: inventory.Vacancy, contact: identity.Contact | None, block: geo.BlockInfo | None
) -> bool:
    if contact is None or block is None:
        return False
    lang = contact.lang
    # After "#", so the token never reaches a server log or another site.
    link = f"{settings.SITE_URL}/{lang}/confirm#{_token(place.public_id, place.version)}"
    names = {
        "place": templates.CATEGORY[lang][place.category],
        "block": block.name_bn if lang == "bn" else block.name_en,
    }
    text = templates.VACANT_TEXT[lang].format(link=link, **names)
    if contact.email and notifications.email_available():
        subject = templates.VACANT_SUBJECT[lang].format(**names)
        notifications.send_email(contact.email, subject, text, "still_vacant")
        return True
    if contact.phone and notifications.sms_available():
        notifications.send_sms(contact.phone, text, "still_vacant")
        return True
    return False
