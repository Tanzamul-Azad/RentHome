"""The messaging module's public interface: conversations about places, and phone reveals."""

import math
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from statistics import median
from typing import Any

from django.conf import settings
from django.db import transaction
from django.db.models import F, OuterRef, Q, Subquery
from django.utils import timezone

from common import locks
from common.days import per_day
from common.problems import ApiProblem
from modules.discovery import services as discovery
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.notifications import services as notifications
from modules.notifications import templates

from .models import Conversation, Message, Reveal, VisitState
from .signals import warnings

# A useful conversation: the lister answered within a day (MASTER_PLAN §2.3, the north star).
QUALIFIED_WITHIN = timedelta(hours=24)
_REPLY_WINDOW = timedelta(days=90)
_REPLIES_NEEDED = 3
# Visits are in daylight or early evening, Dhaka time, and soon enough to still be about this place.
_VISIT_HOURS = range(8, 20)
_VISIT_WITHIN = timedelta(days=30)


def _iso(moment: datetime | None) -> str | None:
    return moment.isoformat() if moment else None


def _named(account: str) -> identity.Lister:
    """The sender's public name; without one the other person would not know who is writing."""
    person = identity.lister(account)
    if person is None:
        raise ApiProblem(403, "PROFILE_NEEDED")
    return person


def _own(account: str, public_id: str, *, lock: bool = False) -> Conversation:
    """The person's own conversation, or 404: others are not revealed to exist."""
    rows = Conversation.objects.filter(Q(renter=account) | Q(lister=account), public_id=public_id)
    found = (rows.select_for_update() if lock else rows).first()
    if found is None:
        raise ApiProblem(404, "NOT_FOUND")
    return found


def _other(conversation: Conversation, account: str) -> str:
    return conversation.lister if conversation.renter == account else conversation.renter


def _read_field(conversation: Conversation, account: str) -> str:
    return "renter_read_at" if conversation.renter == account else "lister_read_at"


def _place(public_id: str, now: datetime) -> dict[str, Any]:
    facts = inventory.public_facts(public_id)
    return {
        "id": public_id,
        "category": facts.category if facts else None,
        "block": facts.block if facts else None,
        "photoUrl": facts.photos[0].url if facts and facts.photos else None,
        # A place that left search has no page to open.
        "shown": discovery.is_shown(public_id, now),
    }


def _on_whatsapp(conversation: Conversation, now: datetime) -> bool:
    """The lister chose WhatsApp too, so the renter may ask for the number (`reveal`)."""
    choice = inventory.contact_choice(conversation.listing)
    if choice is None or not (choice.reveal and choice.whatsapp) or conversation.blocked_by:
        return False
    lister = identity.lister(choice.lister)
    return lister is not None and lister.has_phone and discovery.is_shown(conversation.listing, now)


def _person(account: str) -> dict[str, Any] | None:
    """The first name and picture of the other person, or None once their account is gone."""
    person = identity.lister(account) if account else None
    if person is None:
        return None
    return {
        "firstName": {"bn": person.first_name_bn, "en": person.first_name_en},
        "avatarPath": person.avatar_path,
        "sinceYear": person.since_year,
    }


def _message_json(message: Message, account: str) -> dict[str, Any]:
    mine = message.sender == account
    return {
        "id": message.pk,
        "text": message.text,
        "visit": message.visit_at
        and {
            "at": _iso(message.visit_at),
            "state": message.visit_state,
            "answer": message.visit_of_id is not None,
        },
        "mine": mine,
        "at": _iso(message.sent_at),
        # The sender is not told their words raised a warning.
        "warnings": [] if mine else message.warnings,
    }


