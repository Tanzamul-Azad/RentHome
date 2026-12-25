from typing import Any

import pytest
from django.test import Client

from modules.discovery import services
from modules.geo.services import LANDMARKS, travel_from
from modules.identity.models import Account

pytestmark = pytest.mark.django_db


def test_travel_estimates_rise_with_distance_and_look_like_estimates() -> None:
    times = {travel.to: travel for travel in travel_from("aftabnagar")}
    assert set(times) == {landmark.slug for landmark in LANDMARKS}
    assert times["bracu"].minutes < times["gulshan1"].minutes < times["motijheel"].minutes
    assert all(travel.minutes % 5 == 0 for travel in times.values())
    assert travel_from("nowhere") == []


def test_a_place_without_measured_times_still_reaches_search(
    client: Client, make_listing: Any
) -> None:
    listing = make_listing()
    listing.commutes.all().delete()
    from modules.inventory import services as inventory

    inventory.listing_changed(listing.public_id)
    detail = client.get(f"/v1/listings/{listing.public_id}").json()
    assert {commute["to"] for commute in detail["commutes"]} == {x.slug for x in LANDMARKS}


def test_near_keeps_places_within_half_an_hour_and_shows_that_time(
    client: Client, make_listing: Any
) -> None:
    near = make_listing(commute=("motijheel", 25))
    make_listing(commute=("motijheel", 45))
    found = client.get("/v1/listings?near=motijheel").json()
    assert [card["id"] for card in found["results"]] == [near.public_id]
    assert found["results"][0]["commute"] == {
        "minutes": 25,
        "to": "motijheel",
        "mode": "walk",
        "source": "measured",
    }
    assert client.get("/v1/listings?near=atlantis").json()["total"] == 2
    summary = client.get("/v1/listings/summary?near=motijheel").json()
    assert summary["countsWithout"] == {"near": 2}


def test_what_the_lister_said_about_the_place_is_public_and_their_number_is_not(
    client: Client, make_listing: Any
) -> None:
    listing = make_listing(
        options=["bachelor", "generator", "smoke", "water"],
        bathroom="",
        floor=2,
        floors=5,
        contact_reveal=True,
        contact_whatsapp=True,
        contact_hours="after 6 pm",
    )
    body = client.get(f"/v1/listings/{listing.public_id}").json()
    assert body["suits"] == ["bachelor"]
    assert body["amenities"] == ["water", "generator"]
    assert body["rules"] == ["no_smoking"]
    assert body["bathroom"] is None
    assert body["calls"] is False  # they agreed, but there is no number to show
    assert body["whatsapp"] is False
    assert "after 6 pm" not in str(body)

    Account.objects.filter(public_id=listing.lister).update(phone="01711111111")
    services.refresh(listing.public_id)
    body = client.get(f"/v1/listings/{listing.public_id}").json()
    assert body["calls"] is True
    assert body["whatsapp"] is True
    assert "01711111111" not in str(body)


def test_the_rent_guide_needs_enough_places_and_says_how_many(
    client: Client, make_listing: Any, settings: Any
) -> None:
    settings.RENT_GUIDE_MIN = 5
    rents = [4000, 4500, 5000, 5500]
    places = [make_listing(rent=rent) for rent in rents]
    assert client.get("/v1/rent-guide?type=seat").json() == {"range": None}
    make_listing(rent=6000)
    # A place with an unknown cost has no total to compare.
    make_listing(rent=90_000, service_charge=None)
    found = client.get("/v1/rent-guide?type=seat&area=rampura").json()["range"]
    assert found == {"low": 5200, "middle": 6000, "high": 6800, "count": 5, "area": "rampura"}
    # A place is never compared with itself.
    alone = client.get(f"/v1/rent-guide?type=seat&not={places[0].public_id}").json()
    assert alone == {"range": None}
    assert client.get("/v1/rent-guide?type=castle").status_code == 400
