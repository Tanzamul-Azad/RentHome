from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from django.core.files.storage import default_storage
from django.utils import timezone

from conftest import Api, person
from modules.inventory import photos
from modules.inventory import services as inventory
from modules.inventory.jpeg import PhotoError, clean, strip_metadata
from modules.inventory.models import Listing

DATA = Path(__file__).parent / "data"
ROOM = (DATA / "room-with-gps.jpg").read_bytes()
KITCHEN = (DATA / "kitchen.jpg").read_bytes()


def upload(api: Api, place: str, data: bytes, kind: str = "room", key: str = "") -> Any:
    token = api.client.cookies["csrftoken"].value
    return api.client.post(
        f"/v1/me/places/{place}/photos?kind={kind}",
        data=data,
        content_type="image/jpeg",
        headers={"X-CSRFToken": token, "Idempotency-Key": key or f"photo-{hash(data) & 0xFFFFFF}"},
    )


def test_position_device_and_comments_are_removed() -> None:
    private = (b"Exif", b"SyntheticCam", b"house 12")
    assert all(words in ROOM for words in private)
    # A motion photo carries a second file, with its own position, after the picture.
    stored, width, height = strip_metadata(ROOM + b"second file with Exif GPS")
    assert (width, height) == (640, 480)
    assert not any(words in stored for words in (*private, b"GPS"))
    assert stored.endswith(b"\xff\xd9")
    # The pixels are the same: cleaning a clean photo changes nothing.
    assert strip_metadata(stored)[0] == stored


@pytest.mark.parametrize(
    "data",
    [
        b"",
        b"<svg onload=alert(1)>",
        b"\x89PNG\r\n\x1a\n" + bytes(100),
        ROOM[:4000],
        ROOM[:2] + bytes(500),
        (DATA / "too-small.jpg").read_bytes(),
    ],
    ids=["empty", "svg", "png", "cut off", "damaged", "too small"],
)
def test_anything_but_a_whole_photo_is_refused(data: bytes) -> None:
    with pytest.raises(PhotoError):
        clean(data)


def test_a_lister_adds_orders_and_removes_photos(api: Api) -> None:
    api.sign_in()
    place = api.call("POST", "/v1/me/places", {}).json()["id"]
    first = upload(api, place, ROOM)
    assert first.status_code == 201, first.json()
    both = upload(api, place, KITCHEN, "common").json()
    room, kitchen = both["photos"]
    assert (room["kind"], kitchen["kind"]) == ("room", "common")
    assert room["url"].startswith("/media/listings/")
    name = room["url"].removeprefix("/media/")
    assert b"Exif" not in default_storage.open(name).read()

    path = f"/v1/me/places/{place}/photos"
    covered = api.call("POST", f"{path}/{kitchen['id']}/cover").json()
    assert [p["id"] for p in covered["photos"]] == [kitchen["id"], room["id"]]
    left = api.call("DELETE", f"{path}/{room['id']}").json()
    assert [p["id"] for p in left["photos"]] == [kitchen["id"]]
    assert api.call("DELETE", f"{path}/{room['id']}").status_code == 404


def test_the_same_photo_twice_and_bad_files_are_refused(api: Api) -> None:
    api.sign_in()
    place = api.call("POST", "/v1/me/places", {}).json()["id"]
    upload(api, place, ROOM)
    assert upload(api, place, ROOM, key="another-key").json()["code"] == "PHOTO_DUPLICATE"
    assert upload(api, place, b"not a photo").json()["code"] == "PHOTO_INVALID"
    assert upload(api, place, bytes(6 * 1024 * 1024)).json()["code"] == "PHOTO_INVALID"
    assert upload(api, place, KITCHEN, kind="selfie").status_code == 400


def test_photos_are_locked_and_private_to_their_lister(api: Api, make_listing: Any) -> None:
    session = api.sign_in()
    approved = make_listing(lister=session["user"]["id"])
    assert upload(api, approved.public_id, ROOM).json()["code"] == "LISTING_LOCKED"
    assert upload(api, make_listing().public_id, KITCHEN).status_code == 404