def _summary(conversation: Conversation, account: str, now: datetime) -> dict[str, Any]:
    last = conversation.messages.last()
    seen: datetime | None = getattr(conversation, _read_field(conversation, account))
    unread = conversation.messages.exclude(sender=account)
    if seen:
        unread = unread.filter(sent_at__gt=seen)
    blocked = conversation.blocked_by
    return {
        "id": conversation.public_id,
        "role": "renter" if conversation.renter == account else "lister",
        "place": _place(conversation.listing, now),
        "whatsapp": conversation.renter == account and _on_whatsapp(conversation, now),
        "with": _person(_other(conversation, account)),
        "last": _message_json(last, account) if last else None,
        "unread": unread.count(),
        "blocked": None if not blocked else "you" if blocked == account else "them",
    }


def inbox(account: str, now: datetime) -> list[dict[str, Any]]:
    """The person's conversations as a renter and as a lister, latest message first."""
    rows = Conversation.objects.filter(Q(renter=account) | Q(lister=account))[:200]
    return [_summary(conversation, account, now) for conversation in rows]


def unread(account: str) -> int:
    """How many of the person's conversations hold something they have not read."""
    waiting = 0
    for field, other in (("renter", "renter_read_at"), ("lister", "lister_read_at")):
        newer = Message.objects.filter(conversation=OuterRef("pk")).exclude(sender=account)
        waiting += (
            Conversation.objects.filter(**{field: account})
            .annotate(newest=Subquery(newer.order_by("-sent_at").values("sent_at")[:1]))
            .filter(Q(newest__gt=F(other)) | Q(newest__isnull=False, **{f"{other}__isnull": True}))
            .count()
        )
    return waiting


def thread(account: str, public_id: str, now: datetime) -> dict[str, Any]:
    conversation = _own(account, public_id)
    return {
        **_summary(conversation, account, now),
        "messages": [_message_json(m, account) for m in conversation.messages.all()],
        # When the other person last looked, for "Seen" under the reader's own last message.
        "seenAt": _iso(
            getattr(conversation, _read_field(conversation, _other(conversation, account)))
        ),
    }


def _notify(conversation: Conversation, sender: str) -> None:
    """One email per unread stretch: the next one goes only after they have read this one."""
    to = _other(conversation, sender)
    contact = identity.contact(to) if to else None
    if contact is None or not contact.email:
        return
    seen: datetime | None = getattr(conversation, _read_field(conversation, to))
    waiting = conversation.messages.filter(sender=sender)
    if seen:
        waiting = waiting.filter(sent_at__gt=seen)
    if waiting.count() != 1:
        return
    name = getattr(_named(sender), f"first_name_{contact.lang}")
    link = f"{settings.SITE_URL}/{contact.lang}/messages/{conversation.public_id}"
    notifications.send_email(
        contact.email,
        templates.MESSAGE_SUBJECT[contact.lang].format(name=name),
        templates.MESSAGE_TEXT[contact.lang].format(name=name, link=link),
        "new_message",
    )


def _send(conversation: Conversation, sender: str, text: str, now: datetime, **visit: Any) -> None:
    if conversation.blocked_by:
        raise ApiProblem(403, "BLOCKED")
    if not _other(conversation, sender):
        raise ApiProblem(410, "ACCOUNT_GONE")
    Message.objects.create(
        conversation=conversation,
        sender=sender,
        text=text,
        warnings=warnings(text),
        sent_at=now,
        **visit,
    )
    conversation.last_at = now
    # Answering means having read what came before.
    setattr(conversation, _read_field(conversation, sender), now)
    conversation.save()
    _notify(conversation, sender)


def _open(account: str, listing: str, now: datetime) -> Conversation:
    """The renter's conversation about a place: the one they have, or a new one."""
    _named(account)
    place = inventory.contact_choice(listing)
    if place is None:
        raise ApiProblem(404, "NOT_FOUND")
    if place.lister == account:
        raise ApiProblem(403, "OWN_LISTING")
    # Two first messages at once share one conversation, and the daily limit counts both.
    locks.until_commit(f"conversations:{account}")
    found = Conversation.objects.select_for_update().filter(listing=listing, renter=account).first()
    if found is None:
        if not discovery.is_shown(listing, now):
            raise ApiProblem(404, "NOT_FOUND")
        today = Conversation.objects.filter(
            renter=account, created_at__gt=now - timedelta(days=1)
        ).count()
        if today >= settings.NEW_CONVERSATIONS_PER_DAY:
            raise ApiProblem(429, "RATE_LIMITED")
        found = Conversation.objects.create(
            listing=listing, renter=account, lister=place.lister, created_at=now, last_at=now
        )
    return found


