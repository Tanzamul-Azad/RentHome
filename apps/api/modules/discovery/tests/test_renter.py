from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from conftest import Api, MakeListing
from modules.discovery import renter

pytestmark = pytest.mark.django_db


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

    make_listing(public_id="new-seat", category="seat")
    make_listing(public_id="new-room", category="room")
    later = now + timedelta(minutes=10)
    with caplog.at_level("INFO"):
        assert renter.send_due(later) == 1
    assert "1 new places match" in caplog.text
    assert renter.send_due(later + timedelta(minutes=10)) == 0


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
