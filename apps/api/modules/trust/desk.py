"""The review desk: places waiting for a decision, with what the system noticed about each.

A signal is a reason to look closer, never a verdict: only a person approves or sends back.
"""

from datetime import datetime
from typing import Any

from modules.discovery import services as discovery
from modules.geo import services as geo
from modules.identity import services as identity
from modules.inventory import services as inventory

from . import services

FEW_PHOTOS = 3
_COSTS = ("serviceCharge", "utilitiesEstimate", "advanceMonths")


def _signal(kind: str, **facts: Any) -> dict[str, Any]:
    return {"kind": kind, "listings": [], "count": None, "low": None, "high": None, **facts}


def _rent_signal(place: dict[str, Any], now: datetime) -> dict[str, Any] | None:
    """A total far outside what similar places cost: too low is a common bait."""
    parts = (place["rent"], place["serviceCharge"], place["utilitiesEstimate"])
    if None in parts:
        return None
    block = geo.block(place["block"])
    guide = discovery.rent_guide(place["category"], block.area if block else None, now, place["id"])
    if guide is None:
        return None
    total, spread = sum(parts), 1.5 * (guide.high - guide.low)
    facts = {"low": guide.low, "high": guide.high, "count": guide.count}
    if total < guide.low - spread:
        return _signal("rent_low", **facts)
    if total > guide.high + spread:
        return _signal("rent_high", **facts)
    return None


def signals(place: dict[str, Any], now: datetime) -> list[dict[str, Any]]:
    """Strongest first."""
    found = []
    if place["photosAlsoOn"]:
        found.append(_signal("photo_reused", listings=place["photosAlsoOn"]))
    upheld = services.upheld_against(inventory.ids_listed_by(place["lister"]))
    if upheld:
        found.append(_signal("reported_before", count=upheld))
    rent = _rent_signal(place, now)
    if rent:
        found.append(rent)
    sent_back = inventory.times_sent_back(place["id"])
    if sent_back:
        found.append(_signal("sent_back_before", count=sent_back))
    if len(place["photos"]) < FEW_PHOTOS:
        found.append(_signal("few_photos", count=len(place["photos"])))
    unknown = sum(place[cost] is None for cost in _COSTS)
    if unknown:
        found.append(_signal("cost_unknown", count=unknown))
    return found


def _with_context(place: dict[str, Any], now: datetime) -> dict[str, Any]:
    """The place as staff review it. The lister's number is here because staff call to book the
    visit; it goes only to reviewers, and only while the place waits."""
    lister = identity.lister(place["lister"])
    contact = identity.contact(place["lister"])
    return {
        **{key: value for key, value in place.items() if key != "photosAlsoOn"},
        "listerName": lister.first_name_en if lister else None,
        "listerPhone": contact.phone if contact else None,
        "signals": signals(place, now),
    }


def queue(now: datetime, limit: int = 50) -> list[dict[str, Any]]:
    return [_with_context(place, now) for place in inventory.review_queue(limit)]


def find(text: str, now: datetime, limit: int = 20) -> list[dict[str, Any]]:
    """Waiting places by id, area or owner, also those too far back for the queue's page."""
    rows, _ = inventory.places(text, identity.ids_matching(text), "waiting", 0, limit)
    found = inventory.review_queue(limit, only=[row["id"] for row in rows])
    return [_with_context(place, now) for place in found]


def one(public_id: str, now: datetime) -> dict[str, Any]:
    return _with_context(inventory.waiting_place(public_id), now)
