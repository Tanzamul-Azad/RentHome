"""Google's side of the talk: Gemini, which has a free tier."""

from typing import Any

from django.conf import settings

from .reply import Turn
from .wire import NoAnswerError, send

COMPANY = "google"
URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def available() -> bool:
    return bool(settings.GEMINI_API_KEY)


class Talk:
    def __init__(self, turns: list[Turn], rules: str, tools: list[dict[str, Any]]) -> None:
        self.rules = rules
        self.tools = tools
        self.contents: list[dict[str, Any]] = [
            {
                "role": "user" if turn.who == "person" else "model",
                "parts": [{"text": turn.text}],
            }
            for turn in turns
        ]

    def next(self) -> tuple[list[tuple[str, str, dict[str, Any]]], str]:
        answer = send(
            COMPANY,
            URL.format(model=settings.GEMINI_MODEL),
            {"x-goog-api-key": settings.GEMINI_API_KEY},
            {
                "systemInstruction": {"parts": [{"text": self.rules}]},
                "contents": self.contents,
                "tools": [{"functionDeclarations": self.tools}],
                "generationConfig": {"maxOutputTokens": 1200},
            },
        )
        parts = _parts(answer)
        # The model's turn goes back exactly as it came: its signatures must match.
        self.contents.append({"role": "model", "parts": parts})
        calls = [
            (str(call.get("id") or ""), str(call.get("name")), call.get("args") or {})
            for call in (part["functionCall"] for part in parts if "functionCall" in part)
        ]
        return calls, "".join(part.get("text", "") for part in parts if not part.get("thought"))

    def give(self, results: list[tuple[str, str, dict[str, Any]]]) -> None:
        parts = [
            {
                "functionResponse": {
                    "name": name,
                    "response": {"result": result},
                    **({"id": call} if call else {}),
                }
            }
            for call, name, result in results
        ]
        self.contents.append({"role": "user", "parts": parts})


def _parts(answer: dict[str, Any]) -> list[dict[str, Any]]:
    try:
        parts = answer["candidates"][0]["content"]["parts"]
    except (KeyError, IndexError, TypeError) as error:
        raise NoAnswerError("google sent no content") from error
    if not isinstance(parts, list) or not parts:
        raise NoAnswerError("google sent no content")
    return [part for part in parts if isinstance(part, dict)]
