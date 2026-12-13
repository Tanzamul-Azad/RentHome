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


class BlockSummarySerializer(serializers.Serializer[dict[str, object]]):
    block = serializers.CharField()
    count = serializers.IntegerField(min_value=1)
    monthly = serializers.IntegerField(min_value=0, help_text="The cheapest monthly total.")
    monthlyIsPartial = serializers.BooleanField(  # noqa: N815
        help_text="Every place at that price has an unknown part: the price is a lower bound."
    )
    firstIndex = serializers.IntegerField(  # noqa: N815
        min_value=0, help_text="Position of the block's first place in the results."
    )
    firstId = serializers.CharField()  # noqa: N815


class SearchSummarySerializer(serializers.Serializer[dict[str, object]]):
    blocks = BlockSummarySerializer(many=True)
    oldestConfirmedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815
    countsWithout = serializers.DictField(  # noqa: N815
        child=serializers.IntegerField(min_value=0),
        help_text="For each filter in use (type, area, max, women, men, by or a feature): "
        "how many places match without it.",
    )


class FacetSerializer(serializers.Serializer[dict[str, object]]):
    area = serializers.CharField()
    monthly = serializers.IntegerField(min_value=0)
    monthlyIsPartial = serializers.BooleanField()  # noqa: N815
    gender = serializers.ChoiceField(["female", "male", "any"])
    availableFrom = serializers.DateField()  # noqa: N815
    features = serializers.ListField(child=serializers.CharField())


class FacetListSerializer(serializers.Serializer[dict[str, object]]):
    facets = FacetSerializer(many=True)
