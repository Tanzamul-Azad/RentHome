from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from conftest import Api, MakeListing
from modules.discovery import renter
from modules.inventory import services as inventory
from modules.inventory.models import Availability, Listing

pytestmark = pytest.mark.django_db(transaction=True)


def test_saved_places_need_an_account_and_keep_newest_first(
    api: Api, make_listing: MakeListing
) -> None:
    make_listing(public_id="a")
    make_listing(public_id="b")
    assert api.get("/v1/me/saved").json()["code"] == "NOT_SIGNED_IN"
    api.sign_in()
    for listing in ("a", "b", "a"):
        assert api.call("PUT", f"/v1/me/saved/{listing}").status_code == 204
    assert api.get("/v1/me/saved").json() == {"ids": ["b", "a"]}
    assert api.call("DELETE", "/v1/me/saved/b").status_code == 204
    assert api.call("DELETE", "/v1/me/saved/b").status_code == 204
    assert api.get("/v1/me/saved").json() == {"ids": ["a"]}
    assert api.call("PUT", "/v1/me/saved/missing").status_code == 404


ALERT = {"query": "type=seat", "channels": {"sms": True, "email": False}, "frequency": "daily"}


def test_one_alert_per_search_and_only_on_channels_the_account_has(api: Api) -> None:
    api.sign_in()
    first = api.call("POST", "/v1/me/alerts", ALERT)
    assert first.status_code == 201
    second = api.call("POST", "/v1/me/alerts", {**ALERT, "frequency": "instant"}).json()
    assert [a["frequency"] for a in api.get("/v1/me/alerts").json()["alerts"]] == ["instant"]
    assert second["channels"] == {"sms": True, "email": False}

    no_email = api.call(
        "POST", "/v1/me/alerts", {**ALERT, "channels": {"sms": False, "email": True}}
    )
    assert no_email.json()["errors"] == [{"field": "channels", "code": "NO_CHANNEL"}]
    none = api.call("POST", "/v1/me/alerts", {**ALERT, "channels": {"sms": False, "email": False}})
    assert none.status_code == 400


def test_alerts_send_new_matches_once(api: Api, make_listing: MakeListing, caplog: Any) -> None:
    api.sign_in()
    api.call("POST", "/v1/me/alerts", {**ALERT, "frequency": "instant"})
    now = timezone.now()
    assert renter.send_due(now) == 0

    with caplog.at_level("INFO"):
        make_listing(public_id="new-seat", category="seat")
        make_listing(public_id="new-room", category="room")
    told = [line for line in caplog.messages if line.startswith("SMS") and "waiting" in line]
    assert len(told) == 1
    assert "Seat in East Rampura, Tk 6,000 a month in all, vacant now" in told[0]
    assert "/en/listing/new-seat" in told[0]
    assert renter.send_due(now + timedelta(minutes=10)) == 0

    (alert,) = api.get("/v1/me/alerts").json()["alerts"]
    assert alert["newPlaces"] == ["new-seat"]
    assert api.call("PUT", f"/v1/me/alerts/{alert['id']}/seen").status_code == 204
    assert api.get("/v1/me/alerts").json()["alerts"][0]["newPlaces"] == []


def test_a_place_that_comes_to_suit_is_news_and_an_unchanged_one_is_not(
    api: Api, make_listing: MakeListing, caplog: Any
) -> None:
    dear = make_listing(public_id="dear", category="room", rent=9000)
    make_listing(public_id="fits", category="room", rent=4000)
    api.sign_in()
    api.call("POST", "/v1/me/alerts", {**ALERT, "query": "type=room&max=7000",
                                       "frequency": "instant"})  # fmt: skip

    def told(change: dict[str, Any]) -> list[str]:
        caplog.clear()
        with caplog.at_level("INFO"):
            Listing.objects.filter(pk=dear.pk).update(**change)
            inventory.listing_changed("dear")
        return [line for line in caplog.messages if line.startswith("SMS")]

    assert told({"rent": 8000}) == []  # cheaper, still over
    assert len(told({"rent": 5000})) == 1
    assert told({"confirmed_at": timezone.now()}) == []  # "still vacant" is not news
    assert told({"availability": Availability.RENTED}) == []
    assert len(told({"availability": Availability.AVAILABLE})) == 1  # vacant again


def test_a_daily_alert_gathers_the_day_and_skips_the_persons_own_places(
    api: Api, make_listing: MakeListing, caplog: Any
) -> None:
    me = api.sign_in()["user"]["id"]
    api.call("POST", "/v1/me/alerts", ALERT)
    for name in ("one", "two", "three", "four"):
        make_listing(public_id=name)
    make_listing(public_id="mine", lister=me)
    now = timezone.now()
    with caplog.at_level("INFO"):
        assert renter.send_due(now) == 1
    assert "4 homes you were waiting for" in caplog.text
    assert caplog.text.count("Seat in East Rampura") == renter.NAMED
    make_listing(public_id="five")
    assert renter.send_due(now + timedelta(hours=2)) == 0
    assert renter.send_due(now + timedelta(hours=24)) == 1


def test_alert_outage_retries_once(api: Api, make_listing: MakeListing, settings: Any) -> None:
    api.sign_in()
    settings.SMS_BACKEND = "disabled"
    assert api.call("POST", "/v1/me/alerts", ALERT).status_code == 400
    settings.SMS_BACKEND = "console"
    for filters in ("type=seat&unknown=1&max=9000", "max=9000&type=seat&unknown=1"):
        api.call("POST", "/v1/me/alerts", {**ALERT, "query": filters})
    assert len(api.get("/v1/me/alerts").json()["alerts"]) == 1
    make_listing(utilities_estimate=None)
    settings.SMS_BACKEND = "disabled"
    assert renter.send_due(timezone.now()) == 0
    settings.SMS_BACKEND = "console"
    assert renter.send_due(timezone.now()) == 1
    assert renter.send_due(timezone.now()) == 0


def test_an_alert_stops_only_for_its_owner(api: Api) -> None:
    body = {"query": "type=seat", "channels": {"sms": True, "email": False}, "frequency": "daily"}
    api.sign_in("01812345678")
    alert = api.call("POST", "/v1/me/alerts", body).json()["id"]
    other = Api()
    other.sign_in("01912345678")
    assert other.call("DELETE", f"/v1/me/alerts/{alert}").status_code == 204
    assert len(api.get("/v1/me/alerts").json()["alerts"]) == 1
    assert api.call("DELETE", f"/v1/me/alerts/{alert}").status_code == 204
    assert api.get("/v1/me/alerts").json() == {"alerts": []}
