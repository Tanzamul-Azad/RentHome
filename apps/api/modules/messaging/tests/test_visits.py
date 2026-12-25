from datetime import datetime, timedelta
from typing import Any

import pytest
from django.core import mail
from django.utils import timezone

from conftest import Api

from .test_messages import owner, place, renter, signed_in  # noqa: F401  (fixtures)

pytestmark = pytest.mark.django_db


def at(days: int = 2, hour: int = 16) -> datetime:
    local = timezone.localtime() + timedelta(days=days)
    return local.replace(hour=hour, minute=0, second=0, microsecond=0)


def ask(api: Api, place: str, when: datetime) -> Any:  # noqa: F811
    return api.call("POST", f"/v1/listings/{place}/visits", {"at": when.isoformat()})


def answer(api: Api, thread: dict[str, Any], state: str, which: int = 0) -> Any:
    message = [m for m in thread["messages"] if m["visit"] and not m["visit"]["answer"]][which]
    path = f"/v1/me/messages/{thread['id']}/visits/{message['id']}"
    return api.call("POST", path, {"state": state})


def test_rental_blocks_new_visits_but_keeps_cancellation(
    renter: Api,  # noqa: F811
    owner: Api,  # noqa: F811
    place: str,  # noqa: F811
) -> None:
    from modules.inventory import services as inventory
    from modules.inventory.models import Listing

    thread = ask(renter, place, at()).json()
    Listing.objects.filter(public_id=place).update(availability="rented")
    inventory.listing_changed(place)
    assert answer(owner, thread, "agreed").status_code == 404
    assert ask(renter, place, at(3)).status_code == 404
    assert answer(renter, thread, "cancelled").status_code == 200


def states(thread: dict[str, Any]) -> list[str]:
    return [m["visit"]["state"] for m in thread["messages"] if m["visit"]]


def test_a_visit_is_asked_for_agreed_and_cancelled(renter: Api, owner: Api, place: str) -> None:  # noqa: F811
    when = at()
    asked = ask(renter, place, when)
    assert asked.status_code == 201, asked.json()
    thread = asked.json()
    visit = thread["messages"][0]["visit"]
    assert datetime.fromisoformat(visit["at"]) == when
    assert (visit["state"], visit["answer"]) == ("asked", False)
    # The person who asked cannot agree for the other.
    assert answer(renter, thread, "agreed").status_code == 403
    agreed = answer(owner, thread, "agreed")
    assert states(agreed.json()) == ["agreed", "agreed"]
    # The answer is a message: the renter has something new to read.
    assert renter.get("/v1/me/messages/unread").json()["conversations"] == 1
    assert answer(owner, thread, "declined").json()["code"] == "ALREADY_DECIDED"
    cancelled = answer(renter, thread, "cancelled").json()
    assert states(cancelled) == ["cancelled", "agreed", "cancelled"]


def test_another_time_takes_the_place_of_the_first(renter: Api, owner: Api, place: str) -> None:  # noqa: F811
    thread = ask(renter, place, at()).json()
    path = f"/v1/me/messages/{thread['id']}/visits"
    changed = owner.call("POST", path, {"at": at(days=3).isoformat()}).json()
    assert states(changed) == ["changed", "asked"]
    assert answer(owner, changed, "agreed", 0).status_code == 409
    assert states(answer(renter, changed, "agreed", 1).json()) == ["changed", "agreed", "agreed"]


@pytest.mark.parametrize("when", [at(days=-1), at(days=40), at(hour=22), at(hour=5)])
def test_visits_are_soon_and_in_daylight(renter: Api, place: str, when: datetime) -> None:  # noqa: F811
    refused = ask(renter, place, when)
    assert (refused.status_code, refused.json()["code"]) == (400, "VISIT_TIME")


def test_a_stranger_cannot_answer_a_visit(renter: Api, place: str) -> None:  # noqa: F811
    thread = ask(renter, place, at()).json()
    assert answer(signed_in("01712345679", "Sumi"), thread, "agreed").status_code == 404


def test_the_reader_sees_when_the_other_last_looked(renter: Api, owner: Api, place: str) -> None:  # noqa: F811
    thread = ask(renter, place, at()).json()
    assert thread["seenAt"] is None
    owner.call("POST", f"/v1/me/messages/{thread['id']}/read")
    assert renter.get(f"/v1/me/messages/{thread['id']}").json()["seenAt"]
    assert mail.outbox == []  # Neither gave an email address.
