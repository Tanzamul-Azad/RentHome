import json
from datetime import timedelta
from typing import Any
from unittest.mock import patch

import pytest
from django.utils import timezone

from common.problems import ApiProblem
from conftest import Api, MakeListing, person
from modules.inventory import services as inventory
from modules.verification import services as verification

from .. import checkout, services
from ..models import Entry, Fee

pytestmark = pytest.mark.django_db


def test_collection(api: Api, make_listing: MakeListing, settings: Any) -> None:
    person("u-fee", "Rina", phone="01812345678")
    account = api.sign_in()["user"]["id"]
    place = make_listing(lister=account, review="in_review")
    listing = place.public_id
    path = f"/v1/me/places/{listing}/checkout"
    now = timezone.now()
    settings.CHECKOUT_START = timezone.localdate().isoformat()
    settings.CHECKOUT_URL = "https://example.org/gateway"
    settings.CHECKOUT_ORIGIN = "https://pay.example.org"
    settings.CHECKOUT_TOKEN = "test-only"
    assert checkout.start_date() is None
    assert api.call("POST", path, {"action": "start"}).status_code == 404
    other = Api()
    other.sign_in("01712345678")
    settings.SITE_STAGE = "live"
    services.require_fee("prior", account, now - timedelta(days=2))
    assert not Fee.objects.exists()
    verification.replace_checks(
        listing, [(k, now) for k in ("site_visit", "photos_on_site", "owner_permission")]
    )
    inventory.decide_review(listing, 1, inventory.Verdict(True, "u-reviewer", now))
    assert api.get(f"/v1/listings/{listing}").status_code == 404
    fee = Fee.objects.get()
    assert other.call("POST", path, {"action": "start"}).status_code == 404
    with patch("modules.commerce.checkout.build_opener") as opener:
        response = opener.return_value.open.return_value.__enter__.return_value
        response.status = 200
        payload = {"reference": str(fee.pk), "currency": "BDT", "amount": 299}
        response.read.return_value = json.dumps(
            {**payload, "url": "https://wrong.example.org"}
        ).encode()
        assert api.call("POST", path, {"action": "start"}).status_code == 502
        url = "https://pay.example.org/checkout"
        response.read.return_value = json.dumps({**payload, "url": url}).encode()
        assert api.call("POST", path, {"action": "start"}).json()["url"] == url
        paid = {**payload, "status": "paid", "settlement": "test-1", "method": "card"}
        response.read.return_value = json.dumps({**paid, "amount": 1}).encode()
        assert api.call("POST", path, {"action": "sync"}).status_code == 502
        assert not Entry.objects.exists()
        response.read.return_value = json.dumps(paid).encode()
        for _ in range(2):
            assert api.call("POST", path, {"action": "sync"}).status_code == 200
        assert Entry.objects.count() == 1
        assert api.get(f"/v1/listings/{listing}").status_code == 200
        with pytest.raises(ApiProblem):
            services.reverse(Entry.objects.get().reference, "manual", "staff", now)
        response.read.return_value = json.dumps({**paid, "status": "refunded"}).encode()
        for _ in range(2):
            assert api.call("POST", path, {"action": "sync"}).status_code == 200
        assert Entry.objects.count() == 2
        assert api.get(f"/v1/listings/{listing}").status_code == 404
