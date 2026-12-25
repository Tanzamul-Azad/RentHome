from rest_framework import serializers

from modules.geo.services import LANDMARK_SLUGS


class CheckSerializer(serializers.Serializer[dict[str, str]]):
    kind = serializers.ChoiceField(["owner_permission", "site_visit", "photos_on_site", "phone"])
    at = serializers.DateTimeField()


class CommuteSerializer(serializers.Serializer[dict[str, object]]):
    source = serializers.ChoiceField(["measured", "estimate"])  # type: ignore[assignment]
    mode = serializers.ChoiceField(["walk", "rickshaw", "bus"])
    minutes = serializers.IntegerField(min_value=1)
    to = serializers.ChoiceField(LANDMARK_SLUGS)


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
    availableFrom = serializers.DateField()  # noqa: N815
    commute = CommuteSerializer()
    features = serializers.ListField(child=serializers.CharField())
    photoUrl = serializers.CharField()  # noqa: N815
    photoCount = serializers.IntegerField(min_value=1)  # noqa: N815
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
        min_value=0, help_text="Position of the cheapest matching place in this block."
    )
    firstId = serializers.CharField()  # noqa: N815
    confirmedAt = serializers.DateTimeField(  # noqa: N815
        help_text="When an owner in the block last said a place is vacant."
    )


class SearchSummarySerializer(serializers.Serializer[dict[str, object]]):
    blocks = BlockSummarySerializer(many=True)
    oldestConfirmedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815
    availability = serializers.DictField(child=serializers.IntegerField(min_value=0))
    countsWithout = serializers.DictField(  # noqa: N815
        child=serializers.IntegerField(min_value=0),
        help_text="For each filter in use (type, area, max, women, men, by or a feature): "
        "how many places match without it.",
    )


class DescribedSearchSerializer(serializers.Serializer[dict[str, object]]):
    params = serializers.CharField(allow_blank=True, help_text="The query string for /search.")
    unused = serializers.ListField(child=serializers.CharField())


class RentRangeSerializer(serializers.Serializer[dict[str, object]]):
    low = serializers.IntegerField(help_text="A quarter of these places cost less.")
    middle = serializers.IntegerField()
    high = serializers.IntegerField(help_text="A quarter of these places cost more.")
    count = serializers.IntegerField(help_text="How many places the range is based on.")
    area = serializers.CharField(
        allow_null=True, help_text="null when the range covers every pilot area."
    )


class RentGuideSerializer(serializers.Serializer[dict[str, object]]):
    range = RentRangeSerializer(allow_null=True)


class SearchCountSerializer(serializers.Serializer[dict[str, int]]):
    total = serializers.IntegerField(min_value=0)


class PhotoSerializer(serializers.Serializer[dict[str, str]]):
    url = serializers.CharField()
    kind = serializers.ChoiceField(["room", "building", "view", "common"])


class ListerSerializer(serializers.Serializer[dict[str, object]]):
    kind = serializers.ChoiceField(["owner", "manager", "tenant"])
    firstName = serializers.DictField(child=serializers.CharField())  # noqa: N815
    avatarPath = serializers.CharField(allow_null=True)  # noqa: N815
    sinceYear = serializers.IntegerField()  # noqa: N815
    repliesWithinHours = serializers.IntegerField(allow_null=True)  # noqa: N815


class TravelSerializer(serializers.Serializer[dict[str, object]]):
    to = serializers.ChoiceField(LANDMARK_SLUGS)
    source = serializers.ChoiceField(["measured", "estimate"])  # type: ignore[assignment]
    mode = serializers.ChoiceField(["walk", "rickshaw", "bus"])
    minutes = serializers.IntegerField(min_value=1)


class ListingDetailSerializer(ListingCardSerializer):
    """packages/contracts ListingDetail. Still no address, location or phone."""

    photos = PhotoSerializer(many=True)
    floor = serializers.IntegerField(min_value=0)
    floors = serializers.IntegerField(min_value=1)
    bathroom = serializers.ChoiceField(["attached", "shared"], allow_null=True)
    roomShare = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    sizeSqft = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    availableFrom = serializers.DateField()  # noqa: N815
    minStayMonths = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    gateClosesAt = serializers.CharField(allow_null=True)  # noqa: N815
    rules = serializers.ListField(child=serializers.CharField())
    suits = serializers.ListField(child=serializers.CharField())
    amenities = serializers.ListField(child=serializers.CharField())
    calls = serializers.BooleanField(
        help_text="The lister lets signed-in renters ask for their number."
    )
    whatsapp = serializers.BooleanField(
        help_text="They also answer on WhatsApp, at the number shown on request."
    )
    lister = ListerSerializer()
    commutes = TravelSerializer(many=True)


class ListingDetailListSerializer(serializers.Serializer[dict[str, object]]):
    listings = ListingDetailSerializer(many=True)
