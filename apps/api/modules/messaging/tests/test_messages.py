from datetime import timedelta
from typing import Any

import pytest
from django.core import mail
from django.utils import timezone

from conftest import Api, person
from modules.identity import services as identity
from modules.identity.models import Account
from modules.messaging import services as messaging
from modules.messaging.models import Conversation, Message, Reveal

pytestmark = pytest.mark.django_db(transaction=True)


def test_inbox_has_a_bounded_query_count(
    make_listing: Any, django_assert_max_num_queries: Any
) -> None:
    listing = make_listing()
    now = timezone.now()
    Conversation.objects.bulk_create(
        [
            Conversation(
                listing=listing.public_id,
                renter=f"r-{i}",
                lister=listing.lister,
                last_at=now,
                created_at=now,
            )
            for i in range(201)
        ]
    )
    with django_assert_max_num_queries(8):
        assert len(messaging.inbox(listing.lister, now)) == 50
    assert len(messaging.inbox(listing.lister, now, 200)) == 1


def test_protective_advice_is_not_a_payment_request() -> None:
    from modules.messaging.signals import warnings

    for text in (
        "Do not share your OTP.",
        "ওটিপি কাউকে বলবেন না।",
        "Never send an advance before seeing the room.",
    ):
        assert warnings(text) == []
    assert warnings("Do not share your OTP. Send money now.")


PROFILE = {
    "firstName": "Nadia",
    "lastName": "Test",
    "intent": "find",
    "gender": "unsaid",
    "adult": True,
    "terms": True,
    "occupation": None,
    "institution": None,
}
RENTER, LISTER = "01812345678", "01912345678"


def signed_in(phone: str, name: str = "Nadia") -> Api:
    api = Api()
    api.sign_in(phone)
    saved = api.call("POST", "/v1/me/profile", {**PROFILE, "firstName": name})
    assert saved.status_code == 200, saved.json()
    return api


@pytest.fixture
def renter(api: Api) -> Api:
    return signed_in(RENTER)


@pytest.fixture
def owner(api: Api) -> Api:
    return signed_in(LISTER, "Karim")


def account(api: Api) -> str:
    public_id: str = api.get("/v1/auth/session").json()["user"]["id"]
    return public_id


@pytest.fixture
def place(owner: Api, make_listing: Any) -> str:
    listing = make_listing(
        lister=account(owner), contact_reveal=True, contact_whatsapp=True, contact_hours="after 6"
    )
    public_id: str = listing.public_id
    return public_id


def write(api: Api, place: str, text: str = "Is it still vacant?") -> Any:
    return api.call("POST", f"/v1/listings/{place}/messages", {"text": text})


def test_a_renter_and_a_lister_talk_about_a_place(renter: Api, owner: Api, place: str) -> None:
    started = write(renter, place)
    assert started.status_code == 201, started.json()
    thread = started.json()
    assert thread["role"] == "renter"
    assert thread["with"]["firstName"]["en"] == "Karim"
    # A second message continues the same conversation.
    assert write(renter, place, "Can I visit on Friday?").json()["id"] == thread["id"]

    (seen,) = owner.get("/v1/me/messages").json()["conversations"]
    assert (seen["role"], seen["unread"], seen["with"]["firstName"]["en"]) == ("lister", 2, "Nadia")
    path = f"/v1/me/messages/{thread['id']}"
    assert owner.get("/v1/me/messages/unread").json() == {"conversations": 1}
    assert owner.call("POST", f"{path}/read").status_code == 204
    assert owner.get("/v1/me/messages/unread").json() == {"conversations": 0}
    assert owner.get(path).json()["unread"] == 0

    answered = owner.call("POST", f"{path}/reply", {"text": "Yes, come at 5."}).json()
    assert [m["mine"] for m in answered["messages"]] == [False, False, True]
    assert renter.get(path).json()["unread"] == 1


def test_messages_are_private_to_the_two_people(renter: Api, place: str) -> None:
    thread = write(renter, place).json()["id"]
    stranger = signed_in("01712345678", "Rafi")
    path = f"/v1/me/messages/{thread}"
    assert stranger.get(path).status_code == 404
    assert stranger.call("POST", f"{path}/reply", {"text": "Hi"}).status_code == 404
    assert stranger.call("POST", f"{path}/block", {"blocked": True}).status_code == 404
    assert Api().get(path).status_code in (401, 403)


def test_a_warning_reaches_the_reader_and_not_the_sender(
    renter: Api, owner: Api, place: str
) -> None:
    thread = write(renter, place).json()["id"]
    path = f"/v1/me/messages/{thread}"
    sent = owner.call("POST", f"{path}/reply", {"text": "Send 1000 taka on bKash first"}).json()
    assert sent["messages"][-1]["warnings"] == []
    assert renter.get(path).json()["messages"][-1]["warnings"] == ["advance"]


def test_a_blocked_conversation_stays_closed_until_its_blocker_opens_it(
    renter: Api, owner: Api, place: str
) -> None:
    thread = write(renter, place).json()["id"]
    path = f"/v1/me/messages/{thread}"
    assert renter.call("POST", f"{path}/block", {"blocked": True}).json()["blocked"] == "you"
    assert owner.get(path).json()["blocked"] == "them"
    assert owner.call("POST", f"{path}/reply", {"text": "Hello?"}).json()["code"] == "BLOCKED"
    assert owner.call("POST", f"{path}/block", {"blocked": False}).json()["code"] == "BLOCKED"
    assert renter.call("POST", f"{path}/block", {"blocked": False}).json()["blocked"] is None
    assert owner.call("POST", f"{path}/reply", {"text": "Hello"}).status_code == 201