@transaction.atomic
def start(account: str, listing: str, text: str, now: datetime) -> dict[str, Any]:
    """A renter's message about a place: opens the conversation, or continues it."""
    conversation = _open(account, listing, now)
    _send(conversation, account, text, now)
    return thread(account, conversation.public_id, now)


@transaction.atomic
def reply(account: str, public_id: str, text: str, now: datetime) -> dict[str, Any]:
    conversation = _own(account, public_id, lock=True)
    _named(account)
    _send(conversation, account, text, now)
    return thread(account, public_id, now)


def _suggest(conversation: Conversation, account: str, at: datetime, now: datetime) -> None:
    """Send a time to visit. A conversation has one visit at a time, so an earlier one gives way."""
    if not now < at <= now + _VISIT_WITHIN or timezone.localtime(at).hour not in _VISIT_HOURS:
        raise ApiProblem(400, "VISIT_TIME")
    conversation.messages.filter(
        visit_of=None, visit_state__in=[VisitState.ASKED, VisitState.AGREED]
    ).update(visit_state=VisitState.CHANGED)
    _send(conversation, account, "", now, visit_at=at, visit_state=VisitState.ASKED)


@transaction.atomic
def ask_visit(account: str, listing: str, at: datetime, now: datetime) -> dict[str, Any]:
    """A renter asks to see a place, from its page."""
    conversation = _open(account, listing, now)
    _suggest(conversation, account, at, now)
    return thread(account, conversation.public_id, now)


@transaction.atomic
def suggest_visit(account: str, public_id: str, at: datetime, now: datetime) -> dict[str, Any]:
    """Either person suggests a time, first or instead of the last one."""
    conversation = _own(account, public_id, lock=True)
    _named(account)
    _suggest(conversation, account, at, now)
    return thread(account, public_id, now)


@transaction.atomic
def answer_visit(
    account: str, public_id: str, message: int, state: VisitState, now: datetime
) -> dict[str, Any]:
    """Agree to a time or decline it (the person who was asked), or cancel it (who asked; once it
    is agreed, either)."""
    conversation = _own(account, public_id, lock=True)
    visit = conversation.messages.filter(pk=message, visit_of=None, visit_at__isnull=False).first()
    if visit is None:
        raise ApiProblem(404, "NOT_FOUND")
    open_now = visit.visit_state == VisitState.ASKED
    cancelling = state == VisitState.CANCELLED
    if not open_now and not (cancelling and visit.visit_state == VisitState.AGREED):
        raise ApiProblem(409, "ALREADY_DECIDED")
    if open_now and cancelling != (visit.sender == account):
        raise ApiProblem(403, "FORBIDDEN")
    if visit.visit_at is None or visit.visit_at <= now:
        raise ApiProblem(409, "VISIT_OVER")
    visit.visit_state = state
    visit.save(update_fields=["visit_state"])
    _send(
        conversation, account, "", now, visit_at=visit.visit_at, visit_state=state, visit_of=visit
    )
    return thread(account, public_id, now)


@transaction.atomic
def mark_read(account: str, public_id: str, now: datetime) -> None:
    conversation = _own(account, public_id, lock=True)
    field = _read_field(conversation, account)
    setattr(conversation, field, now)
    conversation.save(update_fields=[field])


