"""Every place we hold, for staff: also drafts, rented places and ones sent back."""

from datetime import date, datetime
from typing import Any

from django.db.models import Q

from common.days import per_day

from .models import Availability, Listing, Review

# What a place's two independent states come to, as staff ask for them.
STATES: dict[str, Q] = {
    "live": Q(review=Review.APPROVED, availability=Availability.AVAILABLE),
    "off": Q(review=Review.APPROVED) & ~Q(availability=Availability.AVAILABLE),
    "waiting": Q(review=Review.IN_REVIEW),
    "sent_back": Q(review=Review.REJECTED),
    "draft": Q(review=Review.DRAFT),
}


def _state(listing: Listing) -> str:
    if listing.review == Review.APPROVED:
        return "live" if listing.availability == Availability.AVAILABLE else "off"
    return {Review.IN_REVIEW: "waiting", Review.REJECTED: "sent_back"}.get(
        Review(listing.review), "draft"
    )


def places(
    text: str, listers: list[str], state: str | None, offset: int, limit: int
) -> tuple[list[dict[str, Any]], int]:
    """(one page, how many in all), newest first. `listers` are the accounts whose places to
    include: people `text` also matched, or one person's own when `text` is empty."""
    rows = Listing.objects.all()
    if state:
        rows = rows.filter(STATES[state])
    found = Q(lister__in=listers) if listers else Q()
    if text:
        found |= Q(public_id__icontains=text) | Q(block__icontains=text.replace(" ", "-"))
    rows = rows.filter(found)
    page = rows.prefetch_related("photos").order_by("-created_at", "-pk")[offset : offset + limit]
    return [_row(listing) for listing in page], rows.count()


def _row(listing: Listing) -> dict[str, Any]:
    return {
        "id": listing.public_id,
        "place": {
            "category": listing.category or None,
            "block": listing.block or None,
            "photo": next((photo.url for photo in listing.photos.all()), None),
        },
        "lister": listing.lister,
        "state": _state(listing),
        "rent": listing.rent,
        "serviceCharge": listing.service_charge,
        "utilitiesEstimate": listing.utilities_estimate,
        "confirmedAt": listing.confirmed_at.isoformat() if listing.confirmed_at else None,
        "createdAt": listing.created_at.isoformat(),
    }


def added_per_day(since: datetime) -> dict[date, int]:
    return per_day(Listing.objects.all(), "created_at", since)


def oldest_waiting() -> datetime | None:
    first = Listing.objects.filter(review=Review.IN_REVIEW).order_by("submitted_at").first()
    return first.submitted_at if first else None
