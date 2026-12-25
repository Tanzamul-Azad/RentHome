from rest_framework import serializers

from .services import AreaInfo, BlockInfo


class BlockSerializer(serializers.Serializer[BlockInfo]):
    id = serializers.CharField(source="slug")
    name = serializers.SerializerMethodField()
    center = serializers.SerializerMethodField(help_text="Block centre, [lng, lat]. Approximate.")

    def get_name(self, block: BlockInfo) -> dict[str, str]:
        return {"bn": block.name_bn, "en": block.name_en}

    def get_center(self, block: BlockInfo) -> list[float]:
        return [round(block.lng, 4), round(block.lat, 4)]


class AreaSerializer(serializers.Serializer[AreaInfo]):
    id = serializers.CharField(source="slug")
    name = serializers.SerializerMethodField()
    blocks = BlockSerializer(many=True)
    minutes = serializers.DictField(
        child=serializers.IntegerField(),
        help_text="Estimated minutes to each landmark, nearest first.",
    )

    def get_name(self, area: AreaInfo) -> dict[str, str]:
        return {"bn": area.name_bn, "en": area.name_en}
