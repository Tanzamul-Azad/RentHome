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


class PhotoSerializer(serializers.Serializer[dict[str, str]]):
    url = serializers.URLField()
    kind = serializers.ChoiceField(["room", "building", "view", "common"])


class ListerSerializer(serializers.Serializer[dict[str, object]]):
    kind = serializers.ChoiceField(["owner", "manager", "tenant"])
    firstName = serializers.DictField(child=serializers.CharField())  # noqa: N815
    avatarPath = serializers.CharField(allow_null=True)  # noqa: N815
    sinceYear = serializers.IntegerField()  # noqa: N815
    repliesWithinHours = serializers.IntegerField(allow_null=True)  # noqa: N815


class TravelSerializer(serializers.Serializer[dict[str, object]]):
    to = serializers.ChoiceField(["ewu", "gulshan1", "motijheel"])
    minutes = serializers.IntegerField(min_value=1)
    mode = serializers.ChoiceField(["walk", "rickshaw", "bus"])


class ListingDetailSerializer(ListingCardSerializer):
    """packages/contracts ListingDetail. Still no address, location or phone."""

    photos = PhotoSerializer(many=True)
    floor = serializers.IntegerField(min_value=0)
    floors = serializers.IntegerField(min_value=1)
    bathroom = serializers.ChoiceField(["attached", "shared"])
    roomShare = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    sizeSqft = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    availableFrom = serializers.DateField()  # noqa: N815
    minStayMonths = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    gateClosesAt = serializers.CharField(allow_null=True)  # noqa: N815
    rules = serializers.ListField(child=serializers.CharField())
    lister = ListerSerializer()
    commutes = TravelSerializer(many=True)


class ListingDetailListSerializer(serializers.Serializer[dict[str, object]]):
    listings = ListingDetailSerializer(many=True)
