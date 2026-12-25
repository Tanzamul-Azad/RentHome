from datetime import date, timedelta
from typing import Any

import pytest
from django.test import Client
from django.utils import timezone

from conftest import MakeListing
from modules.discovery.params import free_by
from modules.inventory import services as inventory
from modules.inventory.models import Availability, Review
from modules.verification import services as verification

pytestmark = pytest.mark.django_db

CARD_FIELDS = {
    "id",
    "category",
    "block",
    "gender",
    "rent",
    "serviceCharge",
    "utilitiesEstimate",
    "advanceMonths",
    "commute",
    "features",
    "photoUrl",
    "photoCount",
    "confirmedAt",
    "checks",
}


def search(client: Client, query: str = "") -> dict[str, Any]:
    response = client.get(f"/v1/listings?{query}")
    assert response.status_code == 200
    data: dict[str, Any] = response.json()
    return data


def ids(data: dict[str, Any]) -> list[str]:
    return [card["id"] for card in data["results"]]


def test_a_card_has_exactly_the_public_fields(client: Client, make_listing: MakeListing) -> None:
    listing = make_listing(public_id="t-1", service_charge=None)
    verification.replace_checks("t-1", [("owner_permission", timezone.now())])
    [card] = search(client)["results"]
    assert set(card) == CARD_FIELDS
    assert card["serviceCharge"] is None
    assert card["photoUrl"] == "https://img.test/t-1/0.jpg"
    assert card["confirmedAt"].endswith("Z")
    assert [check["kind"] for check in card["checks"]] == ["owner_permission"]
    assert "location" not in str(card)
    assert listing.public_id == card["id"]


@pytest.mark.parametrize(
    "fields",
    [
        {"review": Review.IN_REVIEW},
        {"availability": Availability.RENTED},
        {"availability": Availability.PAUSED},
        {"confirmed_at": None},
        {"photos": 0},
        {"block": "no-such-block"},
    ],
)
def test_only_listed_places_are_searchable(
    client: Client, make_listing: MakeListing, fields: dict[str, Any]
) -> None:
    make_listing(**fields)
    assert search(client)["total"] == 0


def test_a_confirmation_older_than_the_window_leaves_search(
    client: Client, make_listing: MakeListing, settings: Any
) -> None:
    settings.LISTING_CONFIRM_WINDOW = timedelta(days=14)
    make_listing(public_id="t-old", confirmed_at=timezone.now() - timedelta(days=15))
    make_listing(public_id="t-new", confirmed_at=timezone.now() - timedelta(days=13))
    assert ids(search(client)) == ["t-new"]


def test_changes_reach_search_in_the_same_transaction(
    client: Client, make_listing: MakeListing
) -> None:
    listing = make_listing(public_id="t-1")
    listing.availability = Availability.RENTED
    listing.save()
    inventory.listing_changed("t-1")
    assert search(client)["total"] == 0


def test_a_budget_leaves_out_lower_bounds_until_asked(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(public_id="t-known", rent=5000)  # 6,000 a month
    make_listing(public_id="t-partial", rent=5000, utilities_estimate=None)  # at least 5,500
    make_listing(public_id="t-over", rent=9000)

    within = search(client, "max=6000")
    assert ids(within) == ["t-known"]
    assert within["hiddenByUnknown"] == 1
    assert sorted(ids(search(client, "max=6000&unknown=1"))) == ["t-known", "t-partial"]
    assert search(client, "max=6000&unknown=1")["hiddenByUnknown"] == 0


def test_filters_combine(client: Client, make_listing: MakeListing) -> None:
    make_listing(public_id="t-1", category="room", gender="female", features=["lift", "wifi"])
    make_listing(public_id="t-2", category="room", gender="male", features=["lift"])
    make_listing(public_id="t-3", category="seat", block="banasree-c", features=["lift"])
    make_listing(
        public_id="t-4", category="room", available_from=timezone.localdate() + timedelta(30)
    )

    assert ids(search(client, "type=room&women=1&has=lift,wifi")) == ["t-1"]
    assert ids(search(client, "men=1")) == ["t-2"]
    assert ids(search(client, "women=1&men=1")) == ["t-1"]
    assert ids(search(client, "area=banasree")) == ["t-3"]
    # Several areas or kinds: any one of them will do. Unknown names are passed over.
    assert len(ids(search(client, "area=banasree,rampura,mars"))) == 4
    assert sorted(ids(search(client, "type=seat,room&has=lift"))) == ["t-1", "t-2", "t-3"]
    by = (timezone.localdate() + timedelta(7)).isoformat()
    assert "t-4" not in ids(search(client, f"by={by}"))
    assert "t-4" not in ids(search(client, "by=now"))


@pytest.mark.parametrize(
    ("word", "today", "last"),
    [
        ("now", date(2026, 12, 28), date(2027, 1, 4)),
        ("next-month", date(2026, 1, 31), date(2026, 2, 28)),
        ("next-month", date(2026, 12, 25), date(2027, 1, 31)),
        ("2026-12-30", date(2026, 12, 25), date(2026, 12, 30)),
        ("soon", date(2026, 12, 25), None),
    ],
)
def test_when_a_place_must_be_free(word: str, today: date, last: date | None) -> None:
    assert free_by(word, today) == last


def test_open_to_women_also_finds_places_for_everyone(
    client: Client, make_listing: MakeListing
) -> None:
    for gender in ("female", "male", "any"):
        make_listing(public_id=f"t-{gender}", gender=gender)
    assert set(ids(search(client, "women=1"))) == {"t-female"}
    assert set(ids(search(client, "women=open"))) == {"t-female", "t-any"}
    assert set(ids(search(client, "men=open"))) == {"t-male", "t-any"}
    assert len(ids(search(client, "women=yes"))) == 3


def test_bad_values_mean_no_filter(client: Client, make_listing: MakeListing) -> None:
    make_listing()
    data = search(client, "type=castle&area=mars&max=-5&by=soon&has=pool&sort=random&limit=x")
    assert data["total"] == 1


def test_sorts_by_freshness_or_price(client: Client, make_listing: MakeListing) -> None:
    now = timezone.now()
    make_listing(public_id="t-cheap-old", rent=3000, confirmed_at=now - timedelta(days=2))
    make_listing(public_id="t-dear-new", rent=8000, confirmed_at=now - timedelta(hours=1))
    assert ids(search(client)) == ["t-dear-new", "t-cheap-old"]
    assert ids(search(client, "sort=price")) == ["t-cheap-old", "t-dear-new"]


def test_pages_through_results(client: Client, make_listing: MakeListing) -> None:
    for _ in range(29):
        make_listing()
    first, rest = search(client), search(client, "offset=24")
    assert (len(first["results"]), len(rest["results"]), first["total"]) == (24, 5, 29)
    assert not set(ids(first)) & set(ids(rest))
    assert len(search(client, "limit=500")["results"]) == 29
