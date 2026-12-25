from typing import Any

import pytest

from conftest import Api, MakeListing
from modules.ai import gemini
from modules.ai.private import redact

pytestmark = pytest.mark.django_db


def says(*parts: dict[str, Any]) -> dict[str, Any]:
    return {"candidates": [{"content": {"role": "model", "parts": list(parts)}}]}


@pytest.fixture
def model(monkeypatch: pytest.MonkeyPatch, settings: Any) -> tuple[list[Any], list[Any]]:
    """Answers the model will give, in order, and the requests it was sent."""
    settings.GEMINI_API_KEY = "test"
    answers: list[Any] = []
    sent: list[Any] = []

    def call(body: dict[str, Any]) -> dict[str, Any]:
        sent.append(body)
        answer = answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        result: dict[str, Any] = answer
        return result

    monkeypatch.setattr(gemini, "_call", call)
    return answers, sent


def post(api: Api, text: str) -> dict[str, Any]:
    response = api.call("POST", "/v1/assistant", {"turns": [{"who": "person", "text": text}]})
    assert response.status_code == 200
    body: dict[str, Any] = response.json()
    return body


SEARCH = {
    "functionCall": {
        "id": "1",
        "name": "search_homes",
        "args": {"types": ["room"], "areas": ["rampura", "atlantis"], "max_monthly_total": 7000},
    },
    "thoughtSignature": "signed",
}


def test_the_model_searches_and_words_the_answer(
    api: Api, make_listing: MakeListing, model: tuple[list[Any], list[Any]]
) -> None:
    make_listing(public_id="r", category="room", rent=5000)
    answers, sent = model
    answers += [says(SEARCH), says({"text": "One **room** fits, Tk 6,000 in all."})]
    body = post(api, "a room in rampura under 7000, call me on 01712 345678")
    assert body["text"] == "One room fits, Tk 6,000 in all."
    assert body["search"]["params"] == "type=room&area=rampura&max=7000"
    assert [card["id"] for card in body["places"]] == ["r"]
    # Contact details stay here, and the model's own turn goes back as it came.
    assert "[number]" in str(sent[0]["contents"])
    assert "345678" not in str(sent)
    assert sent[1]["contents"][1]["parts"] == [SEARCH]
    assert sent[1]["contents"][2]["parts"][0]["functionResponse"]["id"] == "1"
    assert "photoUrl" not in str(sent)


def test_a_price_nobody_gave_is_never_shown(
    api: Api, make_listing: MakeListing, model: tuple[list[Any], list[Any]]
) -> None:
    make_listing(public_id="r", category="room", rent=5000)
    model[0].extend([says(SEARCH), says({"text": "A room for only Tk 3,500!"})])
    body = post(api, "room in rampura under 7000")
    assert body["text"] is None
    assert body["search"]["total"] == 1


@pytest.mark.parametrize(
    "broken",
    [
        gemini.NoAnswerError("Gemini answered 429"),
        {},
        says(),
        says({"text": ""}),
        {"candidates": []},
    ],
)
def test_the_rules_answer_when_the_model_cannot(
    api: Api, make_listing: MakeListing, model: tuple[list[Any], list[Any]], broken: Any
) -> None:
    make_listing(public_id="r", category="room")
    model[0].append(broken)
    assert post(api, "room in rampura")["search"]["total"] == 1


def test_it_cannot_leave_the_site_or_act(api: Api, model: tuple[list[Any], list[Any]]) -> None:
    def call(name: str, **args: Any) -> dict[str, Any]:
        return {"functionCall": {"name": name, "args": args}}

    model[0].extend([
        says(call("point_to_page", page="https://evil.example"), call("delete_account"),
             call("point_to_page", page="saved", open_now=True), call("offer_alert")),
        says({"text": "Opening your saved homes."}),
    ])  # fmt: skip
    body = post(api, "open saved")
    assert (body["go"], body["pages"], body["offerAlert"]) == ("saved", [], False)


def test_contact_details_are_taken_out() -> None:
    assert redact("রুম ৬,০০০ টাকায়, ফোন ০১৭১২-৩৪৫৬৭৮") == "রুম ৬,০০০ টাকায়, ফোন [number]"
    assert redact("mail rafi@example.com, budget 12000 to 15000") == (
        "mail [email], budget 12000 to 15000"
    )
