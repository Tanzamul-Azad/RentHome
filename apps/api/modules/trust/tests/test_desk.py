from pathlib import Path
from typing import Any

import pytest
from django.contrib.auth.models import Group, User
from django.utils import timezone

from conftest import Api, person
from modules.inventory import photos
from modules.trust.models import Report, Status

DATA = Path(__file__).parents[2] / "inventory" / "tests" / "data"


@pytest.fixture
def desk(api: Api) -> Api:
    staff = User.objects.create_user("sadia", is_staff=True)
    staff.groups.add(Group.objects.get(name="Reviewer"))
    api.client.force_login(staff)
    api.client.get("/v1/auth/session")
    return api


def test_approved_requires_all_three_checks(desk: Api, make_listing: Any) -> None:
    home = make_listing(review="in_review", submitted_at=timezone.now())
    path = f"/v1/staff/places/{home.public_id}/decision"
    assert (
        desk.call("POST", path, {"decision": "approved", "version": 1}).json()["code"]
        == "EVIDENCE_REQUIRED"
    )


def test_the_queue_says_how_many_wait_beyond_the_page(desk: Api, make_listing: Any) -> None:
    for _ in range(52):
        make_listing(photos=0, review="in_review", submitted_at=timezone.now())
    body = desk.get("/v1/staff/places").json()
    assert len(body["places"]) == 50
    assert body["waiting"] == 52


def test_a_search_reaches_places_behind_the_page(desk: Api, make_listing: Any) -> None:
    for _ in range(50):
        make_listing(photos=0, review="in_review", submitted_at=timezone.now())
    lister = person("u-last", "Tareq")
    last = make_listing(lister=lister, review="in_review", submitted_at=timezone.now())
    make_listing(lister=lister)

    shown = desk.get("/v1/staff/places").json()["places"]
    assert last.public_id not in {place["id"] for place in shown}
    for words in ("tareq", last.public_id):
        found = desk.call("POST", "/v1/staff/place-search", {"query": words}).json()
        assert [place["id"] for place in found] == [last.public_id]
    assert desk.call("POST", "/v1/staff/place-search", {"query": "nobody"}).json() == []


def test_the_queue_shows_why_to_look_closer(desk: Api, make_listing: Any, settings: Any) -> None:
    settings.RENT_GUIDE_MIN = 5
    original = make_listing(photos=0)
    photos.add(original, (DATA / "room-with-gps.jpg").read_bytes(), "room")
    for rent in (5000, 5200, 5400, 5600, 5800):
        make_listing(rent=rent)
    lister = person("u-new", "Tareq")
    old = make_listing(lister=lister, availability="rented")
    Report.objects.create(listing=old.public_id, reason="scam", status=Status.ACTIONED)
    waiting = make_listing(
        lister=lister, photos=0, rent=1000, review="in_review", submitted_at=timezone.now()
    )
    photos.add(waiting, (DATA / "room-copied.jpg").read_bytes(), "room")

    (place,) = desk.get("/v1/staff/places").json()["places"]
    assert place["id"] == waiting.public_id
    found = {signal["kind"]: signal for signal in place["signals"]}
    assert list(found) == ["photo_reused", "reported_before", "rent_low", "few_photos"]
    assert found["photo_reused"]["listings"] == [original.public_id]
    assert found["rent_low"]["count"] == 5


def test_a_reviewer_records_a_visit_and_approves(desk: Api, make_listing: Any) -> None:
    waiting = make_listing(review="in_review", submitted_at=timezone.now())
    path = f"/v1/staff/places/{waiting.public_id}"
    checked = desk.call(
        "POST", f"{path}/checks", {"version": 1, "kind": "site_visit", "passed": True}
    ).json()
    assert [c["kind"] for c in checked["checks"]] == ["site_visit"]
    undone = desk.call(
        "POST", f"{path}/checks", {"version": 1, "kind": "site_visit", "passed": False}
    ).json()
    assert undone["checks"] == []
    desk.call("POST", f"{path}/checks", {"version": 1, "kind": "owner_permission", "passed": True})

    for kind in ("site_visit", "photos_on_site"):
        desk.call("POST", f"{path}/checks", {"version": 1, "kind": kind, "passed": True})
    decision = {"version": undone["version"], "decision": "approved"}
    assert desk.call("POST", f"{path}/decision", decision).status_code == 204
    assert desk.get(f"/v1/listings/{waiting.public_id}").status_code == 200
    listed = desk.get("/v1/staff/places").json()
    assert listed["places"] == []
    assert listed["decided"][0]["decision"] == "approved"
    assert listed["decided"][0]["place"]["block"] == waiting.block
    again = desk.call("POST", f"{path}/decision", decision)
    assert again.json()["code"] == "ALREADY_DECIDED"


def test_sending_back_needs_a_reason_and_the_photo_is_added_by_staff(
    desk: Api, make_listing: Any
) -> None:
    waiting = make_listing(review="in_review", submitted_at=timezone.now())
    path = f"/v1/staff/places/{waiting.public_id}"
    added = desk.client.post(
        f"{path}/photos?kind=common",
        data=(DATA / "kitchen.jpg").read_bytes(),
        content_type="image/jpeg",
        headers={
            "X-CSRFToken": desk.client.cookies["csrftoken"].value,
            "Idempotency-Key": "visit-photo-1",
        },
    )
    assert added.status_code == 201, added.json()
    assert len(added.json()["photos"]) == 2
    decision = {"version": added.json()["version"], "decision": "sent_back"}
    assert desk.call("POST", f"{path}/decision", decision).status_code == 400
    back = desk.call("POST", f"{path}/decision", {**decision, "reason": "cost", "note": "Gas?"})
    assert back.status_code == 204


def test_the_desk_is_closed_to_everyone_else(api: Api, make_listing: Any) -> None:
    waiting = make_listing(review="in_review")
    api.sign_in()
    path = f"/v1/staff/places/{waiting.public_id}"
    assert api.get("/v1/staff/places").status_code == 403
    for action, body in (
        ("decision", {"version": 1, "decision": "approved"}),
        ("checks", {"kind": "phone", "passed": True}),
    ):
        assert api.call("POST", f"{path}/{action}", body).status_code == 403
