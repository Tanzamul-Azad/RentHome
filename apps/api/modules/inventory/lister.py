"""A lister's own places: drafts, submitting for review, and keeping availability current.

Every change names the version it read; a stale one gets 409 VERSION_CONFLICT with the current
version, so two tabs or two people never overwrite each other silently.
"""

import secrets
from dataclasses import dataclass
from datetime import date, datetime, time
from typing import Any

from django.db import transaction

from common.problems import ApiProblem
from modules.geo import services as geo
from modules.verification import services as verification

from .models import Availability, ListerKind, Listing, Review
from .services import listing_changed

# Draft fields as the API names them, and the model field each one sets.
FIELDS = {
    "category": "category",
    "block": "block",
    "gender": "gender",
    "rent": "rent",
    "serviceCharge": "service_charge",
    "utilitiesEstimate": "utilities_estimate",
    "advanceMonths": "advance_months",
    "features": "features",
    "availableFrom": "available_from",
    "floor": "floor",
    "floors": "floors",
    "gateClosesAt": "gate_closes_at",
    "options": "options",
}
# Needed before a place can go to review. Other costs may stay unknown: they show as unknown.
REQUIRED = ("category", "block", "gender", "rent", "availableFrom")
EDITABLE = (Review.DRAFT, Review.REJECTED)


@dataclass(frozen=True)
class Change:
    """One availability action from the lister's workspace."""

    action: str  # "confirm" | "pause" | "rented" | "reopen"
    at: datetime


def _new_id() -> str:
    return f"p-{secrets.token_hex(6)}"


def _own(account: str, public_id: str, *, lock: bool = False) -> Listing:
    """The lister's own place, or 404: someone else's place is not revealed to exist."""
    rows = Listing.objects.filter(public_id=public_id, lister=account)
    listing = (rows.select_for_update() if lock else rows).first()
    if listing is None:
        raise ApiProblem(404, "NOT_FOUND")
    return listing


def _check_version(listing: Listing, expected: int) -> None:
    if listing.version != expected:
        raise ApiProblem(409, "VERSION_CONFLICT", currentVersion=listing.version)


def _apply(listing: Listing, data: dict[str, Any]) -> None:
    if "block" in data and data["block"] and not geo.block_exists(data["block"]):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "block", "code": "UNKNOWN_BLOCK"}])
    for name, field in FIELDS.items():
        if name in data:
            value = data[name]
            setattr(
                listing,
                field,
                "" if value is None and field in ("category", "block", "gender") else value,
            )
    if "authority" in data:
        listing.lister_kind = (
            ListerKind.MANAGER if data["authority"] == "agent" else ListerKind.OWNER
        )
    contact = data.get("contact")
    if contact is not None:
        listing.contact_reveal = contact["reveal"]
        listing.contact_whatsapp = contact["whatsapp"]
        listing.contact_hours = contact["hours"]


def view(listing: Listing, checks: list[tuple[str, datetime]] | None = None) -> dict[str, Any]:
    """A lister's place as their workspace shows it (contracts ListerPlace)."""
    gate: time | None = listing.gate_closes_at
    available: date | None = listing.available_from
    photos = list(listing.photos.all())
    if checks is None:
        checks = verification.checks_for(listing.public_id)
    return {
        "id": listing.public_id,
        "version": listing.version,
        "review": listing.review,
        "availability": listing.availability,
        "confirmedAt": listing.confirmed_at.isoformat() if listing.confirmed_at else None,
        "category": listing.category or None,
        "block": listing.block or None,
        "gender": listing.gender or None,
        "rent": listing.rent,
        "serviceCharge": listing.service_charge,
        "utilitiesEstimate": listing.utilities_estimate,
        "advanceMonths": listing.advance_months,
        "features": list(listing.features),
        "availableFrom": available.isoformat() if available else None,
        "floor": listing.floor,
        "floors": listing.floors,
        "gateClosesAt": gate.strftime("%H:%M") if gate else None,
        "options": list(listing.options),
        "authority": "agent" if listing.lister_kind == ListerKind.MANAGER else "owner",
        "contact": {
            "reveal": listing.contact_reveal,
            "whatsapp": listing.contact_whatsapp,
            "hours": listing.contact_hours,
        },
        "photos": [{"url": p.url, "kind": p.kind} for p in photos],
        "checks": [{"kind": kind, "at": at.isoformat()} for kind, at in checks],
        "missing": missing(listing),
    }


