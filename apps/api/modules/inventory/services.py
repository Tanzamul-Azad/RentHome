"""The inventory module's public interface. Other modules call these, never the models."""

from dataclasses import dataclass
from datetime import date, datetime

from common import events

from .models import Availability, Listing, Review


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
    commute_minutes: int
    commute_to: str
    features: tuple[str, ...]
    photo_url: str
    available_from: date
    confirmed_at: datetime | None
    # Approved, available, confirmed at least once and with a photo.
    # Freshness is checked when searching, since it changes with time alone.
    listed: bool


def public_facts(public_id: str) -> PublicFacts | None:
    listing = Listing.objects.filter(public_id=public_id).prefetch_related("photos").first()
    if listing is None:
        return None
    photos = list(listing.photos.all())
    return PublicFacts(
        public_id=listing.public_id,
        category=listing.category,
        block=listing.block,
        gender=listing.gender,
        rent=listing.rent,
        service_charge=listing.service_charge,
        utilities_estimate=listing.utilities_estimate,
        advance_months=listing.advance_months,
        commute_minutes=listing.commute_minutes,
        commute_to=listing.commute_to,
        features=tuple(listing.features),
        photo_url=photos[0].url if photos else "",
        available_from=listing.available_from,
        confirmed_at=listing.confirmed_at,
        listed=(
            listing.review == Review.APPROVED
            and listing.availability == Availability.AVAILABLE
            and listing.confirmed_at is not None
            and bool(photos)
        ),
    )


def public_ids() -> list[str]:
    return list(Listing.objects.values_list("public_id", flat=True))


def listing_changed(public_id: str) -> None:
    """Call after any change to a listing or its photos, inside the same transaction."""
    events.publish(events.LISTING_CHANGED, public_id)
