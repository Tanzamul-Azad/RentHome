from datetime import time, timedelta
from typing import Any

import pytest
from django.test import Client
from django.utils import timezone

from conftest import MakeListing, person

pytestmark = pytest.mark.django_db


def test_detail_has_the_public_facts_and_no_private_ones(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(
        public_id="s-1",
        floor=3,
        floors=6,
        rules=["no_smoking"],
        gate_closes_at=time(22, 30),
        lister_kind="manager",
    )
    detail: dict[str, Any] = client.get("/v1/listings/s-1").json()
    assert detail["id"] == "s-1"
    assert detail["floor"] == 3
    assert detail["gateClosesAt"] == "22:30"
    assert detail["rules"] == ["no_smoking"]
    # The time measured for this place comes first; the rest are estimates from its block.
    assert detail["commutes"][0] == {
        "to": "ewu",
        "minutes": 10,
        "mode": "walk",
        "source": "measured",
    }
    assert [commute["to"] for commute in detail["commutes"]].count("ewu") == 1
    assert detail["commute"] == {"to": "ewu", "minutes": 10, "mode": "walk", "source": "measured"}
    assert detail["lister"] == {
        "kind": "manager",
        "firstName": {"bn": "Rina", "en": "Rina"},
        "avatarPath": None,
        "sinceYear": timezone.now().year,
        "repliesWithinHours": None,
    }
    for private in ("location", "address", "phone", "lister_id"):
        assert private not in detail


def test_a_stale_unknown_or_lister_less_place_has_no_detail(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(public_id="old", confirmed_at=timezone.now() - timedelta(days=30))
    make_listing(public_id="anon", lister="")
    for public_id in ("old", "anon", "missing"):
        assert client.get(f"/v1/listings/{public_id}").json() == {
            "status": 404,
            "code": "NOT_FOUND",
        }


def test_details_keep_the_order_asked_and_skip_missing(
    client: Client, make_listing: MakeListing
) -> None:
    make_listing(public_id="a")
    make_listing(public_id="b")
    found = client.get("/v1/listings/details?ids=b,missing,a").json()["listings"]
    assert [item["id"] for item in found] == ["b", "a"]


def test_a_lister_renaming_updates_their_places(client: Client, make_listing: MakeListing) -> None:
    make_listing(public_id="a")
    person("u-test-lister", "Rima", first_name_bn="রিমা", intent="list")
    assert client.get("/v1/listings/a").json()["lister"]["firstName"] == {
        "bn": "রিমা",
        "en": "Rima",
    }
