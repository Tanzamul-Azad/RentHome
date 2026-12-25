"""Takes contact details out of what people write before it leaves for a model."""

import re

_PATTERNS = (
    (re.compile(r"[^\s@]+@[^\s@]+\.[^\s@,;]+"), "[email]"),
    # Phone, NID, card and account numbers, however they are spaced; never a rent.
    (re.compile(r"\+?[\d০-৯](?:[\s.()\u2010-\u2015\u200b-]*[\d০-৯]){8,}"), "[number]"),
    (re.compile(r"https?://\S+"), "[link]"),
)


def redact(text: str) -> str:
    for pattern, mark in _PATTERNS:
        text = pattern.sub(mark, text)
    return text
