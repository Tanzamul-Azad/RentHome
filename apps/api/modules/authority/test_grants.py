from datetime import timedelta

import pytest
from django.test import override_settings
from django.utils import timezone

from common.problems import ApiProblem
from conftest import Api, MakeListing, person
from modules.inventory import services as inventory
from modules.verification import services as verification

from .models import Grant
from .tasks import expire_grants

pytestmark = pytest.mark.django_db
PHONE = "01712345678"


def test_consent_and_withdrawal(api: Api, make_listing: MakeListing) -> None:
    person("u-agent", "Rina", phone="01812345678")
    agent = api.sign_in()["user"]["id"]
    place = make_listing(lister=agent, lister_kind="manager", review="draft")
    listing = place.public_id
    path = f"/v1/me/places/{listing}/submit"
    assert api.call("POST", path, {"version": 1, "ownerPhone": "01812345678"}).status_code == 400
    with override_settings(SMS_BACKEND="disabled"):
        assert api.call("POST", path, {"version": 1, "ownerPhone": PHONE}).status_code == 503
    assert not Grant.objects.exists()
    sent = api.call("POST", path, {"version": 1, "ownerPhone": PHONE})
    assert sent.status_code == 200, sent.json()
    assert PHONE not in str(sent.json())
    assert api.get("/v1/me/grants").json() == []
    now = timezone.now()
    verification.replace_checks(
        listing, [(k, now) for k in ("site_visit", "photos_on_site", "owner_permission")]
    )
    verdict = inventory.Verdict(True, "u-reviewer", now)
    with pytest.raises(ApiProblem):
        inventory.decide_review(listing, 2, verdict)
    owner = Api()
    identity_id = owner.sign_in(PHONE)["user"]["id"]
    grant = owner.get("/v1/me/grants").json()[0]
    consent = f"/v1/me/grants/{grant['id']}/owner-consent"
    body = {"approve": True, "version": 1}
    assert api.call("POST", consent, body).status_code == 404
    from . import services

    with pytest.raises(ApiProblem) as stale:
        services.decide(Grant.objects.get().pk, identity_id, 1, True, 0)
    assert stale.value.problem_code == "PHONE_LOGIN_REQUIRED"
    assert owner.call("POST", consent, body, key="owner-grant-key").status_code == 204
    assert owner.call("POST", consent, body, key="owner-grant-key").status_code == 204
    assert owner.call("POST", consent, body).status_code == 409
    inventory.decide_review(listing, 2, verdict)
    assert api.get(f"/v1/listings/{listing}").status_code == 200
    assert owner.call("POST", consent, {"approve": False, "version": 2}).status_code == 204
    assert api.get(f"/v1/listings/{listing}").status_code == 404
    assert not verification.checks_for(listing)
    place.refresh_from_db()
    assert place.review == "draft"


def test_expired_request(api: Api, make_listing: MakeListing) -> None:
    person("u-agent", "Rina", phone="01812345678")
    agent = api.sign_in()["user"]["id"]
    place = make_listing(lister=agent, lister_kind="manager", review="draft")
    api.call("POST", f"/v1/me/places/{place.public_id}/submit", {"version": 1, "ownerPhone": PHONE})
    Grant.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
    assert expire_grants() == 1
    assert expire_grants() == 0
