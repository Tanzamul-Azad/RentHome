"""Estimated travel times from a block to places many renters go every day.

Straight-line distance, stretched for the way Dhaka's roads run, at usual daytime speeds. They
start from the block's centre, never the building, and are shown as estimates. A time a member of
staff measured for one listing replaces the estimate there (inventory's Commute).
"""

from dataclasses import dataclass
from math import cos, hypot, radians

from .models import Block


@dataclass(frozen=True)
class Landmark:
    slug: str
    lng: float
    lat: float


# Public landmarks: the campus gate, junction or metro station people name when they say where
# they are going. The same table as landmarks.ts in packages/contracts.
LANDMARKS = (
    Landmark("du", 90.3955, 23.7325),
    Landmark("buet", 90.3927, 23.7265),
    Landmark("jnu", 90.4107, 23.7089),
    Landmark("nsu", 90.4261, 23.8154),
    Landmark("ewu", 90.4255, 23.7685),
    Landmark("bracu", 90.4253, 23.7725),
    Landmark("farmgate", 90.3901, 23.7577),
    Landmark("motijheel", 90.4200, 23.7275),
    Landmark("gulshan1", 90.4167, 23.7807),
    Landmark("banani", 90.4040, 23.7940),
    Landmark("mirpur10", 90.3683, 23.8069),
    Landmark("uttara", 90.4007, 23.8748),
)
LANDMARK_SLUGS = [landmark.slug for landmark in LANDMARKS]


@dataclass(frozen=True)
class Travel:
    to: str
    minutes: int
    mode: str


_ROAD_FACTOR = 1.35
_KM_PER_DEGREE = 111.0


def _estimate(km: float) -> tuple[int, str]:
    if km <= 1.6:
        return max(5, round(km / 4.5 * 60)), "walk"
    if km <= 3.5:
        return round(km / 8 * 60), "rickshaw"
    # Buses crawl through the day, and there is a wait at the stop.
    return round(km / 10 * 60) + 8, "bus"


def travel_from(slug: str) -> list[Travel]:
    """Estimates from a block to every landmark, nearest first."""
    block = Block.objects.filter(slug=slug).first()
    return estimates(block.center.x, block.center.y) if block else []


def estimates(lng: float, lat: float) -> list[Travel]:
    """Estimates from a point to every landmark, nearest first."""
    found = []
    for landmark in LANDMARKS:
        east = (landmark.lng - lng) * _KM_PER_DEGREE * cos(radians(lat))
        north = (landmark.lat - lat) * _KM_PER_DEGREE
        minutes, mode = _estimate(hypot(east, north) * _ROAD_FACTOR)
        # To the nearest five minutes: an estimate should not look exact.
        found.append(Travel(landmark.slug, max(5, 5 * round(minutes / 5)), mode))
    return sorted(found, key=lambda travel: travel.minutes)
