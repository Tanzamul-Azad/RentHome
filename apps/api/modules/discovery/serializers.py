from rest_framework import serializers


class CheckSerializer(serializers.Serializer[dict[str, str]]):
    kind = serializers.ChoiceField(["owner_permission", "site_visit", "photos_on_site", "phone"])
    at = serializers.DateTimeField()


class CommuteSerializer(serializers.Serializer[dict[str, object]]):
    minutes = serializers.IntegerField(min_value=1)
    to = serializers.ChoiceField(["ewu", "gulshan1", "motijheel"])


class ListingCardSerializer(serializers.Serializer[dict[str, object]]):
    """Documents the card shape for OpenAPI; cards are stored ready-made in the projection."""

    id = serializers.CharField()
    category = serializers.ChoiceField(["seat", "room", "mess", "flat"])
    block = serializers.CharField()
    gender = serializers.ChoiceField(["female", "male", "any"])
    rent = serializers.IntegerField(min_value=0)
    serviceCharge = serializers.IntegerField(min_value=0, allow_null=True)  # noqa: N815
    utilitiesEstimate = serializers.IntegerField(min_value=0, allow_null=True)  # noqa: N815
    advanceMonths = serializers.IntegerField(min_value=0, allow_null=True)  # noqa: N815
    commute = CommuteSerializer()
    features = serializers.ListField(child=serializers.CharField())
    photoUrl = serializers.URLField()  # noqa: N815
    confirmedAt = serializers.DateTimeField()  # noqa: N815
    checks = CheckSerializer(many=True)


class SearchResultSerializer(serializers.Serializer[dict[str, object]]):
    results = ListingCardSerializer(many=True)
    total = serializers.IntegerField(min_value=0)
    hiddenByUnknown = serializers.IntegerField(  # noqa: N815
        min_value=0,
        help_text="With a budget: how many more places match if unknown costs are included.",
    )
