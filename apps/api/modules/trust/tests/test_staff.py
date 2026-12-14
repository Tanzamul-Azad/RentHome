import pytest

from conftest import Api, MakeListing, person
from modules.trust import services

pytestmark = pytest.mark.django_db


def _signed_in(role: str) -> Api:
    email = f"{role.lower()}@example.com"
    person(f"u-{role.lower()}", role, email=email, password="pw-test-only", role=role)
    api = Api()
    api.call("POST", "/v1/auth/password", {"email": email, "password": "pw-test-only"})
    return api


def test_reviewers_see_the_queue_and_decide_once(make_listing: MakeListing) -> None:
    listing = make_listing()
    reference = services.report(listing.public_id, "taken", "Rented last week.", None)
    reviewer = _signed_in("Reviewer")

    queue = reviewer.get("/v1/staff/reports").json()["reports"]
    assert [r["reference"] for r in queue] == [reference]
    assert "reporter" not in queue[0]

    body = {"status": "actioned", "note": "Owner confirmed it is rented."}
    decided = reviewer.call("POST", f"/v1/staff/reports/{reference}/decision", body)
    assert decided.json()["status"] == "actioned"
    again = reviewer.call("POST", f"/v1/staff/reports/{reference}/decision", body)
    assert again.status_code == 409
    assert again.json()["code"] == "ALREADY_DECIDED"
    assert reviewer.get("/v1/staff/reports").json() == {"reports": []}


def test_renters_and_support_cannot_decide(api: Api, make_listing: MakeListing) -> None:
    listing = make_listing()
    reference = services.report(listing.public_id, "scam", "", None)
    assert api.get("/v1/staff/reports").status_code == 401
    api.sign_in()
    assert api.get("/v1/staff/reports").status_code == 403
    support = _signed_in("Support")
    assert support.get("/v1/staff/reports").status_code == 200
    body = {"status": "dismissed", "note": "No reason."}
    refused = support.call("POST", f"/v1/staff/reports/{reference}/decision", body)
    assert refused.status_code == 403
