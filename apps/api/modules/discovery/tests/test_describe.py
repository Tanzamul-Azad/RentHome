"""Golden sentences: the way people here really describe a place."""

from datetime import date

import pytest
from django.test import Client

from modules.discovery.describe import understand
from modules.geo import services as geo

pytestmark = pytest.mark.django_db
TODAY = date(2026, 12, 24)


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        (
            "rampurate 5000 er moddhe meyeder seat, wifi soho",
            {"type": "seat", "area": "rampura", "max": "5000", "women": "1", "has": "wifi"},
        ),
        (
            "রামপুরায় ৫ হাজারের মধ্যে মেয়েদের সিট, ওয়াইফাই সহ",
            {"type": "seat", "area": "rampura", "max": "5000", "women": "1", "has": "wifi"},
        ),
        (
            "single room near EWU under 8k from January",
            {"type": "room", "near": "ewu", "max": "8000", "by": "2027-01-01"},
        ),
        ("bonosree te cheleder mess, khabar soho", {
            "type": "mess", "area": "banasree", "men": "1", "has": "meals"}),
        ("বনশ্রীতে ২ রুমের বাসা চাই ২০,০০০ টাকার মধ্যে", {
            "type": "flat", "area": "banasree", "max": "20000"}),
        ("3 bed flat in Aftabnagar with lift and gas", {
            "type": "flat", "area": "aftabnagar", "has": "gas_line,lift"}),
        ("brac uni er kache room 6-7 hajar", {"type": "room", "near": "bracu", "max": "7000"}),
        ("৪ থেকে ৬ হাজারে মেসের সিট", {"type": "seat", "max": "6000"}),
        ("East Rampura seat 4500", {"type": "seat", "area": "rampura", "max": "4500"}),
        ("sosta room gulshan 1 er kache", {"type": "room", "near": "gulshan1", "sort": "price"}),
        ("মতিঝিলের কাছে রুম, লিফট লাগবে না", {"type": "room", "near": "motijheel"}),
        ("farmgate e meyeder hostel", {"type": "mess", "area": "farmgate", "women": "1"}),
        ("mirpur 10 e room 6000 er moddhe", {"type": "room", "area": "mirpur", "max": "6000"}),
        ("মিরপুর ১০ এর কাছে সিট", {"type": "seat", "near": "mirpur10"}),
        ("boshundhora te NSU er pashe seat", {
            "type": "seat", "area": "bashundhara", "near": "nsu"}),
        ("Mohammedpur flat 20k", {"type": "flat", "area": "mohammadpur", "max": "20000"}),
        ("পুরান ঢাকায় মেস", {"type": "mess", "area": "old-dhaka"}),
        ("room without gas", {"type": "room"}),
        ("boys or girls seat", {"type": "seat"}),
        ("flat from next month", {"type": "flat", "by": "2027-01-01"}),
        ("ঢাকা বিশ্ববিদ্যালয়ের কাছে সিট, আগামী মাস থেকে", {
            "type": "seat", "near": "du", "by": "2027-01-01"}),
        ("room now", {"type": "room", "by": "2026-12-24"}),
        ("1 room",{"type":"room"}),
        ("1 bed in hostel",{"type":"seat"}),
        ("১ রুম চাই",{"type":"room"}),
        ("seat or room",{"type":"room,seat"}),
        ("room from January 2027",{"type":"room","by":"2027-01-01"}),
        ("may I get a room", {"type": "room"}),
        ("room call 01712345678", {"type": "room"}),
        ("", {}),
    ],
)  # fmt: skip
def test_sentences_become_filters(text: str, expected: dict[str, str]) -> None:
    assert dict(understand(text, geo.areas(), TODAY).params) == expected


def test_words_it_cannot_use_are_handed_back() -> None:
    found = understand("bachelor friendly seat in rampura with parking", geo.areas(), TODAY)
    assert found.unused == ["bachelor", "friendly", "parking"]
    # Basabo is another neighbourhood, not a "basa" (a home).
    basabo = understand("বাসাবো তে রুম", geo.areas(), TODAY)
    assert dict(basabo.params) == {"type": "room", "area": "khilgaon"}
    # Two areas: a place in either.
    either = understand("room in dhanmondi or mohammadpur", geo.areas(), TODAY)
    assert dict(either.params) == {"type": "room", "area": "dhanmondi,mohammadpur"}
    # A place we do not cover is said so, never swapped for one we do.
    assert understand("সাভারে রুম", geo.areas(), TODAY).unused == ["সাভারে"]


def test_the_answer_is_a_link_the_search_page_understands(client: Client) -> None:
    found = client.post(
        "/v1/describe-search",
        {"q": "wifi seat rampura under 6000"},
        content_type="application/json",
        HTTP_IDEMPOTENCY_KEY="abcdefgh",
    ).json()
    assert found == {"params": "type=seat&area=rampura&max=6000&has=wifi", "unused": []}
