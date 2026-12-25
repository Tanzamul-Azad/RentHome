"""OpenAI's side of the talk: the Responses API, with nothing kept there for later use."""

import json
from typing import Any

from django.conf import settings

from .reply import Turn
from .wire import NoAnswerError, send

COMPANY = "openai"
URL = "https://api.openai.com/v1/responses"


def available() -> bool:
    return bool(settings.OPENAI_API_KEY)


class Talk:
    def __init__(self, turns: list[Turn], rules: str, tools: list[dict[str, Any]]) -> None:
        self.rules = rules
        # Not strict: most of what a search can ask for is optional.
        self.tools = [{"type": "function", "strict": False, **tool} for tool in tools]
        self.input: list[dict[str, Any]] = [
            {"role": "user" if turn.who == "person" else "assistant", "content": turn.text}
            for turn in turns
        ]

    def next(self) -> tuple[list[tuple[str, str, dict[str, Any]]], str]:
        answer = send(
            COMPANY,
            URL,
            {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
            {
                "model": settings.OPENAI_MODEL,
                "instructions": self.rules,
                "input": self.input,
                "tools": self.tools,
                "max_output_tokens": 1200,
                "reasoning": {"effort": "low"},
                "store": False,
            },
        )
        output = answer.get("output")
        if not isinstance(output, list):
            raise NoAnswerError("openai sent no content")
        items = [item for item in output if isinstance(item, dict)]
        # Everything goes back as it came, its reasoning too, or the next answer is refused.
        self.input += items
        calls = [
            (str(item.get("call_id")), str(item.get("name")), _arguments(item.get("arguments")))
            for item in items
            if item.get("type") == "function_call"
        ]
        text = "".join(
            str(part.get("text", ""))
            for item in items
            if item.get("type") == "message"
            for part in item.get("content") or []
            if part.get("type") == "output_text"
        )
        return calls, text

    def give(self, results: list[tuple[str, str, dict[str, Any]]]) -> None:
        self.input += [
            {"type": "function_call_output", "call_id": call, "output": json.dumps(result)}
            for call, _, result in results
        ]


def _arguments(value: Any) -> dict[str, Any]:
    try:
        found = json.loads(value or "{}")
    except (TypeError, ValueError) as exc:
        raise NoAnswerError("invalid arguments") from exc
    if not isinstance(found, dict):
        raise NoAnswerError("invalid arguments")
    return found
