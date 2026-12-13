from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from modules.inventory import services as inventory
from modules.inventory.models import Availability, Listing, Photo, Review

MakeListing = Callable[..., Listing]


@pytest.fixture
def make_listing(db: None) -> MakeListing:
    """A listed (approved, available, confirmed, photographed) place; override any field."""
    counter = iter(range(1000, 9999))

    def make(photos: int = 1, **fields: Any) -> Listing:
        values: dict[str, Any] = {
            "public_id": f"t-{next(counter)}",
            "category": "seat",
            "block": "east-rampura",
            "gender": "any",
            "rent": 5000,
            "service_charge": 500,
            "utilities_estimate": 500,
            "advance_months": 1,
            "commute_minutes": 10,
            "commute_to": "ewu",
            "features": [],
            "available_from": timezone.localdate(),
            "review": Review.APPROVED,
            "availability": Availability.AVAILABLE,
            "confirmed_at": timezone.now() - timedelta(hours=1),
        }
        values.update(fields)
        listing = Listing.objects.create(**values)
        for position in range(photos):
            Photo.objects.create(
                listing=listing,
                url=f"https://img.test/{listing.public_id}/{position}.jpg",
                kind="room",
                position=position,
            )
        inventory.listing_changed(listing.public_id)
        return listing

    return make
