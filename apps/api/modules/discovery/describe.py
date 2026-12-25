"""Understands a described search in English, Bangla and Banglish, with word lists.

Rules, not a language model: free to run, instant, and it can only ever produce the filters the
search page already has. Whatever it does not know is handed back in `unused`.
"""

import re
import unicodedata
from dataclasses import dataclass
from datetime import date

from modules.geo.services import AreaInfo, BlockInfo

_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
_BANGLA = "\u0980-\u09ff"


@dataclass(frozen=True)
class Described:
    params: list[tuple[str, str]]
    unused: list[str]


def _clean(text: str) -> str:
    return unicodedata.normalize("NFC", text).translate(_DIGITS).lower()


def _word(*forms: str) -> str:
    """Any of the forms as a whole word, with the endings Bangla and Banglish add ("rampurate",
    "রামপুরায়"). Bangla forms may end in "$" to refuse an ending that makes another word."""
    latin = [f for f in map(_clean, forms) if f.isascii()]
    bangla = [f for f in map(_clean, forms) if not f.isascii()]
    parts = []
    if latin:
        parts.append(rf"\b(?:{'|'.join(latin)})(?:-?(?:r|er|e|te|ey|der|s|ta))?\b")
    if bangla:
        whole = "|".join(f[:-1] + f"(?![{_BANGLA}])" if f.endswith("$") else f for f in bangla)
        parts.append(rf"(?<![{_BANGLA}])(?:{whole})[{_BANGLA}]*")
    return "(?:" + "|".join(parts) + ")"


# In order: the first type found wins, so "a seat in a mess" is a seat.
_TYPES = {
    "seat": _word("seat", "sit", "bed", "সিট", "সীট", "বেড"),
    "mess": _word("mess", "hostel", "মেস", "হোস্টেল"),
    "room": _word("room", "rum", "sublet", "রুম", "ঘর", "সাবলেট"),
    "flat": _word(
        "flat", "apartment", "basa", "basha", "bari", "house", "family",
        "ফ্ল্যাট", "ফ্লাট", "বাসা$", "বাসার$", "ফ্যামিলি",
    ),
}  # fmt: skip
# "3 room flat" and "২ রুমের বাসা" count rooms; the place itself is a flat.
_ROOM_COUNT = re.compile(
    rf"\b\d\s*(?:ta\s+|টা\s+)?(?:{_word('bed ?room', 'room', 'rum', 'bed', 'bhk', 'রুম', 'বেড')})"
)

_NEAR = {
    "bracu": _word("bracu", "brac(?: uni(?:versity)?)?", "ব্র্যাক", "ব্রাক"),
    "ewu": _word("ewu", "east west(?: uni(?:versity)?)?", "ইস্ট ওয়েস্ট"),
    "du": _word(
        "du", "dhaka uni(?:versity)?", "dhaka varsity", "tsc",
        "ঢাকা বিশ্ববিদ্যালয়", "ঢাকা ভার্সিটি", "ঢাবি", "টিএসসি",
    ),
    "nsu": _word("nsu", "north south(?: uni(?:versity)?)?", "নর্থ সাউথ", "এনএসইউ"),
    "buet": _word("buet", "বুয়েট"),
    "jnu": _word("jnu", "jagannath(?: uni(?:versity)?)?", "জগন্নাথ(?: বিশ্ববিদ্যালয়)?", "জবি$"),
}  # fmt: skip
# Also names of areas: "farmgate" is the area, "near Farmgate" the travel time.
_NEAR_IF_SAID = {
    "gulshan1": _word("gulshan(?: ?-?1)?", "গুলশান(?: ?-?1)?"),
    "farmgate": _word("farm ?gate", "ফার্মগেট"),
    "motijheel": _word("moti(?:jheel|jhil|jhel)", "মতিঝিল"),
    "banani": _word("banani", "bonani", "বনানী"),
    "mirpur10": _word("mirpur ?-?10", "মিরপুর ?-?10"),
    "uttara": _word("uttara", "uttora", "উত্তরা"),
}
_SAID_BEFORE = r"\b(?:near|close to|beside|around|next to)\s+"
_SAID_AFTER = (
    r"\s*(?:(?:er |r )?(?:kache|kachakachi|kasakasi|pashe|ashepashe|ashe pashe)\b"
    r"|(?:এর )?(?:কাছে|কাছাকাছি|পাশে|আশেপাশে))"
)

