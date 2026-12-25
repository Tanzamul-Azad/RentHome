"""A lister's own places: drafts, submitting for review, and keeping availability current.

Every change names the version it read; a stale one gets 409 VERSION_CONFLICT with the current
version, so two tabs or two people never overwrite each other silently.
"""

import secrets
from dataclasses import dataclass
from datetime import date, datetime, time
from typing import Any

from django.db import transaction
from django.utils import timezone

from common.problems import ApiProblem
from modules.authority import services as authority
from modules.commerce import services as commerce
from modules.geo import services as geo
from modules.verification import services as verification

from . import photos
from .facts import listing_changed
from .models import Availability, Decision, ListerKind, Listing, Review, ReviewDecision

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
    "bathroom": "bathroom",
    "roomShare": "room_share",
    "sizeSqft": "size_sqft",
    "minStayMonths": "min_stay_months",
    "gateClosesAt": "gate_closes_at",
    "options": "options",
}
# Needed before a place can go to review. Other answers may stay unknown: they show as unknown.
REQUIRED = (
    "category",
    "block",
    "gender",
    "rent",
    "availableFrom",
    "floor",
    "floors",
    "bathroom",
)
_BLANK_WHEN_UNKNOWN = ("category", "block", "gender", "bathroom")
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
                "" if value is None and field in _BLANK_WHEN_UNKNOWN else value,
            )
    if listing.floor is not None and listing.floors is not None and listing.floor > listing.floors:
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "floor", "code": "ABOVE_TOP"}])
    if "authority" in data:
        listing.declared_at = timezone.now()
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
        "bathroom": listing.bathroom or None,
        "roomShare": listing.room_share,
        "sizeSqft": listing.size_sqft,
        "minStayMonths": listing.min_stay_months,
        "gateClosesAt": gate.strftime("%H:%M") if gate else None,
        "options": list(listing.options),
        "authority": "agent" if listing.lister_kind == ListerKind.MANAGER else "owner",
        "contact": {
            "reveal": listing.contact_reveal,
            "whatsapp": listing.contact_whatsapp,
            "hours": listing.contact_hours,
        },
        "photos": [photos.photo_json(photo) for photo in listing.photos.all()],
        "checks": [{"kind": kind, "at": at.isoformat()} for kind, at in checks],
        "sentBack": _sent_back(listing),
        "missing": missing(listing),
    }


def _sent_back(listing: Listing) -> dict[str, Any] | None:
    """Why staff sent the place back, until the lister sends it again."""
    if listing.review not in EDITABLE or listing.submitted_at is None:
        return None
    last = ReviewDecision.objects.filter(listing=listing.public_id).first()
    if last is None or last.decision != Decision.SENT_BACK:
        return None
    return {"reason": last.reason, "note": last.note, "at": last.decided_at.isoformat()}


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
    fees = commerce.fees(account)
    return [
        {**view(listing, checks.get(listing.public_id, [])), "fee": fees.get(listing.public_id)}
        for listing in rows
    ]


def payable(public_id: str, account: str) -> bool:
    from .facts import evidence_complete

    listing = _own(account, public_id)
    return (
        listing.lister_kind == ListerKind.OWNER
        and listing.review == Review.APPROVED
        and listing.availability == Availability.AVAILABLE
        and evidence_complete(listing)
    )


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
    previous = (
        listing.block,
        listing.category,
        listing.lister_kind,
        listing.floor,
        listing.floors,
        listing.size_sqft,
    )
    _apply(listing, data)
    if previous != (
        listing.block,
        listing.category,
        listing.lister_kind,
        listing.floor,
        listing.floors,
        listing.size_sqft,
    ):
        verification.replace_checks(public_id, [])
        if "authority" not in data:
            listing.declared_at = None
    # A rejected place goes back to being a draft once the lister changes it.
    listing.review = Review.DRAFT
    listing.version += 1
    listing.save()
    return view(listing)


def _editable(account: str, public_id: str) -> Listing:
    listing = _own(account, public_id, lock=True)
    if listing.review not in EDITABLE:
        raise ApiProblem(409, "LISTING_LOCKED", review=listing.review)
    return listing


def _photos_changed(listing: Listing) -> dict[str, Any]:
    verification.record_check(listing.public_id, "photos_on_site", False, timezone.now())
    listing.version += 1
    listing.save(update_fields=["version", "updated_at"])
    return view(listing)


# Photo changes carry no version: each one names a single photo, so two of them never clash.


@transaction.atomic
def add_photo(account: str, public_id: str, data: bytes, kind: str) -> dict[str, Any]:
    listing = _editable(account, public_id)
    photos.add(listing, data, kind)
    return _photos_changed(listing)


@transaction.atomic
def make_cover(account: str, public_id: str, photo: int) -> dict[str, Any]:
    listing = _editable(account, public_id)
    photos.make_cover(listing, photo)
    return _photos_changed(listing)


@transaction.atomic
def remove_photo(account: str, public_id: str, photo: int) -> dict[str, Any]:
    listing = _editable(account, public_id)
    photos.remove(listing, photo)
    return _photos_changed(listing)


@transaction.atomic
def submit(
    account: str, public_id: str, expected: int, now: datetime, owner_phone: str | None = None
) -> dict[str, Any]:
    """Send a finished draft to staff. Sending it is also the lister saying it is vacant now."""
    listing = _own(account, public_id, lock=True)
    _check_version(listing, expected)
    if listing.review not in EDITABLE:
        raise ApiProblem(409, "LISTING_LOCKED", review=listing.review)
    gaps = missing(listing)
    agent = listing.lister_kind == ListerKind.MANAGER
    if listing.declared_at is None or (
        listing.lister_kind != ListerKind.OWNER and not (agent and owner_phone)
    ):
        gaps.append("authority")
    if gaps:
        raise ApiProblem(
            422, "LISTING_INCOMPLETE", errors=[{"field": name, "code": "REQUIRED"} for name in gaps]
        )
    if agent:
        assert owner_phone
        assert listing.rent is not None
        assert listing.floor is not None
        authority.invite(
            public_id, account, owner_phone, listing.block, listing.rent, listing.floor, now
        )
    listing.review = Review.IN_REVIEW
    listing.availability = Availability.AVAILABLE
    listing.submitted_at = listing.confirmed_at = now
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
def forget(account: str) -> None:
    """A deleted account's places, photos and drafts go with it. Staff decisions about them stay
    as history, without the person."""
    for listing in Listing.objects.select_for_update().filter(lister=account):
        for photo in list(listing.photos.all()):
            photos.remove(listing, photo.pk)
        public_id = listing.public_id
        authority.close(public_id)
        listing.delete()
        listing_changed(public_id)


def lock_represented(public_id: str) -> None:
    Listing.objects.select_for_update().filter(public_id=public_id).first()


@transaction.atomic
def withdraw_permission(public_id: str) -> None:
    listing = (
        Listing.objects.select_for_update()
        .filter(public_id=public_id, lister_kind=ListerKind.MANAGER)
        .first()
    )
    authority.close(public_id)
    if listing:
        listing.review = Review.DRAFT
        listing.version += 1
        listing.declared_at = None
        listing.save()
        verification.replace_checks(public_id, [])
        listing_changed(public_id)
