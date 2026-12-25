import json
from typing import Any

import pytest
from django.core.cache import cache

from conftest import Api, MakeListing
from modules.ai import gemini, openai, wire
from modules.ai.private import redact

pytestmark = pytest.mark.django_db

Call = tuple[str, dict[str, Any]]


def google_says(*calls: Call, text: str = "") -> dict[str, Any]:
    parts: list[dict[str, Any]] = [
        {"functionCall": {"id": f"c{n}", "name": name, "args": args}, "thoughtSignature": "signed"}
        for n, (name, args) in enumerate(calls)
    ]
    if text:
        parts.append({"text": text})
    return {"candidates": [{"content": {"role": "model", "parts": parts}}]}


def openai_says(*calls: Call, text: str = "") -> dict[str, Any]:
    output: list[dict[str, Any]] = [{"type": "reasoning", "id": "r", "encrypted_content": "x"}]
    output += [
        {"type": "function_call", "call_id": f"c{n}", "name": name, "arguments": json.dumps(args)}
        for n, (name, args) in enumerate(calls)
    ]
    if text:
        output.append({"type": "message", "content": [{"type": "output_text", "text": text}]})
    return {"output": output}


class Model:
    """The answers a company will give, in order, and the requests it was sent."""

    def __init__(self, says: Any) -> None:
        self.says = says
        self.answers: list[Any] = []
        self.sent: list[Any] = []

    def send(self, _company: str, _url: str, _headers: Any, body: dict[str, Any]) -> dict[str, Any]:
        self.sent.append(json.loads(json.dumps(body)))
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        result: dict[str, Any] = answer
        return result


@pytest.fixture
def google(monkeypatch: pytest.MonkeyPatch, settings: Any) -> Model:
    settings.GEMINI_API_KEY = "test"
    found = Model(google_says)
    monkeypatch.setattr(gemini, "send", found.send)
    return found


@pytest.fixture
def other(monkeypatch: pytest.MonkeyPatch, settings: Any) -> Model:
    settings.OPENAI_API_KEY = "test"
    found = Model(openai_says)
    monkeypatch.setattr(openai, "send", found.send)
    return found


@pytest.fixture(params=["google", "other"])
def model(request: pytest.FixtureRequest) -> Model:
    found: Model = request.getfixturevalue(request.param)
    return found


def post(api: Api, text: str) -> dict[str, Any]:
    response = api.call("POST", "/v1/assistant", {"turns": [{"who": "person", "text": text}]})
    assert response.status_code == 200
    body: dict[str, Any] = response.json()
    return body


SEARCH: Call = (
    "search_homes",
    {"types": ["room"], "areas": ["rampura", "atlantis"], "max_monthly_total": 7000},
)


def test_the_model_searches_and_words_the_answer(
    api: Api, make_listing: MakeListing, model: Model
) -> None:
    make_listing(public_id="r", category="room", rent=5000)
    model.answers += [model.says(SEARCH), model.says(text="One **room** fits, Tk 6,000 in all.")]
    body = post(api, "a room in rampura under 7000, call me on 01712 345678")
    assert body["text"] is None  # The structured card renders the amount.
    assert body["search"]["params"] == "type=room&area=rampura&max=7000"
    assert [card["id"] for card in body["places"]] == ["r"]
    # Contact details stay here.
    assert "[number]" in str(model.sent[0])
    assert "345678" not in str(model.sent)
    assert "photoUrl" not in str(model.sent)


def test_a_turn_goes_back_as_it_came(
    api: Api, make_listing: MakeListing, google: Model, other: Model
) -> None:
    make_listing(public_id="r", category="room", rent=5000)
    google.answers += [google_says(SEARCH), google_says(text="One room fits.")]
    post(api, "room in rampura")
    said, result = google.sent[1]["contents"][1:]
    assert said["parts"] == google_says(SEARCH)["candidates"][0]["content"]["parts"]
    assert result["parts"][0]["functionResponse"]["id"] == "c0"

    google.answers.append(wire.NoAnswerError("google answered 429"))
    other.answers += [openai_says(SEARCH), openai_says(text="One room fits.")]
    assert post(api, "room in rampura")["text"] == "One room fits."
    again = other.sent[1]["input"]
    assert again[1:3] == openai_says(SEARCH)["output"]
    assert (again[3]["type"], again[3]["call_id"]) == ("function_call_output", "c0")
    assert all(body["store"] is False for body in other.sent)


def test_a_price_nobody_gave_is_never_shown(
    api: Api, make_listing: MakeListing, model: Model
) -> None:
    make_listing(public_id="r", category="room", rent=5000)
    model.answers += [model.says(SEARCH), model.says(text="A room for only Tk 3,500!")]
    body = post(api, "room in rampura under 7000")
    assert body["text"] is None
    assert body["search"]["total"] == 1


@pytest.mark.parametrize(
    "broken",
    [
        wire.NoAnswerError("answered 429"),
        {},
        {"candidates": [], "output": []},
        {"candidates": [{"content": {"parts": []}}], "output": None},
    ],
)
def test_the_rules_answer_when_the_model_cannot(
    api: Api, make_listing: MakeListing, model: Model, broken: Any
) -> None:
    make_listing(public_id="r", category="room")
    model.answers.append(broken)
    assert post(api, "room in rampura")["search"]["total"] == 1


def test_a_refused_company_is_left_alone_for_a_while(
    api: Api, make_listing: MakeListing, google: Model, settings: Any
) -> None:
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    make_listing(public_id="r", category="room")
    cache.set("ai:google:resting", True, 60)
    try:
        assert post(api, "room in rampura")["search"]["total"] == 1
        assert google.sent == []
    finally:
        cache.clear()


def test_it_cannot_leave_the_site_or_act(api: Api, model: Model) -> None:
    model.answers += [
        model.says(
            ("point_to_page", {"page": "https://evil.example"}),
            ("delete_account", {}),
            ("point_to_page", {"page": "saved", "open_now": True}),
            ("offer_alert", {}),
        ),
        model.says(text="Opening your saved homes."),
    ]
    body = post(api, "open saved")
    assert (body["go"], body["pages"], body["offerAlert"]) == ("saved", [], False)


def test_malformed_arguments_fall_back(api: Api, model: Model) -> None:
    malformed: Any = []
    model.answers.append(model.says(("search_homes", malformed)))
    assert post(api, "room in rampura")["text"] is None


def test_numbers_need_a_tool(api: Api, model: Model) -> None:
    model.answers.append(model.says(text="Tk 5000 rent and a 12 minute walk."))
    assert post(api, "budget 5000")["text"] is None


def test_contact_details_are_taken_out() -> None:
    assert redact("call 017.1234.5678") == "call [number]"
    assert redact("রুম ৬,০০০ টাকায়, ফোন ০১৭১২-৩৪৫৬৭৮") == "রুম ৬,০০০ টাকায়, ফোন [number]"
    assert redact("mail rafi@example.com, budget 12000 to 15000") == (
        "mail [email], budget 12000 to 15000"
    )
