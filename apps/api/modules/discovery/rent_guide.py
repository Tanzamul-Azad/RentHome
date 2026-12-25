"""What places like this one cost now, from the places renters can see today.

A range is given only from GUIDE_MIN places, always with how many it is based on and never as a
verdict: a handful of listings says what is on offer, not what is fair.
"""

from dataclasses import dataclass
from datetime import datetime
from statistics import quantiles

from django.conf import settings

from .fresh import fresh


@dataclass(frozen=True)
class Guide:
    low: int
    middle: int
    high: int
    count: int
    # The area the range is for, or None when it covers all of Dhaka.
    area: str | None


def _range(totals: list[int], area: str | None) -> Guide | None:
    if len(totals) < settings.RENT_GUIDE_MIN:
        return None
    low, middle, high = (round(cut / 100) * 100 for cut in quantiles(totals, n=4))
    return Guide(low=low, middle=middle, high=high, count=len(totals), area=area)


def rent_guide(category: str, area: str | None, now: datetime, leave_out: str = "") -> Guide | None:
    """The middle half of the full monthly totals for a type of place: in its area when enough
    are listed there, else across Dhaka. `leave_out` keeps a place out of its own range."""
    # A lower bound is not a total, so places with an unknown part do not count.
    units = fresh(now).filter(category=category, monthly_is_partial=False).exclude(pk=leave_out)
    if area:
        found = _range(list(units.filter(area=area).values_list("monthly_total", flat=True)), area)
        if found:
            return found
    return _range(list(units.values_list("monthly_total", flat=True)), None)