@transaction.atomic
def set_blocked(account: str, public_id: str, blocked: bool, now: datetime) -> dict[str, Any]:
    """Stop the conversation at once, or open it again. Only the person who stopped it can."""
    conversation = _own(account, public_id, lock=True)
    if conversation.blocked_by and conversation.blocked_by != account:
        raise ApiProblem(403, "BLOCKED")
    conversation.blocked_by = account if blocked else ""
    conversation.save(update_fields=["blocked_by"])
    return thread(account, public_id, now)


@transaction.atomic
def reveal(account: str, listing: str, now: datetime) -> dict[str, Any]:
    """Show a lister's number to a signed-in renter who asked, when the lister agreed to that."""
    _named(account)
    place = inventory.contact_choice(listing)
    if place is None or not discovery.is_shown(listing, now):
        raise ApiProblem(404, "NOT_FOUND")
    if place.lister == account:
        raise ApiProblem(403, "OWN_LISTING")
    contact = identity.contact(place.lister)
    if not place.reveal or contact is None or not contact.phone:
        raise ApiProblem(404, "NO_NUMBER")
    seen = Reveal.objects.filter(renter=account)
    if not seen.filter(listing=listing).exists():
        if seen.filter(at__gt=now - timedelta(days=1)).count() >= settings.REVEALS_PER_DAY:
            raise ApiProblem(429, "REVEAL_LIMIT")
        Reveal.objects.create(listing=listing, renter=account, lister=place.lister, at=now)
    return {"phone": contact.phone, "whatsapp": place.whatsapp, "hours": place.hours}


@transaction.atomic
def forget(account: str) -> None:
    """A deleted account's words go with it; the other person keeps their own side."""
    Message.objects.filter(sender=account).delete()
    Reveal.objects.filter(Q(renter=account) | Q(lister=account)).delete()
    Conversation.objects.filter(renter=account).update(renter="")
    Conversation.objects.filter(lister=account).update(lister="")
    Conversation.objects.filter(messages__isnull=True).delete()


@dataclass(frozen=True)
class _Answer:
    lister: str
    asked_at: datetime
    # None while the renter still waits.
    answered_at: datetime | None


def _answers(since: datetime) -> list[_Answer]:
    """How each conversation opened since then went: the renter's first message and the lister's
    first reply."""
    opened: dict[int, Conversation] = {
        c.pk: c for c in Conversation.objects.filter(created_at__gte=since).exclude(lister="")
    }
    first: dict[int, datetime] = {}
    for conversation_id, sender, sent_at in (
        Message.objects.filter(conversation__in=opened)
        .order_by("sent_at", "id")
        .values_list("conversation_id", "sender", "sent_at")
    ):
        if sender == opened[conversation_id].lister:
            first.setdefault(conversation_id, sent_at)
    return [_Answer(c.lister, c.created_at, first.get(c.pk)) for c in opened.values()]


def measure_reply_times(now: datetime) -> int:
    """Set each lister's "usually replies within" from what they really did in 90 days. Fewer
    than three answers says too little, so it stays unknown. Returns how many were set."""
    waits: defaultdict[str, list[float]] = defaultdict(list)
    for answer in _answers(now - _REPLY_WINDOW):
        # A question still open counts with the time it has waited so far.
        until = answer.answered_at or now
        waits[answer.lister].append((until - answer.asked_at).total_seconds() / 3600)
    for lister, hours in waits.items():
        known = len(hours) >= _REPLIES_NEEDED
        identity.set_reply_time(lister, max(1, math.ceil(median(hours))) if known else None)
    return len(waits)


def started_per_day(since: datetime) -> dict[date, int]:
    return per_day(Conversation.objects.all(), "created_at", since)


def qualified_connections(since: datetime) -> tuple[int, int]:
    """(conversations a lister answered within a day, conversations opened) since then."""
    answers = _answers(since)
    good = [a for a in answers if a.answered_at and a.answered_at - a.asked_at <= QUALIFIED_WITHIN]
    return len(good), len(answers)