def test_the_number_is_shown_only_when_asked_for_and_allowed(
    renter: Api, owner: Api, place: str, make_listing: Any
) -> None:
    detail = renter.get(f"/v1/listings/{place}")
    assert LISTER[1:] not in detail.content.decode()
    assert LISTER[1:] not in write(renter, place).content.decode()

    shown = renter.call("POST", f"/v1/listings/{place}/number")
    assert shown.json() == {"phone": LISTER, "whatsapp": True, "hours": "after 6"}
    assert shown["Cache-Control"] == "no-store"
    assert Reveal.objects.filter(listing=place, renter=account(renter)).count() == 1

    private = make_listing(lister=account(owner), contact_reveal=False)
    refused = renter.call("POST", f"/v1/listings/{private.public_id}/number")
    assert refused.json()["code"] == "NO_NUMBER"
    assert Api().call("POST", f"/v1/listings/{place}/number").status_code in (401, 403)
    assert owner.call("POST", f"/v1/listings/{place}/number").json()["code"] == "OWN_LISTING"


def test_numbers_and_new_conversations_have_daily_limits(
    renter: Api, owner: Api, make_listing: Any, settings: Any
) -> None:
    settings.REVEALS_PER_DAY = settings.NEW_CONVERSATIONS_PER_DAY = 1
    lister = account(owner)
    first, second = (make_listing(lister=lister, contact_reveal=True).public_id for _ in range(2))
    for _ in range(2):  # the same number again costs nothing
        assert renter.call("POST", f"/v1/listings/{first}/number").status_code == 200
    limited = renter.call("POST", f"/v1/listings/{second}/number")
    assert (limited.status_code, limited.json()["code"]) == (429, "REVEAL_LIMIT")
    assert write(renter, first).status_code == 201
    assert write(renter, first, "One more thing").status_code == 201
    assert write(renter, second).status_code == 429


def test_only_shown_places_and_named_people_can_start(
    api: Api, renter: Api, owner: Api, place: str, make_listing: Any
) -> None:
    rented = make_listing(lister=account(owner), availability="rented")
    assert write(renter, rented.public_id).status_code == 404
    assert write(renter, "nowhere").status_code == 404
    assert write(renter, place, "   ").status_code == 400
    assert write(owner, place).json()["code"] == "OWN_LISTING"
    api.sign_in("01612345678")  # signed in, but no name yet
    assert write(api, place).json()["code"] == "PROFILE_NEEDED"


def test_one_email_per_unread_stretch_and_never_the_words(
    renter: Api, owner: Api, place: str
) -> None:
    lister = Account.objects.get(public_id=account(owner))
    lister.user.email = "karim@example.com"
    lister.user.save()
    path = f"/v1/me/messages/{write(renter, place, 'My secret question').json()['id']}"
    write(renter, place, "Another one")
    assert len(mail.outbox) == 1
    assert "secret" not in mail.outbox[0].body
    owner.call("POST", f"{path}/read")
    write(renter, place, "And a third")
    assert len(mail.outbox) == 2


def test_deleting_an_account_removes_its_words_and_name(
    renter: Api, owner: Api, place: str
) -> None:
    path = f"/v1/me/messages/{write(renter, place).json()['id']}"
    owner.call("POST", f"{path}/reply", {"text": "Yes"})
    renter.call("POST", f"/v1/listings/{place}/number")
    assert renter.call("DELETE", "/v1/me").status_code == 204
    left = owner.get(path).json()
    assert left["with"] is None
    assert [m["text"] for m in left["messages"]] == ["Yes"]
    assert owner.call("POST", f"{path}/reply", {"text": "?"}).json()["code"] == "ACCOUNT_GONE"
    assert not Reveal.objects.exists()


def test_reply_time_is_measured_from_real_answers(db: None) -> None:
    now = timezone.now()
    quick, new = person("u-quick", "Quick"), person("u-new", "New")

    def talk(lister: str, renter: str, asked_hours_ago: float, waited: float | None) -> None:
        asked = now - timedelta(hours=asked_hours_ago)
        conversation = Conversation.objects.create(
            listing="t-1", renter=renter, lister=lister, created_at=asked, last_at=asked
        )
        Message.objects.create(conversation=conversation, sender=renter, text="?", sent_at=asked)
        if waited is not None:
            Message.objects.create(
                conversation=conversation,
                sender=lister,
                text="Yes",
                sent_at=asked + timedelta(hours=waited),
            )

    talk(quick, "u-a", 100, 1)
    talk(quick, "u-b", 90, 1.5)
    talk(quick, "u-c", 80, None)
    talk(new, "u-d", 5, 0.5)
    messaging.measure_reply_times(now)
    found = identity.lister(quick)
    assert found is not None
    # The open question is not a third reply.
    assert found.replies_within_hours is None
    identity.set_reply_time(quick, 2)
    messaging.measure_reply_times(now + timedelta(days=91))
    expired = identity.lister(quick)
    assert expired is not None
    assert expired.replies_within_hours is None
    unknown = identity.lister(new)
    assert unknown is not None
    assert unknown.replies_within_hours is None
    assert messaging.qualified_connections(now - timedelta(days=7)) == (3, 4)
