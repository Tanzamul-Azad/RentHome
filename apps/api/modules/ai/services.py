"""The ai module's public interface: one question in, one answer out.

A language model words the answer when one is set up; the rules (rules.py) answer whenever it is
not, or cannot. The conversation is never stored.
"""

import logging
from datetime import datetime

from django.utils import timezone

from modules.analytics import services as analytics

from . import gemini, rules
from .reply import Ask, Reply

logger = logging.getLogger(__name__)


def uses_model() -> bool:
    return gemini.available()


def answer(ask: Ask, now: datetime) -> Reply:
    reply = _answer(ask, now)
    if reply.search and reply.search.params:
        analytics.record_search(reply.search.total, timezone.localdate(now))
    return reply


def _answer(ask: Ask, now: datetime) -> Reply:
    if gemini.available():
        try:
            return gemini.answer(ask, now)
        except gemini.NoAnswerError as reason:
            logger.warning("Assistant fell back to the rules: %s", reason)
    return rules.answer(ask, now)
