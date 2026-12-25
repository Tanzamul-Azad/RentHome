"""Scam shield: rules that spot the usual rental tricks in Bangla, Banglish and English.

A match warns the person who receives the message. It never blocks a message or an account and
is not proof of anything; people judge, and staff act on reports.
"""

import re

ADVANCE = "advance"
CODE = "code"
LINK = "link"


def _any(*words: str) -> str:
    return "(?:" + "|".join(words) + ")"


_WALLET = _any(
    r"\bb-?kash\b", r"\bbikash\b", r"\bnagad\b", r"\brocket\b", r"\bupay\b",
    "বিকাশ", "রকেট", "উপায় ?(?:একাউন্ট|নম্বর)", "নগদ ?(?:একাউন্ট|অ্যাকাউন্ট|নম্বর|নাম্বার|অ্যাপ)",
)  # fmt: skip
_SEND = _any(
    r"\bsend\b", r"\bpay\b", r"\btransfer\b", r"\bdeposit\b", r"\bpath(?:an|ao|aben|iye|ay)\b",
    r"\bden\b", r"\bdin\b", r"\bdiben\b", r"\bkor(?:un|en|ben)\b",
    "পাঠান", "পাঠাও", "পাঠাবেন", "পাঠিয়ে", "দিন", "দেন", "দিবেন", "দেবেন", "করুন", "করেন",
)  # fmt: skip
_MONEY = _any(
    r"\badvance\b", r"\bbooking\b", r"\bmoney\b", r"\btaka\b", r"\btk\b", r"\bdeposit\b",
    "অগ্রিম", "এডভান্স", "অ্যাডভান্স", "বুকিং", "টাকা",
)  # fmt: skip
_FIRST = _any(
    r"\bfirst\b", r"\bbefore\b", r"\bnow\b", r"\btoday\b", r"\bto (?:hold|book|confirm)\b",
    r"\bage(?:i)?\b", r"\bekhon(?:i)?\b", r"\baj(?:ke|kei)?\b", r"\bconfirm kor",
    "আগে", "আগেই", "এখনই", "এখনি", "আজকেই", "কনফার্ম কর", "রাখতে",
)  # fmt: skip
_SECRET = _any(
    r"\botp\b", r"\bpin\b", r"\bpassword\b", r"\bcode\b", "ওটিপি", "পিন", "পাসওয়ার্ড", "কোড"
)
_TELL = _any(
    r"\bsend\b", r"\bshare\b", r"\btell\b", r"\bgive\b", r"\bpath(?:an|ao|aben)\b",
    r"\bbol(?:un|en|ben)\b", r"\bden\b", r"\bdin\b", r"\bdiben\b",
    "পাঠান", "পাঠাও", "বলুন", "বলেন", "বলবেন", "দিন", "দেন", "দিবেন", "জানান",
)  # fmt: skip


def _near(*parts: str) -> re.Pattern[str]:
    """All the parts, in any order, in the same sentence."""
    ahead = "".join(rf"(?=[^.!?।\n]*{part})" for part in parts)
    return re.compile(rf"(?:^|[.!?।\n]){ahead}", re.IGNORECASE)


_RULES: list[tuple[str, tuple[re.Pattern[str], ...]]] = [
    (ADVANCE, (_near(_WALLET, _SEND), _near(_MONEY, _SEND, _FIRST))),
    (CODE, (_near(_SECRET, _TELL),)),
    (LINK, (re.compile(r"https?://|\bwww\.|\b(?:bit\.ly|t\.me|tinyurl\.com)/", re.IGNORECASE),)),
]


def warnings(text: str) -> list[str]:
    advice = re.compile(
        r"\b(?:never|do not|don['\u2019]t)\s+(?:share|send|pay|tell|give|transfer)\b|"
        r"(?:বলবেন|দেবেন|পাঠাবেন|করবেন|দিবেন)\s+না(?=\s|$)",
        re.I,
    )
    clauses = re.split(r"[!?।\n,]|\.(?=\s|$)|\bbut\b|কিন্তু", text, flags=re.I)
    requests = "\n".join(part for part in clauses if not advice.search(part))
    return [
        name
        for name, patterns in _RULES
        if any(p.search(text if name == LINK else requests) for p in patterns)
    ]
