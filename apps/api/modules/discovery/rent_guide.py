"""What places like this one cost now, from the places renters can see today.

A range is given only from GUIDE_MIN places, always with how many it is based on and never as a
verdict: a handful of listings says what is on offer, not what is fair.
"""

from dataclasses import dataclass
from datetime import datetime

from django.conf import settings
from django.db.models import Count, F, Q, QuerySet, Window
from django.db.models.functions import RowNumber

from .fresh import fresh
from .models import DiscoverableUnit


@dataclass(frozen=True)
class Guide:
    low: int
    middle: int
    high: int
    count: int
    # The area the range is for, or None when it covers all of Dhaka.
    area: str | None


def _range(units: QuerySet[DiscoverableUnit], area: str | None) -> Guide | None:
    """Fetch only the adjacent observations at each exclusive quartile in one snapshot."""
    ranked = units.order_by().annotate(
        position=Window(RowNumber(), order_by=["monthly_total", "public_id"]),
        size=Window(Count("pk")),
    )
    wanted = Q()
    # Position (n+1)*q/4, using integer division in PostgreSQL.
    for q in (1, 2, 3):
        lower = (F("size") + 1) * q / 4
        wanted |= Q(position=lower) | Q(position=lower + 1)
    rows = list(
        ranked.filter(wanted, size__gte=max(settings.RENT_GUIDE_MIN, 3)).values_list(
            "size", "position", "monthly_total"
        )
    )
    if not rows:
        return None
    size = rows[0][0]
    totals = {rank: price for _, rank, price in rows}

    def cut(q: int) -> int:
        rank, weight = divmod((size + 1) * q, 4)
        value: float = (
            totals[rank] + (totals.get(rank + 1, totals[rank]) - totals[rank]) * weight / 4
        )
        return round(value / 100) * 100

    return Guide(low=cut(1), middle=cut(2), high=cut(3), count=size, area=area)


def rent_guide(category: str, area: str | None, now: datetime, leave_out: str = "") -> Guide | None:
    """The middle half of the full monthly totals for a type of place: in its area when enough
    are listed there, else across Dhaka. `leave_out` keeps a place out of its own range."""
    # A lower bound is not a total, so places with an unknown part do not count.
    units = fresh(now).filter(category=category, monthly_is_partial=False).exclude(pk=leave_out)
    if area:
        found = _range(units.filter(area=area), area)
        if found:
            return found
    return _range(units, None)