# How people type an area or block, where that differs from its English name.
_SPELLINGS = {
    "dhanmondi": ("dhanmondi", "dhanmandi", "danmondi"),
    "mohammadpur": ("m[ou]hamm?[aeo]d ?pur", "md ?pur"),
    "uttara": ("utt?[ao]ra",),
    "bashundhara": ("b[ao]sh?[uo]ndh?[ao]ra",),
    "rampura": ("rampura", "rampora", "ram pura"),
    "banasree": ("banasree", "banasri", "banashree", "bonosree", "bonosri", "bonoshree"),
    "aftabnagar": ("aftab ?nagar", "aftab ?nogor"),
    "gulshan": ("gulshan", "gulsan"),
    "banani": ("banani", "bonani"),
    "mohakhali": ("m[ao]hakhali",),
    "farmgate": ("farm ?gate",),
    "moghbazar": ("m[ao]gh? ?bazar",),
    "malibagh": ("malibagh?",),
    "khilgaon": ("khilgaon?", "khil ?gao"),
    "motijheel": ("moti(?:jheel|jhil|jhel)",),
    "azimpur": ("a[zj]impur",),
    "old-dhaka": ("(?:old|puran|purano) dhaka",),
    "jatrabari": ("jatra ?bar[iy]",),
    "khilkhet": ("khilkh?et",),
    "jigatola": ("[jz]h?igatola",),
    "shyamoli": ("sh?y?amoli",),
    "basabo": ("b[ao]sh?abo",),
}

_WOMEN = _word(
    "women", "woman", "female", "girl", "lady", "ladies", "meye", "chatri", "mohila",
    "মেয়ে", "মহিলা", "ছাত্রী", "নারী",
)  # fmt: skip
_MEN = _word("men", "man", "male", "boy", "chele", "purush", "ছেলে", "পুরুষ")

_FEATURES = {
    "gas_line": _word("gas(?: line)?", "titas", "গ্যাস(?: লাইন)?"),
    "ips": _word("ips", "আইপিএস"),
    "lift": _word("lift", "elevator", "লিফট"),
    "meals": _word("meal", "food", "khabar", "khawa", "খাবার", "খাওয়া"),
    "wifi": _word("wi-?fi", "internet", "ওয়াই-?ফাই", "ইন্টারনেট"),
}
# "lift lagbe na", "গ্যাস ছাড়া", "no lift": mentioned, but not wanted.
_NOT_BEFORE = re.compile(r"\b(?:no|without|not)\s*$")
_NOT_AFTER = re.compile(
    r"^\s*(?:(?:na lagle|(?:lagbe|dorkar|chai) na|chara|charao)\b|না লাগলে|(?:লাগবে|দরকার|চাই) না|ছাড়া)"
)

_CHEAP = _word(
    "cheap", "cheapest", "sosta", "shosta", "kom dam", "kom vara", "kom bhara",
    "সস্তা", "কম দাম", "কম ভাড়া",
)  # fmt: skip

_THOUSAND = r"(?:k|hajar|hazar|thousand|হাজার)"
_AMOUNT = re.compile(
    rf"(?<![\d.])(?:\d[\d,.]*\s*{_THOUSAND}?\s*(?:-|to|theke|থেকে)\s*)?"
    rf"(\d[\d,]*(?:\.\d+)?)\s*({_THOUSAND})?(?![\d])[{_BANGLA}]*"
)

_MONTHS = (
    ("january", "jan", "জানুয়ারি"), ("february", "feb", "ফেব্রুয়ারি"), ("march", "মার্চ"),
    ("april", "এপ্রিল"), ("may", "মে$", "মে মাস"), ("june", "জুন"), ("july", "জুলাই"),
    ("august", "আগস্ট"), ("september", "sept", "সেপ্টেম্বর"), ("october", "oct", "অক্টোবর"),
    ("november", "nov", "নভেম্বর"), ("december", "dec", "ডিসেম্বর"),
)  # fmt: skip
_NEXT_MONTH = _word("next month", "agami mash", "samner mash", "আগামী মাস", "সামনের মাস")
_NOW = _word("now", "today", "immediately", "ekhon", "ekhoni", "ajke", "এখন", "আজ")

_FILLER = set(
    _clean(
        "a an the i we me my in at on of for to from by with and or near around within under "
        "below less than max maximum upto up budget need want looking find rent month monthly per "
        "please good single available dhaka area side place taka tk bdt only "
        "ami amar amra amader chai lagbe dorkar khujchi khujtesi ekta ekti ek jon jonno jonne er e "
        "te theke moddhe modhe moddhey vitore bhitore niche porjonto kache kacha pashe pase ache "
        "soho shoho sathe shathe vara bhara mash mase mashe masher khali elaka elakay kono hobe "
        "আমি আমার আমরা আমাদের চাই লাগবে দরকার খুঁজছি একটা একটি এক জন জনের জন্য এর ের মধ্যে ভিতরে "
        "ভেতরে নিচে পর্যন্ত কাছে কাছাকাছি পাশে আশেপাশে আছে সহ সাথে সঙ্গে ভাড়া ভাড়ায় মাস মাসে মাসিক "
        "মাসের খালি এলাকা এলাকায় ঢাকা ঢাকায় টাকা টাকার টাকায় বাজেট থেকে তে ও আর এবং কোনো হবে কম"
    ).split()
)


