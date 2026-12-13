from datetime import UTC, timedelta
from typing import Any

import pytest
from django.test import Client
from django.utils import timezone

from conftest import MakeListing

pytestmark = pytest.mark.django_db


def get(client: Client, path: str) -> dict[str, Any]:
    response = client.get(path)
    assert response.status_code == 200
    data: dict[str, Any] = response.json()
    return data


def test_blocks_give_count_cheapest_price_and_first_place(
    client: Client, make_listing: MakeListing
) -> None:
    now = timezone.now()
    make_listing(public_id="a", block="east-rampura", rent=6000, confirmed_at=now)
    make_listing(
        public_id="b",
        block="east-rampura",
        rent=4000,
        service_charge=None,
        confirmed_at=now - timedelta(hours=2),
    )
    make_listing(
        public_id="c", block="banasree-c", rent=4000, confirmed_at=now - timedelta(hours=1)
    )

    blocks = {block["block"]: block for block in get(client, "/v1/listings/summary")["blocks"]}

    assert blocks["east-rampura"] == {
        "block": "east-rampura",
        "count": 2,
        "monthly": 4500,
        "monthlyIsPartial": True,
        "firstIndex": 0,
        "firstId": "a",
    }
    assert blocks["banasree-c"]["firstIndex"] == 1


def test_a_tie_at_the_cheapest_price_is_exact_if_any_place_is(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(block="east-rampura", rent=4000, service_charge=None, utilities_estimate=1500)
    make_listing(block="east-rampura", rent=4500)
    [block] = get(client, "/v1/listings/summary")["blocks"]
    assert (block["monthly"], block["monthlyIsPartial"]) == (5500, False)


def test_first_index_follows_the_sort(client: Client, make_listing: MakeListing) -> None:
    now = timezone.now()
    make_listing(public_id="new", block="east-rampura", rent=9000, confirmed_at=now)
    make_listing(
        public_id="cheap", block="banasree-c", rent=3000, confirmed_at=now - timedelta(days=1)
    )
    blocks = {
        block["block"]: block["firstIndex"]
        for block in get(client, "/v1/listings/summary?sort=price")["blocks"]
    }
    assert blocks == {"banasree-c": 0, "east-rampura": 1}


def test_oldest_confirmation(client: Client, make_listing: MakeListing) -> None:
    assert get(client, "/v1/listings/summary")["oldestConfirmedAt"] is None
    old = timezone.now() - timedelta(days=3)
    make_listing(confirmed_at=old)
    make_listing()
    oldest = get(client, "/v1/listings/summary")["oldestConfirmedAt"]
    assert oldest == old.astimezone(UTC).isoformat().replace("+00:00", "Z")


def test_counts_without_each_filter_in_use(client: Client, make_listing: MakeListing) -> None:
    make_listing(category="seat", gender="female", features=["wifi", "lift"])
    make_listing(category="seat", gender="female", features=["wifi"])
    make_listing(category="room", gender="female", features=["wifi", "lift"])
    make_listing(category="seat", gender="male", features=["lift"])

    counts = get(client, "/v1/listings/summary?type=seat&women=1&has=wifi,lift")["countsWithout"]

    assert counts == {"type": 2, "women": 1, "wifi": 1, "lift": 2}
    assert get(client, "/v1/listings/summary")["countsWithout"] == {}


def test_dropping_the_budget_counts_unknown_costs_too(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(rent=9000)
    make_listing(rent=3000, service_charge=None)
    make_listing(rent=3000)
    counts = get(client, "/v1/listings/summary?max=5000")["countsWithout"]
    assert counts == {"max": 3}


def test_facets_cover_every_place_of_the_type_without_ids(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(category="seat", rent=4000, service_charge=None, features=["wifi"])
    make_listing(category="seat", rent=8000, gender="female")
    make_listing(category="room")
    make_listing(category="seat", confirmed_at=timezone.now() - timedelta(days=30))

    facets = get(client, "/v1/listings/facets?type=seat&max=5000")["facets"]

    assert len(facets) == 2
    assert {key for facet in facets for key in facet} == {
        "area",
        "monthly",
        "monthlyIsPartial",
        "gender",
        "availableFrom",
        "features",
    }
    partial = next(facet for facet in facets if facet["monthlyIsPartial"])
    assert (partial["area"], partial["monthly"], partial["features"]) == ("rampura", 4500, ["wifi"])
    assert len(get(client, "/v1/listings/facets")["facets"]) == 3
