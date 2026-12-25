"""The pilot board: is the marketplace working? Every number is counted from real rows, and one
with nothing to count yet is None, never zero. Targets are the pilot gates in MASTER_PLAN."""

from dataclasses import dataclass
from datetime import datetime, timedelta

from django.db.models import Sum
from django.utils import timezone

from modules.discovery import services as discovery
from modules.inventory import services as inventory
from modules.messaging import services as messaging

from .models import PilotSample, SearchDay

WEEK = timedelta(days=7)
MONTH = timedelta(days=30)


@dataclass(frozen=True)
class Measure:
    key: str
    value: float | None
    unit: str
    target: float | None = None
    # Whether reaching the target means at least it, or at most it.
    at_most: bool = False
    # How many rows the value is based on, so a share of two is not read like a share of 200.
    based_on: int | None = None


def _share(part: int, whole: int) -> float | None:
    return round(100 * part / whole) if whole else None


def measures(now: datetime) -> list[Measure]:
    today = timezone.localdate(now)
    sample = PilotSample.objects.filter(
        week_ending__lte=today, week_ending__gt=today - WEEK
    ).first()
    active, recent = discovery.active_count(now)
    good, opened = messaging.qualified_connections(now - WEEK)
    searches = SearchDay.objects.filter(day__gt=(now - WEEK).date()).aggregate(
        all=Sum("searches", default=0), choice=Sum("with_choice", default=0)
    )
    hours, decided = inventory.review_hours(now - MONTH)
    return [
        # The north star first.
        Measure("connections", good, "count"),
        Measure("replied", _share(good, opened), "percent", 70, based_on=opened),
        Measure("active", active, "count", 50),
        Measure("recent", _share(recent, active), "percent", based_on=active),
        Measure(
            "choice",
            _share(searches["choice"], searches["all"]),
            "percent",
            60,
            based_on=searches["all"],
        ),
        Measure("reviewHours", hours, "hours", 48, at_most=True, based_on=decided),
        Measure(
            "stale",
            _share(sample.stale, sample.rechecked) if sample else None,
            "percent",
            based_on=sample.rechecked if sample else None,
        ),
        Measure(
            "relevant",
            _share(sample.relevant, sample.replies_reviewed) if sample else None,
            "percent",
            based_on=sample.replies_reviewed if sample else None,
        ),
        Measure(
            "returned",
            _share(sample.returned_week_two, sample.joined) if sample else None,
            "percent",
            based_on=sample.joined if sample else None,
        ),
        Measure(
            "fieldCost",
            round(sample.field_cost_taka / sample.active_units)
            if sample and sample.active_units
            else None,
            "count",
            based_on=sample.active_units if sample else None,
        ),
        Measure(
            "scams",
            round(1000 * sample.upheld_scams / sample.active_units, 2)
            if sample and sample.active_units
            else None,
            "count",
            based_on=sample.active_units if sample else None,
        ),
    ]