class _Reader:
    """The text being understood; what a rule uses is blanked out for the ones after it."""

    def __init__(self, text: str) -> None:
        self.text = text

    def take(self, pattern: str | re.Pattern[str]) -> re.Match[str] | None:
        found = re.search(pattern, self.text)
        if found:
            blank = " " * (found.end() - found.start())
            self.text = self.text[: found.start()] + blank + self.text[found.end() :]
        return found

    def take_all(self, pattern: str) -> bool:
        found = False
        while self.take(pattern):
            found = True
        return found


def _budget(reader: _Reader) -> int | None:
    best = None
    for found in list(_AMOUNT.finditer(reader.text)):
        amount = float(found[1].replace(",", ""))
        if found[2]:
            amount *= 1000
        # Smaller numbers are counts, larger ones phone numbers: neither is a monthly budget.
        if 1000 <= amount <= 300_000 and not found[1].startswith("0"):
            best = max(best or 0, round(amount))
            reader.take(re.escape(found[0]))
    return best


def _first_of_next(year: int, month: int) -> date:
    return date(year + month // 12, month % 12 + 1, 1)


def _move_in(reader: _Reader, today: date) -> date | None:
    if reader.take(_NEXT_MONTH):
        return _first_of_next(today.year, today.month)
    for number, names in enumerate(_MONTHS, start=1):
        # "may" is also a verb, so only a month next to "from", "in" or "month" counts.
        pattern = (
            r"\b(?:in|from|by) may\b|\bmay (?:month|mash|theke)\b|" + _word(*names[1:])
            if names[0] == "may"
            else _word(*names)
        )
        if reader.take(pattern):
            year = today.year + (number < today.month)
            return max(date(year, number, 1), today)
    return today if reader.take(_NOW) else None


def _place(place: AreaInfo | BlockInfo) -> str:
    english = _SPELLINGS.get(place.slug) or (re.escape(_clean(place.name_en)),)
    return _word(*english, re.escape(_clean(place.name_bn)))


def _areas(areas: list[AreaInfo]) -> list[tuple[str, str]]:
    """(area, pattern) for every place name, longest first: "East Rampura" is used up whole, and
    "Mirpur 10" is not read as "Mirpur 1"."""
    names: list[tuple[str, AreaInfo | BlockInfo]] = [(area.slug, area) for area in areas]
    names += [(area.slug, block) for area in areas for block in area.blocks]
    names.sort(key=lambda name: len(name[1].name_en), reverse=True)
    return [(slug, _place(part)) for slug, part in names]


def _near(reader: _Reader) -> str | None:
    found = [slug for slug, pattern in _NEAR.items() if reader.take(pattern)]
    found += [
        slug
        for slug, pattern in _NEAR_IF_SAID.items()
        if reader.take(f"{_SAID_BEFORE}{pattern}|{pattern}{_SAID_AFTER}")
    ]
    return found[0] if found else None


def _wanted(reader: _Reader) -> list[str]:
    wanted = []
    for feature, pattern in _FEATURES.items():
        found = reader.take(pattern)
        if found is None:
            continue
        before, after = reader.text[: found.start()], reader.text[found.end() :]
        refused = _NOT_AFTER.match(after)
        if refused:
            reader.take(re.escape(refused[0]))
        if not refused and not _NOT_BEFORE.search(before):
            wanted.append(feature)
    return wanted


def understand(text: str, areas: list[AreaInfo], today: date) -> Described:
    reader = _Reader(_clean(text))
    found: dict[str, str] = {}

    near = _near(reader)
    in_area = [slug for slug, pattern in _areas(areas) if reader.take_all(pattern)]
    counted = reader.take(_ROOM_COUNT)
    types = [slug for slug, pattern in _TYPES.items() if reader.take_all(pattern)]
    women, men = reader.take_all(_WOMEN), reader.take_all(_MEN)

    if counted:
        found["type"] = "flat"
    elif types:
        found["type"] = types[0]
    if in_area:
        found["area"] = ",".join(sorted(set(in_area)))
    if near:
        found["near"] = near
    budget = _budget(reader)
    if budget:
        found["max"] = str(budget)
    # Both together ("boys or girls") rules nobody out.
    if women != men:
        found["women" if women else "men"] = "1"
    move_in = _move_in(reader, today)
    if move_in:
        found["by"] = move_in.isoformat()
    features = _wanted(reader)
    if features:
        found["has"] = ",".join(features)
    if reader.take_all(_CHEAP):
        found["sort"] = "price"

    left = re.findall(rf"[a-z]+|[{_BANGLA}]+", reader.text)
    unused = [word for word in dict.fromkeys(left) if word not in _FILLER and len(word) > 1]
    return Described(params=list(found.items()), unused=unused[:5])
