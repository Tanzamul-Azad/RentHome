import re
from datetime import timedelta
from typing import Any

import pytest
from django.core import mail
from django.utils import timezone

from conftest import Api, person
from modules.availability import services
from modules.inventory.models import Availability, Listing

pytestmark = pytest.mark.django_db(transaction=True)


@pytest.fixture
def lister(db: None) -> str:
    return person("u-mina", "Mina", email="mina@example.com", intent="list", language="en")


def confirmed(make_listing: Any, lister: str, days: float) -> Listing:
    listing: Listing = make_listing(
        lister=lister, confirmed_at=timezone.now() - timedelta(days=days)
    )
    return listing


def token() -> str:
    found = re.search(r"/confirm#(\S+)", str(mail.outbox[-1].body))
    assert found
    return found[1]


def test_a_missed_reminder_is_retryable(
    make_listing: Any, lister: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    confirmed(make_listing, lister, 7.5)
    now = timezone.now()
    with monkeypatch.context() as patch:
        patch.setattr(services, "_remind", lambda *_: False)
        assert services.send_due(now) == 0
    assert services.send_due(now) == 1
    assert services.send_due(now) == 0


def test_each_stage_is_sent_once(make_listing: Any, lister: str) -> None:
    confirmed(make_listing, lister, 6)
    confirmed(make_listing, lister, 15)
    confirmed(make_listing, lister, 7.5)
    now = timezone.now()
    assert services.send_due(now) == 1
    assert services.send_due(now) == 0
    assert "East Rampura" in str(mail.outbox[0].body)
    # Three days on, the next stage; a job that missed days still sends only one.
    assert services.send_due(now + timedelta(days=5.8)) == 2


def test_one_tap_confirms_without_signing_in_and_works_once(
    api: Api, make_listing: Any, lister: str
) -> None:
    listing = confirmed(make_listing, lister, 8)
    services.send_due(timezone.now())
    link = token()
    seen = api.call("POST", "/v1/vacancy/look", {"token": link}).json()
    assert (seen["block"], seen["rent"]) == ("east-rampura", 5000)
    answered = api.call("POST", "/v1/vacancy/answer", {"token": link, "action": "confirm"})
    assert answered.status_code == 204
    listing.refresh_from_db()
    assert listing.confirmed_at is not None
    assert timezone.now() - listing.confirmed_at < timedelta(minutes=1)
    again = api.call("POST", "/v1/vacancy/answer", {"token": link, "action": "rented"})
    assert again.json()["code"] == "LINK_USED"


def test_an_old_link_never_reopens_a_rented_place(api: Api, make_listing: Any, lister: str) -> None:
    listing = confirmed(make_listing, lister, 8)
    services.send_due(timezone.now())
    link = token()
    listing.availability = Availability.RENTED
    listing.version += 1
    listing.save()
    refused = api.call("POST", "/v1/vacancy/answer", {"token": link, "action": "confirm"})
    assert (refused.status_code, refused.json()["code"]) == (410, "LINK_EXPIRED")
    listing.refresh_from_db()
    assert listing.availability == Availability.RENTED


def test_a_changed_or_made_up_link_is_refused(api: Api, make_listing: Any, lister: str) -> None:
    confirmed(make_listing, lister, 8)
    services.send_due(timezone.now())
    link = token()
    for bad in ("nonsense", link[:-2] + "xx", link.replace(link[0], "A", 1) + "A"):
        assert api.call("POST", "/v1/vacancy/look", {"token": bad}).status_code == 410
    unprotected = api.client.post("/v1/vacancy/answer", {"token": link, "action": "confirm"})
    assert unprotected.status_code == 403
