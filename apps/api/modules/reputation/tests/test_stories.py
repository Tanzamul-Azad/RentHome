"""Stories: written by the person, read by staff, then shown with a first name only."""

from typing import Any

import pytest
from django.test import Client
from django.utils import timezone

from conftest import Api, person, staff
from modules.identity import services as identity
from modules.identity.models import Account
from modules.reputation import services
from modules.reputation.models import Status, Story

pytestmark = pytest.mark.django_db

BODY = {
    "role": "renter",
    "text": "I knew the whole monthly cost before I went to see it.",
    "area": "rampura",
}


def publish(story: Story) -> None:
    services.decide(story.pk, Status.PUBLISHED, story.written_at, "u-staff", timezone.now())


def shown(api: Api) -> list[dict[str, Any]]:
    stories: list[dict[str, Any]] = api.get("/v1/stories").json()["stories"]
    return stories


def written(api: Api, **changes: Any) -> Any:
    return api.call("POST", "/v1/me/story", {**BODY, **changes})


def test_a_story_is_shown_only_after_staff_read_it(api: Api, admin_client: Client) -> None:
    account = api.sign_in()["user"]["id"]
    answer = written(api)
    assert answer.status_code == 200
    assert answer.json() == {"story": {**BODY, "status": "waiting"}}
    assert shown(api) == []

    story = Story.objects.get(account=account)
    page = "/admin/reputation/story/"
    chosen = {"action": "show_in_public", "_selected_action": [story.pk]}
    assert admin_client.post(page, chosen).status_code == 302
    Account.objects.filter(public_id=account).update(first_name="Nila", last_name="Rahman")
    assert shown(api) == [
        {
            "id": story.pk,
            "firstName": {"bn": "Nila", "en": "Nila"},
            "role": "renter",
            "text": BODY["text"],
            "language": "en",
            "area": "rampura",
            "sample": False,
        }
    ]


def test_new_words_are_read_again_and_the_same_words_are_not(api: Api) -> None:
    api.sign_in()
    written(api)
    publish(Story.objects.get())
    assert written(api).json()["story"]["status"] == "published"
    changed = written(api, text="The second place I saw is where I live now.")
    assert changed.json()["story"]["status"] == "waiting"
    assert Story.objects.count() == 1


@pytest.mark.parametrize(
    ("changes", "field"),
    [({"text": "Good"}, "text"), ({"area": "atlantis"}, "area"), ({"role": "staff"}, "role")],
)
def test_what_a_story_needs(api: Api, changes: dict[str, str], field: str) -> None:
    api.sign_in()
    refused = written(api, **changes)
    assert refused.status_code == 400
    assert [error["field"] for error in refused.json()["errors"]] == [field]


def test_only_a_signed_in_person_writes_one(api: Api) -> None:
    assert written(api).status_code in (401, 403)
    assert not Story.objects.exists()


def test_samples_give_way_to_the_first_real_story(api: Api) -> None:
    now = timezone.now()
    person("u-sample-a", "Nadia")
    sample = {"account": "u-sample-a", "language": "en", **BODY}
    services.load_sample(sample, now)
    services.load_sample(sample, now)
    assert [(story["firstName"]["en"], story["sample"]) for story in shown(api)] == [
        ("Nadia", True)
    ]

    real = person("u-real", "Arif")
    services.write(real, "owner", "Let my room in four days.", "", "en", now)
    publish(Story.objects.get(account=real))
    assert [story["firstName"]["en"] for story in shown(api)] == ["Arif"]

    identity.set_suspended(real, True, "staff", now)
    assert shown(api) == []


def test_it_goes_when_taken_back_or_when_the_account_goes(api: Api) -> None:
    api.sign_in()
    assert api.get("/v1/me/story").json() == {"story": None}
    written(api)
    assert api.call("DELETE", "/v1/me/story").status_code == 204
    assert not Story.objects.exists()
    written(api)
    assert api.call("DELETE", "/v1/me").status_code == 204
    assert not Story.objects.exists()


def test_staff_read_a_story_in_the_console_and_reworded_ones_again(api: Api) -> None:
    api.sign_in()
    written(api)
    Account.objects.filter(phone="01812345678").update(first_name="Nila")
    reader = Api()
    staff(reader, "Support")
    [seen] = reader.get("/v1/staff/stories").json()["stories"]
    path = f"/v1/staff/stories/{seen['id']}/decision"
    written(api, text="The second place I saw is where I live now.")
    old = {"status": "published", "writtenAt": seen["writtenAt"]}
    assert reader.call("POST", path, old).json()["code"] == "VERSION_CONFLICT"
    [seen] = reader.get("/v1/staff/stories").json()["stories"]
    now = {"status": "published", "writtenAt": seen["writtenAt"]}
    assert reader.call("POST", path, now).status_code == 204
    assert [story["id"] for story in shown(api)] == [seen["id"]]
    assert reader.get("/v1/staff/stories").json()["waiting"] == 0
    down = {"status": "declined", "writtenAt": seen["writtenAt"]}
    assert reader.call("POST", path, down).status_code == 204
    assert shown(api) == []
