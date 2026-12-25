"""Search over the public projection, and keeping that projection current."""

from dataclasses import dataclass, replace
from datetime import UTC, datetime, timedelta
from typing import Any

from django.conf import settings
from django.db.models import QuerySet

from common import events
from modules.geo import services as geo
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.verification import services as verification

from .cache import projection_changed
from .describe import understand as understand
from .fresh import fresh
from .models import DiscoverableUnit
from .params import CATEGORIES as CATEGORIES
from .params import FEATURES as FEATURES
from .params import known_params as known_params
from .params import read_query as read_query
from .query import NEAR_MINUTES, Query
from .rent_guide import rent_guide as rent_guide

_RECENT = timedelta(hours=72)


def iso(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat().replace("+00:00", "Z")


# What decides whether a place suits a search.
_SUITS = (
    "category", "area", "gender", "monthly_total", "monthly_is_partial", "available_from",
    "features", "travel",
)  # fmt: skip


def _opens_to_more(before: DiscoverableUnit | None, after: DiscoverableUnit) -> bool:
    """Whether the place may now suit someone it did not a moment ago: it is new, back after a
    silence, or something people filter by has changed. A plain "still vacant" changes nothing."""
    if before is None:
        return True
    if before.confirmed_at < after.confirmed_at - settings.LISTING_CONFIRM_WINDOW:
        return True
    return any(getattr(before, name) != getattr(after, name) for name in _SUITS)


def refresh(public_id: str) -> None:
    """Rewrite or remove one place's row. Subscribed to inventory and verification events."""
    facts = inventory.public_facts(public_id)
    block = geo.block(facts.block) if facts else None
    lister = identity.lister(facts.lister) if facts and facts.lister else None
    if (
        facts is None
        or not facts.listed
        or facts.confirmed_at is None
        or block is None
        or lister is None
    ):
        if DiscoverableUnit.objects.filter(public_id=public_id).delete()[0]:
            projection_changed()
            events.publish(events.PLACE_CLOSED, public_id)
        return
    monthly_is_partial = facts.service_charge is None or facts.utilities_estimate is None
    first = facts.commutes[0]
    card: dict[str, Any] = {
        "id": facts.public_id,
        "category": facts.category,
        "block": facts.block,
        "gender": facts.gender,
        "rent": facts.rent,
        "serviceCharge": facts.service_charge,
        "utilitiesEstimate": facts.utilities_estimate,
        "advanceMonths": facts.advance_months,
        "commute": {"minutes": first.minutes, "to": first.to},
        "features": list(facts.features),
        "photoUrl": facts.photos[0].url,
        "photoCount": len(facts.photos),
        "confirmedAt": iso(facts.confirmed_at),
        "checks": [
            {"kind": kind, "at": iso(at)} for kind, at in verification.checks_for(public_id)
        ],
    }
    detail: dict[str, Any] = {
        "photos": [{"url": photo.url, "kind": photo.kind} for photo in facts.photos],
        "floor": facts.floor,
        "floors": facts.floors,
        "bathroom": facts.bathroom,
        "roomShare": facts.room_share,
        "sizeSqft": facts.size_sqft,
        "availableFrom": facts.available_from.isoformat(),
        "minStayMonths": facts.min_stay_months,
        "gateClosesAt": facts.gate_closes_at.strftime("%H:%M") if facts.gate_closes_at else None,
        "rules": list(facts.rules),
        "suits": list(facts.suits),
        "amenities": list(facts.amenities),
        "calls": facts.calls and lister.has_phone,
        "whatsapp": facts.whatsapp and lister.has_phone,
        "lister": {
            "kind": facts.lister_kind,
            "firstName": {"bn": lister.first_name_bn, "en": lister.first_name_en},
            "avatarPath": lister.avatar_path,
            "sinceYear": lister.since_year,
            "repliesWithinHours": lister.replies_within_hours,
        },
        "commutes": [
            {"to": commute.to, "minutes": commute.minutes, "mode": commute.mode}
            for commute in facts.commutes
        ],
    }
    before = DiscoverableUnit.objects.filter(public_id=public_id).first()
    unit, _ = DiscoverableUnit.objects.update_or_create(
        public_id=public_id,
        defaults={
            "category": facts.category,
            "area": block.area,
            "block": facts.block,
            "gender": facts.gender,
            "monthly_total": facts.rent
            + (facts.service_charge or 0)
            + (facts.utilities_estimate or 0),
            "monthly_is_partial": monthly_is_partial,
            "available_from": facts.available_from,
            "features": list(facts.features),
            "confirmed_at": facts.confirmed_at,
            "travel": {commute.to: commute.minutes for commute in facts.commutes},
            "card": card,
            "detail": detail,
            "lister": facts.lister,
        },
    )
    projection_changed()
    if _opens_to_more(before, unit):
        events.publish(events.PLACE_OPENED, public_id)


def refresh_lister(lister: str) -> None:
    """A lister's public name changed: rewrite each of their places."""
    for public_id in inventory.ids_listed_by(lister):
        refresh(public_id)


def rebuild() -> int:
    """Refresh every listing, for deploys and repairs. Returns how many places are listed."""
    public_ids = inventory.public_ids()
    for public_id in public_ids:
        refresh(public_id)
    DiscoverableUnit.objects.exclude(public_id__in=public_ids).delete()
    return DiscoverableUnit.objects.count()


@dataclass(frozen=True)
class Page:
    cards: list[dict[str, Any]]
    total: int
    hidden_by_unknown: int


def _matching(query: Query, now: datetime, include_unknown: bool) -> QuerySet[DiscoverableUnit]:
    units = fresh(now)
    if query.categories:
        units = units.filter(category__in=query.categories)
    if query.areas:
        units = units.filter(area__in=query.areas)
    if query.near:
        units = units.filter(**{f"travel__{query.near}__lte": NEAR_MINUTES})
    if query.max_monthly is not None:
        units = units.filter(monthly_total__lte=query.max_monthly)
        # A lower bound under budget may still be over it: left out unless asked for.
        if not include_unknown:
            units = units.filter(monthly_is_partial=False)
    if query.gender:
        suits: list[str] = [query.gender] if query.gender_only else [query.gender, "any"]
        units = units.filter(gender__in=suits)
    if query.available_by:
        units = units.filter(available_from__lte=query.available_by)
    if query.features:
        units = units.filter(features__contains=list(query.features))
    return units


def _ordered(query: Query, now: datetime) -> QuerySet[DiscoverableUnit]:
    order = (
        ["monthly_total", "-confirmed_at", "public_id"]
        if query.sort == "price"
        else ["-confirmed_at", "public_id"]
    )
    return _matching(query, now, query.include_unknown).order_by(*order)


def search(query: Query, now: datetime, offset: int, limit: int) -> Page:
    units = _ordered(query, now)
    total = units.count()
    hidden = 0
    if query.max_monthly is not None and not query.include_unknown:
        hidden = _matching(query, now, include_unknown=True).count() - total
    rows = units.values_list("card", "travel")[offset : offset + limit]
    # Someone going to a landmark sees the time to it, not to the nearest one.
    cards = [
        {**card, "commute": {"minutes": travel[query.near], "to": query.near}}
        if query.near
        else card
        for card, travel in rows
    ]
    return Page(cards=cards, total=total, hidden_by_unknown=hidden)


@dataclass
class BlockSummary:
    """The matching places in one block, for its map marker."""

    block: str
    count: int
    monthly: int
    """The cheapest monthly total in the block."""
    monthly_is_partial: bool
    """Every place at that price has an unknown part, so the price is a lower bound."""
    first_index: int
    """Position of the block's first place in the results, to open the page that shows it."""
    first_id: str
    confirmed_at: datetime
    """When an owner in the block last said a place is vacant."""


@dataclass(frozen=True)
class Summary:
    blocks: list[BlockSummary]
    oldest_confirmed_at: datetime | None
    counts_without: dict[str, int]
    """For each filter in use: how many places match without it."""


def _without_each(query: Query) -> dict[str, Query]:
    loosened: dict[str, Query] = {}
    if query.categories:
        loosened["type"] = replace(query, categories=())
    if query.areas:
        loosened["area"] = replace(query, areas=())
    if query.near:
        loosened["near"] = replace(query, near=None)
    if query.max_monthly is not None:
        loosened["max"] = replace(query, max_monthly=None)
    if query.gender:
        loosened["women" if query.gender == "female" else "men"] = replace(query, gender=None)
    if query.available_by:
        loosened["by"] = replace(query, available_by=None)
    for feature in query.features:
        rest = tuple(other for other in query.features if other != feature)
        loosened[feature] = replace(query, features=rest)
    return loosened


def summary(query: Query, now: datetime) -> Summary:
    """What a results page shows about all its matches at once: map markers, freshness, and
    which filter to drop when the list runs short."""
    blocks: dict[str, BlockSummary] = {}
    oldest: datetime | None = None
    rows = _ordered(query, now).values_list(
        "public_id", "block", "monthly_total", "monthly_is_partial", "confirmed_at"
    )
    for index, (public_id, block, monthly, partial, confirmed_at) in enumerate(rows):
        oldest = confirmed_at if oldest is None else min(oldest, confirmed_at)
        entry = blocks.get(block)
        if entry is None:
            blocks[block] = BlockSummary(block, 1, monthly, partial, index, public_id, confirmed_at)
            continue
        entry.count += 1
        entry.confirmed_at = max(entry.confirmed_at, confirmed_at)
        if monthly < entry.monthly:
            entry.monthly, entry.monthly_is_partial = monthly, partial
        elif monthly == entry.monthly:
            entry.monthly_is_partial = entry.monthly_is_partial and partial
    counts = {
        key: _matching(loose, now, loose.include_unknown).count()
        for key, loose in _without_each(query).items()
    }
    return Summary(list(blocks.values()), oldest, counts)


def count(query: Query, now: datetime) -> int:
    """How many places a search finds, for the filter sheet as its choices change."""
    return _matching(query, now, query.include_unknown).count()


def active_count(now: datetime) -> tuple[int, int]:
    """(places renters can see, how many of them were confirmed in the last 72 hours)."""
    units = fresh(now)
    return units.count(), units.filter(confirmed_at__gte=now - _RECENT).count()


def detail(public_id: str, now: datetime) -> dict[str, Any] | None:
    """The public detail of a place search would show, or None."""
    unit = fresh(now).filter(public_id=public_id).first()
    return {**unit.card, **unit.detail} if unit else None


def card(public_id: str, now: datetime) -> dict[str, Any] | None:
    """The card of a place search would show, or None."""
    unit = fresh(now).filter(public_id=public_id).first()
    return unit.card if unit else None


def details(public_ids: list[str], now: datetime) -> list[dict[str, Any]]:
    """The public details of those places still shown, in the order asked."""
    found = {unit.public_id: unit for unit in fresh(now).filter(public_id__in=public_ids)}
    return [{**found[i].card, **found[i].detail} for i in public_ids if i in found]


def is_shown(public_id: str, now: datetime) -> bool:
    return fresh(now).filter(public_id=public_id).exists()
