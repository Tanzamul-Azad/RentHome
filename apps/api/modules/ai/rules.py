"""The assistant without a language model: the search reader, the help topics and our own data.

It answers when no model is set up, when the model is slow, over its limit or says something our
data does not back. Free, instant and always there.
"""

import re
from dataclasses import asdict
from datetime import datetime
from urllib.parse import parse_qsl, urlencode

from django.utils import timezone

from common.words import clean, word
from modules.discovery import services as discovery
from modules.geo import services as geo

from .reply import MAX_PLACES, TOPICS, Ask, Found, Reply, Topic
from .topics import ABOUT_MORE, PAGES_FOR, page_asked, topic_of

assert set(PAGES_FOR) <= set(TOPICS)

# Filters that make a sentence a search by themselves; the others only refine one.
_ANCHORS = {"area", "near", "max", "type"}
_AFRESH = re.compile(word("new search", "start over", "reset", "notun kore", "নতুন করে", "শুরু থেকে"))
_ALL = re.compile(
    f"{_AFRESH.pattern}|"
    + word("show all", "show me all", "everything", "sob dekhao", "shob dekhao", "সব দেখাও", "সবগুলো")
)
_ANYWHERE = re.compile(
    word("anywhere", "any area", "all areas", "all dhaka", "jekono elaka", "pura dhaka",
         "যেকোনো এলাকা", "সব এলাকা", "পুরো ঢাকা")
)  # fmt: skip
_ORDER = [
    re.compile(word("first", "1st", "prothom", "প্রথম", "১ম", "1 no", "1 number")),
    re.compile(word("second", "2nd", "ditiyo", "দ্বিতীয়", "২য়", "2 no", "2 number")),
    re.compile(word("third", "3rd", "tritiyo", "তৃতীয়", "৩য়", "3 no", "3 number")),
]
_THIS = re.compile(
    word("this one", "this place", "this home", "this room", "this flat", "it", "eta", "eita",
         "ei basa", "এটা", "এইটা", "এটার", "এই বাসা", "এই রুম", "এই সিট")
)  # fmt: skip
# Asked about a home rather than about how the site works.
_OF_A_PLACE: frozenset[Topic] = frozenset({"total", "advance", "fresh", "address", "visit"})


_NO_BUDGET = re.compile(
    r"(?:remove|drop|no|without|ignore) (?:the |my )?(?:budget|price limit|max)|"
    r"(?:বাজেট|budget) (?:বাদ|নেই|লাগবে না|bad|lagbe na)"
)
_NO_WIFI = re.compile(
    r"(?:remove|drop|no|without|ignore) (?:the )?wi[ -]?fi|"
    r"(?:ওয়াইফাই|ওয়াইফাই|wifi|wi-fi) (?:বাদ|নেই|লাগবে না|bad|lagbe na|not needed)"
)


def merged(before: str, said: list[tuple[str, str]], text: str) -> dict[str, str]:
    """The earlier search with what was just said on top, unless it is a search of its own."""
    new = dict(said)
    if _AFRESH.search(text) or ("type" in new and ("area" in new or "near" in new)):
        return new
    kept = discovery.known_params(dict(parse_qsl(before)), geo.area_slugs())
    if _NO_BUDGET.search(text):
        kept.pop("max", None)
        kept.pop("unknown", None)
    if _NO_WIFI.search(text):
        for params in (kept, new):
            left = [item for item in params.pop("has", "").split(",") if item and item != "wifi"]
            if left:
                params["has"] = ",".join(left)
    if _ANYWHERE.search(text):
        kept.pop("area", None)
        kept.pop("near", None)
    if "women" in new:
        kept.pop("men", None)
    if "men" in new:
        kept.pop("women", None)
    if "has" in new and "has" in kept:
        new["has"] = ",".join(sorted({*kept["has"].split(","), *new["has"].split(",")}))
    if "area" in new:
        kept.pop("near", None)
    if "near" in new:
        kept.pop("area", None)
    return {**kept, **new}


def search(params: dict[str, str], unused: list[str], now: datetime) -> Reply:
    address = urlencode(params)
    query = discovery.read_query(address, geo.area_slugs())
    page = discovery.search(query, now, 0, MAX_PLACES)
    return Reply(
        search=Found(address, page.total, unused),
        places=page.cards,
        offer_alert=query.is_filtered,
    )


def _pointed_at(ask: Ask, text: str) -> str | None:
    """The home meant by "the second one" or "this one"."""
    for place, name in zip(ask.shown, _ORDER, strict=False):
        if name.search(text):
            return place
    if _THIS.search(text):
        return ask.listing or (ask.shown[0] if len(ask.shown) == 1 else None)
    return None


def place(public_id: str, now: datetime, topic: Topic | None = None) -> Reply:
    """One home, with the answer to what was asked about it."""
    found = discovery.card(public_id, now)
    if found is None:
        return Reply(topic="gone", pages=PAGES_FOR["gone"])
    return Reply(topic=topic or "place", places=[found])


def rent_guide(category: str, area: str | None, now: datetime) -> Reply:
    guide = discovery.rent_guide(category, area, now)
    if guide is None:
        return Reply(topic="rent_guide", pages=["search"])
    return Reply(topic="rent_guide", pages=["search"], guide={"type": category, **asdict(guide)})


def answer(ask: Ask, now: datetime) -> Reply:
    text = clean(ask.text)
    page = page_asked(text)
    if page:
        return Reply(topic="opening", go=page)

    topic = topic_of(text)
    said = discovery.understand(ask.text, geo.areas(), timezone.localdate(now))
    new = dict(said.params)

    if ask.params and (_NO_WIFI.search(text) or _NO_BUDGET.search(text)):
        return search(merged(ask.params, said.params, text), [], now)
    if topic == "rent_guide" and "type" in new:
        area = new.get("area", "").split(",")[0] or None
        return rent_guide(new["type"], area, now)

    # "Cheapest first" and "a seat on the first floor" ask for a search, not for a home.
    pointed = None if (_ANCHORS | {"sort"}) & new.keys() else _pointed_at(ask, text)
    if pointed and (topic is None or topic in _OF_A_PLACE):
        return place(pointed, now, topic)
    if topic in _OF_A_PLACE and ask.listing and not _ANCHORS & new.keys():
        return place(ask.listing, now, topic)

    # "Tell me when a room in Uttara is free" is an alert for that search.
    if topic == "alerts" and (_ANCHORS & new.keys() or ask.params):
        reply = search(merged(ask.params, said.params, text), [], now)
        reply.topic = "alerts"
        return reply
    # "Hi, a room in Uttara, bills included" describes a home, whatever else it mentions.
    describes = {"area", "near", "max"} & new.keys()
    if topic and (topic in ABOUT_MORE or not describes):
        return Reply(topic=topic, pages=PAGES_FOR.get(topic, []))

    if not new and _ALL.search(text):
        return search({}, [], now)
    anywhere = bool(ask.params) and bool(_ANYWHERE.search(text))
    if new or anywhere:
        return search(merged(ask.params, said.params, text), [] if anywhere else said.unused, now)
    return Reply(topic="unclear", pages=["search", "write"])
