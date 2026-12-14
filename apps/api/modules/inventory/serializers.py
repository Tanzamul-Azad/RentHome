"""Request and response shapes for a lister's own places (packages/contracts lister.ts)."""

from typing import Any

from rest_framework import serializers

from .models import Availability, Category, Feature, Gender, ListerOption


class ContactSerializer(serializers.Serializer[dict[str, Any]]):
    reveal = serializers.BooleanField()
    whatsapp = serializers.BooleanField()
    hours = serializers.CharField(max_length=60, allow_blank=True)


class DraftSerializer(serializers.Serializer[dict[str, Any]]):
    """Any subset of a draft's answers; null clears an answer."""

    category = serializers.ChoiceField(Category.values, allow_null=True, required=False)
    block = serializers.SlugField(max_length=40, allow_null=True, required=False)
    gender = serializers.ChoiceField(Gender.values, allow_null=True, required=False)
    rent = serializers.IntegerField(
        min_value=0, max_value=10_000_000, allow_null=True, required=False
    )
    serviceCharge = serializers.IntegerField(  # noqa: N815
        min_value=0, max_value=10_000_000, allow_null=True, required=False
    )
    utilitiesEstimate = serializers.IntegerField(  # noqa: N815
        min_value=0, max_value=10_000_000, allow_null=True, required=False
    )
    advanceMonths = serializers.IntegerField(  # noqa: N815
        min_value=0, max_value=24, allow_null=True, required=False
    )
    features = serializers.ListField(
        child=serializers.ChoiceField(Feature.values), max_length=len(Feature), required=False
    )
    availableFrom = serializers.DateField(allow_null=True, required=False)  # noqa: N815
    floor = serializers.IntegerField(min_value=0, max_value=60, required=False)
    floors = serializers.IntegerField(min_value=1, max_value=60, required=False)
    gateClosesAt = serializers.TimeField(allow_null=True, required=False)  # noqa: N815
    options = serializers.ListField(
        child=serializers.ChoiceField(ListerOption.values),
        max_length=len(ListerOption),
        required=False,
    )
    authority = serializers.ChoiceField(["owner", "agent"], required=False)
    contact = ContactSerializer(required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        floor, floors = attrs.get("floor"), attrs.get("floors")
        if floor is not None and floors is not None and floor >= floors:
            raise serializers.ValidationError({"floor": "Above the top floor."}, code="ABOVE_TOP")
        for name in ("features", "options"):
            if name in attrs:
                attrs[name] = sorted(set(attrs[name]))
        return attrs


class DraftChangeSerializer(DraftSerializer):
    version = serializers.IntegerField(min_value=1)


class VersionSerializer(serializers.Serializer[dict[str, Any]]):
    version = serializers.IntegerField(min_value=1)


class AvailabilityChangeSerializer(VersionSerializer):
    action = serializers.ChoiceField(["confirm", "pause", "rented", "reopen"])


class PlacePhotoSerializer(serializers.Serializer[dict[str, Any]]):
    url = serializers.CharField()
    kind = serializers.CharField()


class PlaceCheckSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.CharField()
    at = serializers.DateTimeField()


class PlaceSerializer(serializers.Serializer[dict[str, Any]]):
    """A lister's place as their workspace shows it. Never public: it carries contact settings."""

    id = serializers.CharField()
    version = serializers.IntegerField()
    review = serializers.CharField()
    availability = serializers.ChoiceField(Availability.values)
    confirmedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815
    category = serializers.CharField(allow_null=True)
    block = serializers.CharField(allow_null=True)
    gender = serializers.CharField(allow_null=True)
    rent = serializers.IntegerField(allow_null=True)
    serviceCharge = serializers.IntegerField(allow_null=True)  # noqa: N815
    utilitiesEstimate = serializers.IntegerField(allow_null=True)  # noqa: N815
    advanceMonths = serializers.IntegerField(allow_null=True)  # noqa: N815
    features = serializers.ListField(child=serializers.CharField())
    availableFrom = serializers.DateField(allow_null=True)  # noqa: N815
    floor = serializers.IntegerField()
    floors = serializers.IntegerField()
    gateClosesAt = serializers.CharField(allow_null=True)  # noqa: N815
    options = serializers.ListField(child=serializers.CharField())
    authority = serializers.CharField()
    contact = ContactSerializer()
    photos = PlacePhotoSerializer(many=True)
    checks = PlaceCheckSerializer(many=True)
    missing = serializers.ListField(child=serializers.CharField())


class PlaceListSerializer(serializers.Serializer[dict[str, Any]]):
    places = PlaceSerializer(many=True)
