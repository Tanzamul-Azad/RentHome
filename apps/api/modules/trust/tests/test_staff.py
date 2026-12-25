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
    assert queue[0]["place"]["category"] == listing.category

    body = {"status": "actioned", "note": "Owner confirmed it is rented."}
    decided = reviewer.call("POST", f"/v1/staff/reports/{reference}/decision", body)
    assert decided.json()["status"] == "actioned"
    again = reviewer.call("POST", f"/v1/staff/reports/{reference}/decision", body)
    assert again.status_code == 409
    assert again.json()["code"] == "ALREADY_DECIDED"
    assert reviewer.get("/v1/staff/reports").json() == {"reports": [], "open": 0}


def test_an_upheld_report_can_take_the_place_out_of_search(make_listing: MakeListing) -> None:
    listing = make_listing()
    path = f"/v1/listings/{listing.public_id}"
    reviewer = _signed_in("Reviewer")
    assert reviewer.get("/v1/auth/session").json()["user"]["staff"] == [
        "overview",
        "places",
        "reports",
    ]

    kept = services.report(listing.public_id, "other", "", None)
    body: dict[str, object] = {"status": "actioned", "note": "Spoke to the owner."}
    reviewer.call("POST", f"/v1/staff/reports/{kept}/decision", body)
    assert reviewer.get(path).status_code == 200

    wrong = services.report(listing.public_id, "incorrect", "The rent is higher.", None)
    body = {"status": "actioned", "note": "Correct the rent.", "takeDown": True}
    assert reviewer.call("POST", f"/v1/staff/reports/{wrong}/decision", body).status_code == 200
    assert reviewer.get(path).status_code == 404
    (latest,) = reviewer.get("/v1/staff/places").json()["decided"]
    assert (latest["decision"], latest["reason"]) == ("sent_back", "facts")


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
