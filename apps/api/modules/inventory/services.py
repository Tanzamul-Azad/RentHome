"""The inventory module's public interface. Other modules call these, never the models."""

from dataclasses import dataclass
from datetime import date, datetime, time

from common import events

from .models import Availability, Listing, Review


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
    if listing is None:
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
