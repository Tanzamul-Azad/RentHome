"""The inventory module's public interface. Other modules call these, never the models."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

from common import events
from modules.verification import services as verification

from .models import Availability, Commute, Listing, Photo, Review


@dataclass(frozen=True)
class PhotoFacts:
    url: str
    kind: str


@dataclass(frozen=True)
class CommuteFacts:
    to: str
    minutes: int
    mode: str


@dataclass(frozen=True)
class PublicFacts:
    """Everything about a listing that may be public. No address, location or contact."""

    public_id: str
    category: str
    block: str
    gender: str
    rent: int
    service_charge: int | None
    utilities_estimate: int | None
    advance_months: int | None
    features: tuple[str, ...]
    photos: tuple[PhotoFacts, ...]
    commutes: tuple[CommuteFacts, ...]
    available_from: date
    confirmed_at: datetime | None
    lister: str
    lister_kind: str
    floor: int
    floors: int
    bathroom: str
    room_share: int | None
    size_sqft: int | None
    min_stay_months: int | None
    gate_closes_at: time | None
    rules: tuple[str, ...]
    # Approved, available, confirmed at least once, with a photo, a commute and a lister.
    # Freshness is checked when searching, since it changes with time alone.
    listed: bool


def public_facts(public_id: str) -> PublicFacts | None:
    listing = (
        Listing.objects.filter(public_id=public_id).prefetch_related("photos", "commutes").first()
    )
    # An unfinished draft has no public facts.
    if (
        listing is None
        or listing.rent is None
        or listing.available_from is None
        or not (listing.category and listing.block and listing.gender)
    ):
        return None
    photos = tuple(PhotoFacts(url=p.url, kind=p.kind) for p in listing.photos.all())
    commutes = tuple(
        CommuteFacts(to=c.to, minutes=c.minutes, mode=c.mode) for c in listing.commutes.all()
    )
    return PublicFacts(
        public_id=listing.public_id,
        category=listing.category,
        block=listing.block,
        gender=listing.gender,
        rent=listing.rent,
        service_charge=listing.service_charge,
        utilities_estimate=listing.utilities_estimate,
        advance_months=listing.advance_months,
        features=tuple(listing.features),
        photos=photos,
        commutes=commutes,
        available_from=listing.available_from,
        confirmed_at=listing.confirmed_at,
        lister=listing.lister,
        lister_kind=listing.lister_kind,
        floor=listing.floor,
        floors=listing.floors,
        bathroom=listing.bathroom,
        room_share=listing.room_share,
        size_sqft=listing.size_sqft,
        min_stay_months=listing.min_stay_months,
        gate_closes_at=listing.gate_closes_at,
        rules=tuple(listing.rules),
        listed=(
            listing.review == Review.APPROVED
            and listing.availability == Availability.AVAILABLE
            and listing.confirmed_at is not None
            and bool(photos)
            and bool(commutes)
            and bool(listing.lister)
        ),
    )


def exists(public_id: str) -> bool:
    return Listing.objects.filter(public_id=public_id).exists()


def public_ids() -> list[str]:
    return list(Listing.objects.values_list("public_id", flat=True))


def ids_listed_by(lister: str) -> list[str]:
    return list(Listing.objects.filter(lister=lister).values_list("public_id", flat=True))


def listing_changed(public_id: str) -> None:
    """Call after any change to a listing or its photos, inside the same transaction."""
    events.publish(events.LISTING_CHANGED, public_id)


def load_sample(
    item: dict[str, Any], lister: str, shift: timedelta, moment: Callable[[str], datetime]
) -> None:
    """Create or replace one sample listing (seed_sample), approved and available.

    `item` is a packages/contracts ListingDetail; its times are moved by `shift` to today.
    """
    gate = item["gateClosesAt"]
    listing, _ = Listing.objects.update_or_create(
        public_id=item["id"],
        defaults={
            "category": item["category"],
            "block": item["block"],
            "gender": item["gender"],
            "rent": item["rent"],
            "service_charge": item["serviceCharge"],
            "utilities_estimate": item["utilitiesEstimate"],
            "advance_months": item["advanceMonths"],
            "features": item["features"],
            "available_from": date.fromisoformat(item["availableFrom"]) + shift,
            "lister": lister,
            "lister_kind": item["lister"]["kind"],
            "floor": item["floor"],
            "floors": item["floors"],
            "bathroom": item["bathroom"],
            "room_share": item["roomShare"],
            "size_sqft": item["sizeSqft"],
            "min_stay_months": item["minStayMonths"],
            "gate_closes_at": time.fromisoformat(gate) if gate else None,
            "rules": item["rules"],
            "review": Review.APPROVED,
            "availability": Availability.AVAILABLE,
            "confirmed_at": moment(item["confirmedAt"]),
        },
    )
    listing.photos.all().delete()
    Photo.objects.bulk_create(
        Photo(listing=listing, url=photo["url"], kind=photo["kind"], position=index)
        for index, photo in enumerate(item["photos"])
    )
    listing.commutes.all().delete()
    Commute.objects.bulk_create(
        Commute(listing=listing, position=index, **commute)
        for index, commute in enumerate(item["commutes"])
    )
    verification.replace_checks(
        listing.public_id, [(check["kind"], moment(check["at"])) for check in item["checks"]]
    )
    listing_changed(listing.public_id)
