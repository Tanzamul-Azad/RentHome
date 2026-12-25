"""The geo module's public interface. Other modules call these, never the models."""

from dataclasses import dataclass

from .models import Area, Block
from .travel import LANDMARK_SLUGS, LANDMARKS, Travel, estimates, travel_from

__all__ = ["LANDMARKS", "LANDMARK_SLUGS", "Travel", "travel_from"]


@dataclass(frozen=True)
class BlockInfo:
    slug: str
    area: str
    name_bn: str
    name_en: str
    lng: float
    lat: float


@dataclass(frozen=True)
class AreaInfo:
    slug: str
    name_bn: str
    name_en: str
    blocks: tuple[BlockInfo, ...]

    def minutes(self) -> dict[str, int]:
        """Estimated minutes from the middle of the area to every landmark, nearest first."""
        if not self.blocks:
            return {}
        lng = sum(block.lng for block in self.blocks) / len(self.blocks)
        lat = sum(block.lat for block in self.blocks) / len(self.blocks)
        return {travel.to: travel.minutes for travel in estimates(lng, lat)}


def _block(block: Block) -> BlockInfo:
    return BlockInfo(
        slug=block.slug,
        area=block.area_id,
        name_bn=block.name_bn,
        name_en=block.name_en,
        lng=block.center.x,
        lat=block.center.y,
    )


def areas() -> list[AreaInfo]:
    return [
        AreaInfo(
            slug=area.slug,
            name_bn=area.name_bn,
            name_en=area.name_en,
            blocks=tuple(_block(block) for block in area.blocks.all()),
        )
        for area in Area.objects.prefetch_related("blocks")
    ]


def block(slug: str) -> BlockInfo | None:
    found = Block.objects.filter(slug=slug).first()
    return _block(found) if found else None


def block_exists(slug: str) -> bool:
    return Block.objects.filter(slug=slug).exists()


def area_slugs() -> set[str]:
    return set(Area.objects.values_list("slug", flat=True))
