"""Search over the public projection, and keeping that projection current."""

from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any, Literal

from django.conf import settings
from django.db.models import QuerySet

from modules.geo import services as geo
from modules.inventory import services as inventory
from modules.verification import services as verification

from .models import DiscoverableUnit

Sort = Literal["fresh", "price"]


def _iso(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat().replace("+00:00", "Z")


def refresh(public_id: str) -> None:
    """Rewrite or remove one place's row. Subscribed to inventory and verification events."""
    facts = inventory.public_facts(public_id)
    block = geo.block(facts.block) if facts else None
    if facts is None or not facts.listed or facts.confirmed_at is None or block is None:
        DiscoverableUnit.objects.filter(public_id=public_id).delete()
        return
    monthly_is_partial = facts.service_charge is None or facts.utilities_estimate is None
    card: dict[str, Any] = {
        "id": facts.public_id,
        "category": facts.category,
        "block": facts.block,
        "gender": facts.gender,
        "rent": facts.rent,
        "serviceCharge": facts.service_charge,
        "utilitiesEstimate": facts.utilities_estimate,
        "advanceMonths": facts.advance_months,
        "commute": {"minutes": facts.commute_minutes, "to": facts.commute_to},
        "features": list(facts.features),
        "photoUrl": facts.photo_url,
        "confirmedAt": _iso(facts.confirmed_at),
        "checks": [
            {"kind": kind, "at": _iso(at)} for kind, at in verification.checks_for(public_id)
        ],
    }
    DiscoverableUnit.objects.update_or_create(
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
            "card": card,
        },
    )


def rebuild() -> int:
    """Refresh every listing, for deploys and repairs. Returns how many places are listed."""
    public_ids = inventory.public_ids()
    for public_id in public_ids:
        refresh(public_id)
    DiscoverableUnit.objects.exclude(public_id__in=public_ids).delete()
    return DiscoverableUnit.objects.count()


@dataclass(frozen=True)
class Query:
    """Search filters; the same meaning as packages/contracts SearchQuery."""

    category: str | None = None
    area: str | None = None
    max_monthly: int | None = None
    gender: Literal["female", "male"] | None = None
    available_by: date | None = None
    features: tuple[str, ...] = field(default_factory=tuple)
    sort: Sort = "fresh"
    include_unknown: bool = False


@dataclass(frozen=True)
class Page:
    cards: list[dict[str, Any]]
    total: int
    hidden_by_unknown: int


def _matching(query: Query, now: datetime, include_unknown: bool) -> QuerySet[DiscoverableUnit]:
    units = DiscoverableUnit.objects.filter(confirmed_at__gte=now - settings.LISTING_CONFIRM_WINDOW)
    if query.category:
        units = units.filter(category=query.category)
    if query.area:
        units = units.filter(area=query.area)
    if query.max_monthly is not None:
        units = units.filter(monthly_total__lte=query.max_monthly)
        # A lower bound under budget may still be over it: left out unless asked for.
        if not include_unknown:
            units = units.filter(monthly_is_partial=False)
    if query.gender:
        units = units.filter(gender=query.gender)
    if query.available_by:
        units = units.filter(available_from__lte=query.available_by)
    if query.features:
        units = units.filter(features__contains=list(query.features))
    return units


def search(query: Query, now: datetime, offset: int, limit: int) -> Page:
    units = _matching(query, now, query.include_unknown)
    order = (
        ["monthly_total", "-confirmed_at", "public_id"]
        if query.sort == "price"
        else ["-confirmed_at", "public_id"]
    )
    total = units.count()
    hidden = 0
    if query.max_monthly is not None and not query.include_unknown:
        hidden = _matching(query, now, include_unknown=True).count() - total
    cards = list(units.order_by(*order).values_list("card", flat=True)[offset : offset + limit])
    return Page(cards=cards, total=total, hidden_by_unknown=hidden)
