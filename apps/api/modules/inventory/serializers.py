"""Request and response shapes for a lister's own places (packages/contracts lister.ts)."""

import re
from typing import Any

from rest_framework import serializers

from .models import (
    Availability,
    Bathroom,
    Category,
    Feature,
    Gender,
    ListerOption,
    SentBackReason,
)

# Six or more digits, however they are spaced, in Latin or Bangla numerals.
_NUMBER = re.compile(r"(?:[0-9\u09e6-\u09ef][\s().+-]*){6,}")


class ContactSerializer(serializers.Serializer[dict[str, Any]]):
    reveal = serializers.BooleanField()
    whatsapp = serializers.BooleanField()
    hours = serializers.CharField(max_length=60, allow_blank=True)

    def validate_hours(self, value: str) -> str:
        # Only an explicit reveal shares a number, so none can be written into the free text.
        if _NUMBER.search(value):
            raise serializers.ValidationError("Contains a phone number.", code="PHONE_IN_TEXT")
        return value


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
        min_value=0, max_value=99, allow_null=True, required=False
    )
    features = serializers.ListField(
        child=serializers.ChoiceField(Feature.values), max_length=len(Feature), required=False
    )
    availableFrom = serializers.DateField(allow_null=True, required=False)  # noqa: N815
    floor = serializers.IntegerField(min_value=0, max_value=60, allow_null=True, required=False)
    floors = serializers.IntegerField(min_value=1, max_value=60, allow_null=True, required=False)
    bathroom = serializers.ChoiceField(Bathroom.values, allow_null=True, required=False)
    roomShare = serializers.IntegerField(  # noqa: N815
        min_value=1, max_value=20, allow_null=True, required=False
    )
    sizeSqft = serializers.IntegerField(  # noqa: N815
        min_value=20, max_value=20_000, allow_null=True, required=False
    )
    minStayMonths = serializers.IntegerField(  # noqa: N815
        min_value=1, max_value=60, allow_null=True, required=False
    )
    gateClosesAt = serializers.TimeField(allow_null=True, required=False)  # noqa: N815
    options = serializers.ListField(
        child=serializers.ChoiceField(ListerOption.values),
        max_length=len(ListerOption),
        required=False,
    )
    authority = serializers.ChoiceField(["owner", "agent"], required=False)
    contact = ContactSerializer(required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        for name in ("features", "options"):
            if name in attrs:
                attrs[name] = sorted(set(attrs[name]))
        return attrs


class DraftChangeSerializer(DraftSerializer):
    version = serializers.IntegerField(min_value=1)


class VersionSerializer(serializers.Serializer[dict[str, Any]]):
    version = serializers.IntegerField(min_value=1)


class SubmitSerializer(VersionSerializer):
    ownerPhone = serializers.CharField(max_length=20, required=False)  # noqa: N815


class AvailabilityChangeSerializer(VersionSerializer):
    action = serializers.ChoiceField(["confirm", "pause", "rented", "reopen"])


class SentBackSerializer(serializers.Serializer[dict[str, Any]]):
    reason = serializers.ChoiceField(SentBackReason.values)
    note = serializers.CharField(allow_blank=True)
    at = serializers.DateTimeField()


class PlacePhotoSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.IntegerField()
    url = serializers.CharField()
    kind = serializers.CharField()


class PlaceCheckSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.CharField()
    at = serializers.DateTimeField()


class GlimpseSerializer(serializers.Serializer[dict[str, Any]]):
    """What staff need to recognise a place by in a list."""

    category = serializers.CharField(allow_null=True)
    block = serializers.CharField(allow_null=True)
    photo = serializers.CharField(allow_null=True)


class ListingFeeSerializer(serializers.Serializer[dict[str, Any]]):
    state = serializers.CharField()
    amount = serializers.IntegerField()
    reference = serializers.UUIDField()
    receipt = serializers.CharField(allow_null=True)
    enabled = serializers.BooleanField()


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
    floor = serializers.IntegerField(allow_null=True)
    floors = serializers.IntegerField(allow_null=True)
    bathroom = serializers.CharField(allow_null=True)
    roomShare = serializers.IntegerField(allow_null=True)  # noqa: N815
    sizeSqft = serializers.IntegerField(allow_null=True)  # noqa: N815
    minStayMonths = serializers.IntegerField(allow_null=True)  # noqa: N815
    gateClosesAt = serializers.CharField(allow_null=True)  # noqa: N815
    options = serializers.ListField(child=serializers.CharField())
    fee = ListingFeeSerializer(required=False, allow_null=True)
    authority = serializers.CharField()
    contact = ContactSerializer()
    photos = PlacePhotoSerializer(many=True)
    checks = PlaceCheckSerializer(many=True)
    sentBack = SentBackSerializer(allow_null=True)  # noqa: N815
    missing = serializers.ListField(child=serializers.CharField())


class PlaceListSerializer(serializers.Serializer[dict[str, Any]]):
    places = PlaceSerializer(many=True)
