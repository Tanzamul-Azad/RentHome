from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from conftest import Api, MakeListing
from modules.ai import rules
from modules.ai.reply import Ask, Turn
from modules.ai.topics import page_asked, topic_of

pytestmark = pytest.mark.django_db


def test_removals_keep_other_constraints() -> None:
    before = "type=room&max=6000&has=wifi,lift"
    assert rules.merged(before, [], "remove wifi") == {"type": "room", "max": "6000", "has": "lift"}
    assert rules.merged(before, [], "বাজেট বাদ") == {"type": "room", "has": "lift,wifi"}


def ask(text: str, **fields: Any) -> Ask:
    return Ask(turns=(Turn("person", text),), lang="en", **fields)


@pytest.mark.parametrize(
    ("text", "topic"),
    [
        ("hello", "hello"),
        ("আসসালামু আলাইকুম", "hello"),
        ("dhonnobad", "thanks"),
        ("what can you do?", "abilities"),
        ("Do you take any fee?", "fees"),
        ("apnara ki taka nen", "fees"),
        ("দালাল লাগবে?", "fees"),
        ("অগ্রিম কত দিতে হয়?", "advance"),
        ("bikash e advance pathate boleche, dibo?", "scam"),
        ("is this a scam?", "scam"),
        ("বিকাশে অগ্রিম চাইছে", "scam"),
        ("ভাড়া দেওয়ার আগে কি দেখতে পারব?", "visit"),
        ("do i need nid", "papers"),
        ("payment kivabe korbo", "fees"),
        ("site ta bangla te kivabe dekhbo", "language"),
        ("ami ovijog korte chai", "report"),
        ("what does verified mean", "checks"),
        ("আমার ফোন নম্বর কে দেখতে পায়?", "number"),
        ("why no exact address", "address"),
        ("How do I list my place", "post"),
        ("বাসা ভাড়া দিতে চাই", "post"),
        ("amar tolet kivabe dibo", "post"),
        ("code ashe na", "signin"),
        ("কোড আসেনি", "signin"),
        ("how to delete my account", "erase"),
        ("এই সাইট কাজ করছে না", "broken"),
        ("is there an app to install", "phone_app"),
        ("ami manusher sathe kotha bolte chai", "person"),
        ("how do alerts work", "alerts"),
        ("do you cover outside dhaka", "areas"),
        ("room in rampura", None),
        ("মেয়েদের সিট ৫ হাজারের মধ্যে", None),
    ],
)
def test_questions_find_their_topic(text: str, topic: str | None) -> None:
    assert topic_of(text) == topic


@pytest.mark.parametrize(
    ("text", "page"),
    [
        ("open my messages", "messages"),
        ("সেভ করা বাসা দেখাও", "saved"),
        ("amar basa dekhao", "host"),
        ("take me to my account", "account"),
        ("show rooms in Banani", None),
    ],
)
def test_a_page_is_opened_only_when_asked_for(text: str, page: str | None) -> None:
    assert page_asked(text) == page


def test_a_conversation_narrows_one_search(make_listing: MakeListing) -> None:
    make_listing(public_id="dear", category="room", rent=9000)
    make_listing(public_id="fits", category="room", rent=4000, features=["wifi"])
    make_listing(public_id="seat", category="seat")
    now = timezone.now()

    first = rules.answer(ask("room in rampura"), now)
    assert first.search is not None
    assert (first.search.params, first.search.total) == ("type=room&area=rampura", 2)
    second = rules.answer(ask("under 6000", params=first.search.params), now)
    assert second.search is not None
    assert second.search.params == "type=room&area=rampura&max=6000"
    assert [card["id"] for card in second.places] == ["fits"]
    # Mentioning the bills does not turn a search into a question about them.
    bills = rules.answer(ask("hi, room in rampura, bills included"), now)
    assert bills.search is not None
    assert rules.answer(ask("show me all", params="max=6000"), now).search is not None
    # A new kind of place in a new area starts again.
    third = rules.answer(ask("flat in uttara", params=second.search.params), now)
    assert third.search is not None
    assert (third.search.params, third.search.total) == ("type=flat&area=uttara", 0)
    assert third.offer_alert


def test_it_can_point_at_a_home(make_listing: MakeListing) -> None:
    make_listing(public_id="a")
    make_listing(public_id="b")
    now = timezone.now()
    cheap = rules.answer(ask("Cheapest first", params="type=room", shown=("a", "b")), now)
    assert cheap.search is not None
    assert cheap.search.params == "type=room&sort=price"
    second = rules.answer(ask("tell me about the second one", shown=("a", "b")), now)
    assert (second.topic, [card["id"] for card in second.places]) == ("place", ["b"])
    # On a home's page, "how much advance" is about that home.
    for question in ("how much advance?", "How much advance does this one need?"):
        here = rules.answer(ask(question, listing="a"), now)
        assert (here.topic, [card["id"] for card in here.places]) == ("advance", ["a"])
    assert rules.answer(ask("what about this one", listing="gone"), now).topic == "gone"


def test_asking_to_be_told_offers_an_alert_for_that_search(make_listing: MakeListing) -> None:
    reply = rules.answer(ask("tell me when a room in uttara under 8000 is free"), timezone.now())
    assert reply.topic == "alerts"
    assert reply.offer_alert
    assert reply.search is not None
    assert reply.search.params == "type=room&area=uttara&max=8000"


def test_the_usual_cost_needs_enough_homes(make_listing: MakeListing, settings: Any) -> None:
    settings.RENT_GUIDE_MIN = 3
    now = timezone.now()
    assert rules.answer(ask("rampura te room er vara sadharonoto koto"), now).guide is None
    for rent in (4000, 5000, 6000):
        make_listing(category="room", rent=rent)
    for question in (
        "rampura te room er vara sadharonoto koto",
        "What does a room in Rampura usually cost?",
        "রামপুরায় একটা রুমের ভাড়া সাধারণত কত?",
    ):
        guide = rules.answer(ask(question), now).guide
        assert guide is not None
        assert (guide["type"], guide["area"], guide["count"]) == ("room", "rampura", 3)


def test_the_endpoint_answers_without_a_model(api: Api, make_listing: MakeListing) -> None:
    make_listing(public_id="r", category="room", confirmed_at=timezone.now() - timedelta(hours=2))
    assert api.get("/v1/assistant").json() == {"model": False}
    turns = [{"who": "person", "text": "room in rampura"}]
    body = api.call("POST", "/v1/assistant", {"turns": turns}).json()
    assert body["search"] == {"params": "type=room&area=rampura", "total": 1, "unused": []}
    assert body["places"][0]["id"] == "r"
    assert body["text"] is None

    last = [*turns, {"who": "assistant", "text": "One room."}]
    assert api.call("POST", "/v1/assistant", {"turns": last}).status_code == 400
    long = [{"who": "person", "text": "x" * 301}]
    assert api.call("POST", "/v1/assistant", {"turns": long}).status_code == 400
