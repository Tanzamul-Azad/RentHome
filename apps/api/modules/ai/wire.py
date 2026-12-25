"""How a question leaves for an outside model: one HTTPS call, a daily limit of our own, and a rest
after a refusal. Whatever goes wrong ends in `NoAnswerError`, and the rules answer instead."""

import json
import logging
from contextvars import ContextVar
from datetime import datetime
from time import monotonic
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

deadline: ContextVar[float | None] = ContextVar("assistant_deadline", default=None)
remaining: ContextVar[int] = ContextVar("assistant_calls", default=6)
logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 7
REST_SECONDS = 60
# An account without credit stays that way until its owner acts.
NO_CREDIT_REST_SECONDS = 1800


class NoAnswerError(Exception):
    """The model gave nothing we can show. The message is for the log only."""


def resting(company: str) -> bool:
    return bool(cache.get(f"ai:{company}:resting"))


def spend(company: str, now: datetime) -> None:
    """Counts today's calls, so a busy day ends at our limit and not at the company's."""
    if deadline.get() is not None:
        if remaining.get() <= 0 or (deadline.get() or 0) <= monotonic():
            raise NoAnswerError("deadline")
        remaining.set(remaining.get() - 1)
    key = f"ai:{company}:calls:{timezone.localdate(now)}"
    cache.add(key, 0, 90_000)
    try:
        used = cache.incr(key)
    except ValueError:  # a cache that keeps nothing
        return
    if used > settings.ASSISTANT_CALLS_PER_DAY:
        raise NoAnswerError("today's calls are used up")


def _reason(error: HTTPError) -> str:
    """The company's own code for a refusal, such as an empty balance; never the whole answer."""
    try:
        found = json.load(error)["error"]
        return " ".join(str(found[key]) for key in ("type", "code") if found.get(key))
    except (ValueError, KeyError, TypeError, AttributeError, OSError):
        return ""


def send(company: str, url: str, headers: dict[str, str], body: dict[str, Any]) -> dict[str, Any]:
    request = Request(  # noqa: S310 (a fixed https address)
        url,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", **headers},
    )
    try:
        end = deadline.get()
        timeout = TIMEOUT_SECONDS if end is None else min(TIMEOUT_SECONDS, end - monotonic())
        if timeout <= 0:
            raise NoAnswerError("deadline")
        with urlopen(request, timeout=timeout) as response:  # noqa: S310
            answer: dict[str, Any] = json.load(response)
    except HTTPError as error:
        reason = _reason(error)
        if error.code in (401, 403, 429) or error.code >= 500:
            broke = "insufficient_quota" in reason
            rest = NO_CREDIT_REST_SECONDS if broke else REST_SECONDS
            cache.set(f"ai:{company}:resting", True, rest)
        raise NoAnswerError(f"{company} answered {error.code} {reason}".strip()) from error
    except (URLError, TimeoutError, ValueError) as error:
        raise NoAnswerError(f"{company} did not answer") from error
    if not isinstance(answer, dict) or (end and monotonic() >= end):
        raise NoAnswerError("invalid or late response")
    return answer
