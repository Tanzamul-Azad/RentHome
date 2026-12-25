"""What a search asks for."""

from dataclasses import dataclass, field, replace
from datetime import date
from typing import Literal

Sort = Literal["fresh", "price"]
NEAR_MINUTES = 30


@dataclass(frozen=True)
class Query:
    """Search filters; the same meaning as packages/contracts SearchQuery."""

    categories: tuple[str, ...] = ()
    areas: tuple[str, ...] = ()
    """Several kinds or areas: a place in any one of them matches."""
    near: str | None = None
    """A landmark slug: only places within NEAR_MINUTES of it."""
    max_monthly: int | None = None
    gender: Literal["female", "male"] | None = None
    gender_only: bool = True
    """Only places kept for that gender; otherwise places open to everyone count too."""
    available_by: date | None = None
    features: tuple[str, ...] = field(default_factory=tuple)
    sort: Sort = "fresh"
    include_unknown: bool = False

    @property
    def is_filtered(self) -> bool:
        return replace(self, sort="fresh", include_unknown=False) != Query()
