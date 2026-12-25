"""The console's first page: what waits for a person, and how busy the last weeks were."""

from datetime import datetime, timedelta
from typing import Any

from django.utils import timezone

from modules.discovery import services as discovery
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.messaging import services as messaging
from modules.reputation import services as reputation
from modules.trust import services as trust

from .models import SearchDay

DAYS = 28


def _queue(waiting: int, oldest: datetime | None) -> dict[str, Any]:
    return {"waiting": waiting, "oldest": oldest.isoformat() if oldest else None}


def overview(now: datetime) -> dict[str, Any]:
    today = timezone.localdate(now)
    first = today - timedelta(days=DAYS - 1)
    since = timezone.make_aware(datetime.combine(first, datetime.min.time()))
    joined, added = identity.joined_per_day(since), inventory.added_per_day(since)
    chats = messaging.started_per_day(since)
    searches = dict(SearchDay.objects.filter(day__gte=first).values_list("day", "searches"))
    report, question = trust.oldest_waiting()
    active, _ = discovery.active_count(now)
    return {
        "queues": {
            "places": _queue(inventory.waiting_count(), inventory.oldest_waiting()),
            "reports": _queue(trust.open_count(), report),
            "questions": _queue(trust.waiting_questions(), question),
            "stories": _queue(reputation.waiting_count(), reputation.oldest_waiting()),
        },
        "people": identity.people_count(),
        "places": active,
        "days": [
            {
                "day": day.isoformat(),
                "people": joined.get(day, 0),
                "places": added.get(day, 0),
                "chats": chats.get(day, 0),
                "searches": searches.get(day, 0),
            }
            for day in (first + timedelta(days=n) for n in range(DAYS))
        ],
    }