def test_a_photo_copied_from_another_listing_is_found(make_listing: Any) -> None:
    original, copy, other = (make_listing(photos=0) for _ in range(3))
    photos.add(original, ROOM, "room")
    # Resized, brightened and saved again, as a copied photo usually is.
    photos.add(copy, (DATA / "room-copied.jpg").read_bytes(), "room")
    photos.add(other, KITCHEN, "common")
    assert photos.reused_in(copy) == [original.public_id]
    assert photos.reused_in(other) == []


def test_unused_files_are_swept_after_a_day(make_listing: Any) -> None:
    listing = make_listing(photos=0)
    kept = photos.add(listing, ROOM, "room")
    dropped = photos.add(listing, KITCHEN, "room")
    dropped.delete()
    # Uploads by earlier tests share the in-memory storage; only this test's file is counted.
    used = kept.url.removeprefix("/media/listings/")
    unused = dropped.url.removeprefix("/media/listings/")
    now = timezone.now()
    photos.sweep(now)
    assert unused in default_storage.listdir("listings")[1]
    photos.sweep(now + timedelta(days=2))
    assert default_storage.listdir("listings")[1] == [used]


def test_a_reviewed_place_reaches_search_or_comes_back_with_a_reason(api: Api) -> None:
    from .test_lister import READY

    api.sign_in()
    place = api.call("POST", "/v1/me/places", {**READY, "options": ["water", "guests"]}).json()
    path = f"/v1/me/places/{place['id']}"
    version = upload(api, place["id"], ROOM).json()["version"]
    sent = api.call("POST", f"{path}/submit", {"version": version}).json()
    # Sending it says it is vacant today.
    assert sent["confirmedAt"] is not None
    staff = person("u-reviewer", "Sadia")
    now = timezone.now()

    inventory.decide_review(
        place["id"],
        sent["version"],
        inventory.Verdict(False, staff, now, reason="photos", note="Add one of the kitchen."),
    )
    back = api.get(path).json()
    assert back["review"] == "rejected"
    assert back["sentBack"]["reason"] == "photos"
    assert back["sentBack"]["note"] == "Add one of the kitchen."

    version = upload(api, place["id"], KITCHEN, "common").json()["version"]
    # The reason stays in view while the lister fixes it, and goes once it is sent again.
    assert api.get(path).json()["sentBack"] is not None
    again = api.call("PATCH", path, {"version": version, "rent": 4800}).json()
    resent = api.call("POST", f"{path}/submit", {"version": again["version"]}).json()
    assert resent["sentBack"] is None
    from modules.verification import services as verification

    verification.replace_checks(
        place["id"], [(kind, now) for kind in ("owner_permission", "site_visit", "photos_on_site")]
    )
    inventory.decide_review(place["id"], resent["version"], inventory.Verdict(True, staff, now))
    assert [d["decision"] for d in inventory.review_decisions(5)] == ["approved", "sent_back"]

    assert api.get(path).json()["review"] == "approved"


def test_nobody_reviews_their_own_place_or_approves_without_photos(
    api: Api, make_listing: Any
) -> None:
    from common.problems import ApiProblem

    listing: Listing = make_listing(photos=0, review="in_review")
    now = timezone.now()
    with pytest.raises(ApiProblem, match="OWN_LISTING"):
        inventory.decide_review(listing.public_id, 1, inventory.Verdict(True, listing.lister, now))
    with pytest.raises(ApiProblem, match="PHOTOS_NEEDED"):
        inventory.decide_review(listing.public_id, 1, inventory.Verdict(True, "u-reviewer", now))
    with pytest.raises(ApiProblem, match="VERSION_CONFLICT"):
        inventory.decide_review(listing.public_id, 9, inventory.Verdict(True, "u-reviewer", now))


def test_deleting_the_account_removes_its_places_and_photos(api: Api) -> None:
    api.sign_in()
    place = api.call("POST", "/v1/me/places", {}).json()["id"]
    upload(api, place, ROOM)
    assert api.call("DELETE", "/v1/me").status_code == 204
    assert not Listing.objects.filter(public_id=place).exists()
