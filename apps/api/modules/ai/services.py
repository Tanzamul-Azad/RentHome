"""The ai module's public interface: one question in, one answer out.

A language model words the answer when one is set up; the rules (rules.py) answer whenever it is
not, or cannot. The conversation is never stored.
"""

import logging
from datetime import datetime
from time import monotonic

from . import model, rules
from .reply import Ask, Reply
from .wire import NoAnswerError, deadline, remaining, resting

logger = logging.getLogger(__name__)


def uses_model() -> bool:
    return bool(model.companies())


def answer(ask: Ask, now: datetime) -> Reply:
    end = deadline.set(monotonic() + 12)
    calls = remaining.set(6)
    try:
        return _answer(ask, now)
    finally:
        deadline.reset(end)
        remaining.reset(calls)


def _answer(ask: Ask, now: datetime) -> Reply:
    for chosen in model.companies():
        if resting(chosen.COMPANY):
            continue
        try:
            return model.answer(ask, now, chosen)
        except (
            NoAnswerError,
            AttributeError,
            TypeError,
            KeyError,
            ValueError,
            IndexError,
            OverflowError,
            OSError,
        ) as reason:
            logger.warning("Provider fallback %s %s", chosen.COMPANY, type(reason).__name__)
    return rules.answer(ask, now)
