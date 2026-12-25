"""The language of the page a request came from, and numbers and dates written in it."""

from datetime import date
from typing import Literal

from rest_framework.request import Request

Lang = Literal["bn", "en"]

_BANGLA_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
_MONTHS_BN = (
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর",
    "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
)  # fmt: skip


def request_lang(request: Request) -> Lang:
    return "bn" if request.headers.get("Accept-Language", "").startswith("bn") else "en"


def number(value: int | str, lang: Lang) -> str:
    return str(value).translate(_BANGLA_DIGITS) if lang == "bn" else str(value)


def amount(taka: int, lang: Lang) -> str:
    """Grouped the way people here write money: 1,20,000."""
    digits = str(taka)
    head, tail = digits[:-3], digits[-3:]
    groups = [tail]
    while head:
        groups.insert(0, head[-2:])
        head = head[:-2]
    return number(",".join(groups), lang)


def day(value: date, lang: Lang) -> str:
    month = _MONTHS_BN[value.month - 1] if lang == "bn" else value.strftime("%b")
    return number(f"{value.day} {month}", lang)
