from typing import Any

import pytest

from conftest import Api

pytestmark = pytest.mark.django_db

READY = {
    "authority": "owner",
    "category": "seat",
    "block": "east-rampura",
    "gender": "female",
    "rent": 4500,
    "availableFrom": "2027-01-01",
    "floor": 3,
    "floors": 6,
    "bathroom": "shared",
}


def _draft(api: Api, body: dict[str, Any] | None = None) -> dict[str, Any]:
    created = api.call("POST", "/v1/me/places", body or {})
    assert created.status_code == 201, created.json()
    data: dict[str, Any] = created.json()
    return data


def test_key_is_bound_to_the_request(api: Api) -> None:
    api.sign_in()
    first = api.call("POST", "/v1/me/places", READY, key="draft-12345")
    replay = api.call(
        "POST", "/v1/me/places", dict(reversed(list(READY.items()))), key="draft-12345"
    )
    assert first.json() == replay.json()
    changed = api.call("POST", "/v1/me/places", {**READY, "rent": 5300}, key="draft-12345")
    assert changed.json()["code"] == "IDEMPOTENCY_KEY_REUSED"


def test_material_edits_invalidate_evidence(api: Api, make_listing: Any) -> None:
    from django.utils import timezone

    from modules.inventory import services as inventory

    account = api.sign_in()["user"]["id"]
    listing = make_listing(lister=account)
    inventory.take_down(
        listing.public_id, inventory.Verdict(False, "u-reviewer", timezone.now(), reason="photos")
    )
    path = f"/v1/me/places/{listing.public_id}"
    price = api.call("PATCH", path, {"version": 2, "rent": 5700}).json()
    assert len(price["checks"]) == 3
    moved = api.call(
        "PATCH", path, {"version": 3, "block": "banasree-c", "authority": "agent"}
    ).json()
    assert moved["checks"] == []
    assert api.call("POST", path + "/submit", {"version": 4}).status_code == 422


def test_places_need_an_account(api: Api) -> None:
    assert api.get("/v1/me/places").json()["code"] == "NOT_SIGNED_IN"
    assert api.call("POST", "/v1/me/places", {}).json()["code"] == "NOT_SIGNED_IN"


def test_a_draft_saves_partly_and_lists_what_is_missing(api: Api) -> None:
    api.sign_in()
    place = _draft(
        api, {"category": "seat", "rent": 4500, "options": ["water", "student", "water"]}
    )
    assert place["review"] == "draft"
    assert place["version"] == 1
    assert place["options"] == ["student", "water"]
    assert place["missing"] == [
        "block",
        "gender",
        "availableFrom",
        "floor",
        "floors",
        "bathroom",
    ]
    # Nothing is filled in for the lister: an answer not given is unknown, not a default.
    assert place["floor"] is None
    assert place["bathroom"] is None
    assert [p["id"] for p in api.get("/v1/me/places").json()["places"]] == [place["id"]]
    # A draft is not public: no detail page, not in search.
    assert api.get(f"/v1/listings/{place['id']}").status_code == 404


def test_a_stale_change_gets_409_with_the_current_version(api: Api) -> None:
    api.sign_in()
    place = _draft(api)
    path = f"/v1/me/places/{place['id']}"
    first = api.call("PATCH", path, {"version": 1, "rent": 5000})
    assert first.json()["version"] == 2
    stale = api.call("PATCH", path, {"version": 1, "rent": 6000})
    assert stale.status_code == 409
    assert stale.json()["code"] == "VERSION_CONFLICT"
    assert stale.json()["currentVersion"] == 2
    assert api.get(path).json()["rent"] == 5000


def test_someone_elses_place_does_not_exist_for_you(api: Api) -> None:
    api.sign_in("01812345678")
    place = _draft(api, READY)
    other = Api()
    other.sign_in("01912345678")
    assert other.get(f"/v1/me/places/{place['id']}").status_code == 404
    patched = other.call("PATCH", f"/v1/me/places/{place['id']}", {"version": 1, "rent": 1})
    assert patched.status_code == 404
    assert other.get("/v1/me/places").json() == {"places": []}


