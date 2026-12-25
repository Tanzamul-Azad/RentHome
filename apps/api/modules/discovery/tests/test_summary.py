from datetime import UTC, timedelta
from typing import Any

import pytest
from django.test import Client
from django.utils import timezone

from conftest import MakeListing
from modules.discovery import services

pytestmark = pytest.mark.django_db


def get(client: Client, path: str) -> dict[str, Any]:
    response = client.get(path)
    assert response.status_code == 200
    data: dict[str, Any] = response.json()
    return data


def test_move_in_groups_at_dhaka_midnight(make_listing: MakeListing) -> None:
    from datetime import datetime

    from modules.discovery.query import Query

    now = datetime(2026, 12, 26, 18, tzinfo=UTC)
    today = timezone.localdate(now)
    for delta in (-1, 0, 1, 7, 8):
        make_listing(
            available_from=today + timedelta(days=delta), confirmed_at=now - timedelta(hours=1)
        )
    assert services.summary(Query(), now).availability == {"today": 2, "week": 2, "later": 1}
    assert services.summary(Query(), now - timedelta(seconds=1)).availability == {
        "today": 1,
        "week": 2,
        "later": 2,
    }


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
        "firstIndex": 2,
        "firstId": "b",
        "confirmedAt": services.iso(now),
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


def test_count_is_the_total_of_the_same_search(client: Client, make_listing: MakeListing) -> None:
    make_listing(category="seat", rent=4000, service_charge=None, features=["wifi"])
    make_listing(category="seat", rent=4000, features=["wifi"])
    make_listing(category="seat", rent=8000, gender="female")
    make_listing(category="room")
    make_listing(category="seat", confirmed_at=timezone.now() - timedelta(days=30))
    for search in (
        "",
        "type=seat",
        "type=seat&max=5000",
        "type=seat&max=5000&unknown=1",
        "men=open",
    ):
        total = get(client, f"/v1/listings?{search}")["total"]
        assert get(client, f"/v1/listings/count?{search}") == {"total": total}, search
    assert get(client, "/v1/listings/count?type=seat&max=5000") == {"total": 1}
