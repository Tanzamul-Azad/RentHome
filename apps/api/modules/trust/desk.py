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


def _rent_signal(
    place: dict[str, Any],
    now: datetime,
    guides: dict[tuple[str, str | None], Any] | None = None,
    areas: dict[str, str] | None = None,
) -> dict[str, Any] | None:
    """A total far outside what similar places cost: too low is a common bait."""
    parts = (place["rent"], place["serviceCharge"], place["utilitiesEstimate"])
    if None in parts:
        return None
    if areas is None:
        block = geo.block(place["block"])
        area = block.area if block else None
    else:
        area = areas.get(place["block"])
    key = (place["category"], area)
    if guides is None:
        guides = {}
    if key not in guides:
        guides[key] = discovery.rent_guide(place["category"], area, now, place["id"])
    guide = guides[key]
    if guide is None:
        return None
    total, spread = sum(parts), 1.5 * (guide.high - guide.low)
    facts = {"low": guide.low, "high": guide.high, "count": guide.count}
    if total < guide.low - spread:
        return _signal("rent_low", **facts)
    if total > guide.high + spread:
        return _signal("rent_high", **facts)
    return None


def signals(
    place: dict[str, Any],
    now: datetime,
    *,
    prior: int | None = None,
    returns: int | None = None,
    guides: dict[tuple[str, str | None], Any] | None = None,
    areas: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    """Strongest first."""
    found = []
    if place["photosAlsoOn"]:
        found.append(_signal("photo_reused", listings=place["photosAlsoOn"]))
    upheld = (
        prior
        if prior is not None
        else services.upheld_against(inventory.ids_listed_by(place["lister"]))
    )
    if upheld:
        found.append(_signal("reported_before", count=upheld))
    rent = _rent_signal(place, now, guides, areas)
    if rent:
        found.append(rent)
    sent_back = returns if returns is not None else inventory.times_sent_back(place["id"])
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
    return _batch(inventory.review_queue(limit), now)


def _batch(rows: list[dict[str, Any]], now: datetime) -> list[dict[str, Any]]:
    ids = {row["lister"] for row in rows}
    people = identity.listers(ids)
    contacts = identity.contacts(ids)
    owners, returns = inventory.review_history(ids, [row["id"] for row in rows])
    prior = services.upheld_by_owner(owners)
    areas = {block.slug: area.slug for area in geo.areas() for block in area.blocks}
    guides: dict[tuple[str, str | None], Any] = {}
    result = []
    for row in rows:
        owner = row["lister"]
        data = signals(
            row,
            now,
            prior=prior.get(owner, 0),
            returns=returns.get(row["id"], 0),
            guides=guides,
            areas=areas,
        )
        result.append(
            {
                **{k: v for k, v in row.items() if k != "photosAlsoOn"},
                "signals": data,
                "listerName": people[owner].first_name_en if owner in people else None,
                "listerPhone": contacts[owner].phone if owner in contacts else None,
            }
        )
    return result


def find(text: str, now: datetime, limit: int = 20) -> list[dict[str, Any]]:
    """Waiting places by id, area or owner, also those too far back for the queue's page."""
    rows, _ = inventory.places(text, identity.ids_matching(text), "waiting", 0, limit)
    found = inventory.review_queue(limit, only=[row["id"] for row in rows])
    return _batch(found, now)


def one(public_id: str, now: datetime) -> dict[str, Any]:
    return _with_context(inventory.waiting_place(public_id), now)