def missing(listing: Listing) -> list[str]:
    """The required fields a draft still lacks, by their API names."""
    values = {name: getattr(listing, FIELDS[name]) for name in REQUIRED}
    return [name for name, value in values.items() if value in (None, "")]


def mine(account: str) -> list[dict[str, Any]]:
    """The lister's places, most recently changed first."""
    rows = list(
        Listing.objects.filter(lister=account).prefetch_related("photos").order_by("-updated_at")
    )
    checks = verification.checks_by_listing(listing.public_id for listing in rows)
    return [view(listing, checks.get(listing.public_id, [])) for listing in rows]


def get(account: str, public_id: str) -> dict[str, Any]:
    return view(_own(account, public_id))


@transaction.atomic
def create(account: str, data: dict[str, Any]) -> dict[str, Any]:
    listing = Listing(public_id=_new_id(), lister=account, review=Review.DRAFT)
    _apply(listing, data)
    listing.save()
    return view(listing)


@transaction.atomic
def update(account: str, public_id: str, expected: int, data: dict[str, Any]) -> dict[str, Any]:
    listing = _own(account, public_id, lock=True)
    _check_version(listing, expected)
    if listing.review not in EDITABLE:
        raise ApiProblem(409, "LISTING_LOCKED", review=listing.review)
    _apply(listing, data)
    # A rejected place goes back to being a draft once the lister changes it.
    listing.review = Review.DRAFT
    listing.version += 1
    listing.save()
    return view(listing)


@transaction.atomic
def submit(account: str, public_id: str, expected: int) -> dict[str, Any]:
    listing = _own(account, public_id, lock=True)
    _check_version(listing, expected)
    if listing.review not in EDITABLE:
        raise ApiProblem(409, "LISTING_LOCKED", review=listing.review)
    gaps = missing(listing)
    if gaps:
        raise ApiProblem(
            422, "LISTING_INCOMPLETE", errors=[{"field": name, "code": "REQUIRED"} for name in gaps]
        )
    listing.review = Review.IN_REVIEW
    listing.version += 1
    listing.save()
    listing_changed(listing.public_id)
    return view(listing)


@transaction.atomic
def change_availability(
    account: str, public_id: str, expected: int, change: Change
) -> dict[str, Any]:
    """Confirm it is still vacant, pause it, mark it rented, or open it again."""
    listing = _own(account, public_id, lock=True)
    _check_version(listing, expected)
    if change.action == "confirm":
        listing.availability = Availability.AVAILABLE
        listing.confirmed_at = change.at
    elif change.action == "pause":
        listing.availability = Availability.PAUSED
    elif change.action == "rented":
        listing.availability = Availability.RENTED
    else:  # reopen: vacant again, and confirmed now since the lister just said so
        listing.availability = Availability.AVAILABLE
        listing.confirmed_at = change.at
    listing.version += 1
    listing.save()
    listing_changed(listing.public_id)
    return view(listing)


@transaction.atomic
def decide_review(public_ids: list[str], approve: bool) -> int:
    """Staff decision on submitted places: approved goes to search, rejected back to the lister.

    Only places in review change; returns how many did.
    """
    rows = Listing.objects.select_for_update().filter(
        public_id__in=public_ids, review=Review.IN_REVIEW
    )
    decided = 0
    for listing in rows:
        listing.review = Review.APPROVED if approve else Review.REJECTED
        listing.version += 1
        listing.save(update_fields=["review", "version", "updated_at"])
        listing_changed(listing.public_id)
        decided += 1
    return decided
