"""What the assistant answers with (packages/contracts/src/assistant.ts).

The model, when there is one, writes only `text`. Every home, count, page and link beside it comes
from our own services, so an answer can never show a home or a price that does not exist.
"""

from dataclasses import dataclass, field
from typing import Any, Literal, get_args

Topic = Literal[
    "hello", "thanks", "abilities", "fees", "total", "advance", "visit", "scam", "report", "checks",
    "fresh", "taken", "address", "number", "women", "areas", "post", "vacant", "photos", "alerts",
    "save", "compare", "message", "signin", "account", "erase", "language", "phone_app", "broken",
    "person", "privacy", "rent_guide", "place", "gone", "opening", "papers", "unclear",
]  # fmt: skip
TOPICS: tuple[Topic, ...] = get_args(Topic)

PAGES = (
    "search", "saved", "messages", "account", "host", "post", "help", "write", "report", "safety",
    "about", "terms", "privacy", "signin", "signup",
)  # fmt: skip

MAX_PLACES = 3


@dataclass
class Found:
    """A search the assistant made."""

    params: str
    total: int
    unused: list[str] = field(default_factory=list)


@dataclass
class Reply:
    topic: Topic | None = None
    """What to say, worded by the web in the person's language, when `text` is null."""
    text: str | None = None
    """The model's own words."""
    search: Found | None = None
    places: list[dict[str, Any]] = field(default_factory=list)
    pages: list[str] = field(default_factory=list)
    go: str | None = None
    """A page the person asked to open: the web goes there at once."""
    offer_alert: bool = False
    guide: dict[str, Any] | None = None

    def as_json(self) -> dict[str, Any]:
        found = self.search
        return {
            "topic": self.topic,
            "text": self.text,
            "search": found
            and {"params": found.params, "total": found.total, "unused": found.unused},
            "places": self.places[:MAX_PLACES],
            "pages": self.pages[:MAX_PLACES],
            "go": self.go,
            "offerAlert": self.offer_alert,
            "guide": self.guide,
        }


@dataclass(frozen=True)
class Turn:
    who: Literal["person", "assistant"]
    text: str


@dataclass(frozen=True)
class Ask:
    """One question, with what the person has in front of them. The browser keeps the
    conversation; nothing of it is stored here."""

    turns: tuple[Turn, ...]
    lang: Literal["bn", "en"]
    params: str = ""
    """The search the conversation is on, as an address."""
    shown: tuple[str, ...] = ()
    """The homes in the last answer, in order."""
    listing: str | None = None
    """The home whose page is open."""

    @property
    def text(self) -> str:
        return self.turns[-1].text