def test_submit_needs_the_required_answers_then_locks_the_draft(api: Api) -> None:
    api.sign_in()
    place = _draft(api, {"category": "seat"})
    path = f"/v1/me/places/{place['id']}"
    early = api.call("POST", f"{path}/submit", {"version": 1})
    assert early.status_code == 422
    assert {e["field"] for e in early.json()["errors"]} == {
        "authority",
        "block",
        "gender",
        "rent",
        "availableFrom",
        "floor",
        "floors",
        "bathroom",
    }

    ready = api.call("PATCH", path, {"version": 1, **READY}).json()
    sent = api.call("POST", f"{path}/submit", {"version": ready["version"]})
    assert sent.json()["review"] == "in_review"
    locked = api.call("PATCH", path, {"version": sent.json()["version"], "rent": 1})
    assert locked.status_code == 409
    assert locked.json()["code"] == "LISTING_LOCKED"


def test_an_unknown_block_is_refused(api: Api) -> None:
    api.sign_in()
    refused = api.call("POST", "/v1/me/places", {"block": "nowhere"})
    assert refused.json()["errors"] == [{"field": "block", "code": "UNKNOWN_BLOCK"}]


def test_availability_changes_confirm_pause_and_rent(api: Api) -> None:
    api.sign_in()
    place = _draft(api, READY)
    path = f"/v1/me/places/{place['id']}/availability"
    confirmed = api.call("POST", path, {"version": 1, "action": "confirm"}).json()
    assert confirmed["confirmedAt"] is not None
    paused = api.call("POST", path, {"version": confirmed["version"], "action": "pause"}).json()
    assert paused["availability"] == "paused"
    rented = api.call("POST", path, {"version": paused["version"], "action": "rented"}).json()
    assert rented["availability"] == "rented"
    reopened = api.call("POST", path, {"version": rented["version"], "action": "reopen"}).json()
    assert reopened["availability"] == "available"


def test_a_repeated_key_does_not_create_two_drafts(api: Api) -> None:
    api.sign_in()
    first = api.call("POST", "/v1/me/places", {}, key="same-key-123")
    again = api.call("POST", "/v1/me/places", {}, key="same-key-123")
    assert first.json()["id"] == again.json()["id"]
    assert len(api.get("/v1/me/places").json()["places"]) == 1


def test_the_workspace_shows_photos_and_checks(api: Api, make_listing: Any) -> None:
    from modules.verification import services as verification

    session = api.sign_in()
    listing = make_listing(lister=session["user"]["id"], photos=2)
    verification.replace_checks(listing.public_id, [("site_visit", listing.created_at)])
    place = api.get("/v1/me/places").json()["places"][0]
    assert len(place["photos"]) == 2
    assert [c["kind"] for c in place["checks"]] == ["site_visit"]
    assert place["missing"] == []


def test_a_phone_number_cannot_hide_in_the_contact_hours(api: Api) -> None:
    api.sign_in()
    for hours in ("after 6, 01712 345 678", "বিকেলে ০১৭১২৩৪৫৬৭৮"):
        contact = {"reveal": False, "whatsapp": False, "hours": hours}
        refused = api.call("POST", "/v1/me/places", {"contact": contact})
        assert refused.json()["errors"] == [{"field": "contact.hours", "code": "PHONE_IN_TEXT"}]


def test_floor_and_top_floor_must_agree_across_changes(api: Api) -> None:
    api.sign_in()
    place = _draft(api, READY)
    refused = api.call("PATCH", f"/v1/me/places/{place['id']}", {"version": 1, "floors": 2})
    assert refused.json()["errors"] == [{"field": "floor", "code": "ABOVE_TOP"}]
