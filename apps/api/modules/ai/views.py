from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.csrf import CsrfProtected
from common.lang import request_lang
from modules.discovery.serializers import ListingCardSerializer

from . import services
from .reply import MAX_PLACES, PAGES, TOPICS, Ask, Turn

MAX_TURNS = 12


class TurnSerializer(serializers.Serializer[dict[str, str]]):
    who = serializers.ChoiceField(["person", "assistant"])
    text = serializers.CharField(max_length=800)


class AskSerializer(serializers.Serializer[dict[str, Any]]):
    turns = serializers.ListField(child=TurnSerializer(), min_length=1, max_length=MAX_TURNS)
    params = serializers.CharField(max_length=500, allow_blank=True, default="")
    shown = serializers.ListField(
        child=serializers.SlugField(max_length=24), max_length=MAX_PLACES, default=list
    )
    listing = serializers.SlugField(max_length=24, allow_null=True, default=None)

    def validate_turns(self, turns: list[dict[str, str]]) -> list[dict[str, str]]:
        if turns[-1]["who"] != "person" or len(turns[-1]["text"]) > 300:
            raise serializers.ValidationError("The last turn is the question.", code="invalid")
        return turns


class FoundSerializer(serializers.Serializer[dict[str, Any]]):
    params = serializers.CharField(allow_blank=True)
    total = serializers.IntegerField()
    unused = serializers.ListField(child=serializers.CharField())


class CostGuideSerializer(serializers.Serializer[dict[str, Any]]):
    type = serializers.ChoiceField(["seat", "room", "mess", "flat"])
    low = serializers.IntegerField()
    middle = serializers.IntegerField()
    high = serializers.IntegerField()
    count = serializers.IntegerField()
    area = serializers.CharField(allow_null=True)


class ReplySerializer(serializers.Serializer[dict[str, Any]]):
    topic = serializers.ChoiceField(TOPICS, allow_null=True)
    text = serializers.CharField(allow_null=True)
    search = FoundSerializer(allow_null=True)
    places = ListingCardSerializer(many=True)
    pages = serializers.ListField(child=serializers.ChoiceField(PAGES))
    go = serializers.ChoiceField(PAGES, allow_null=True)
    offerAlert = serializers.BooleanField()  # noqa: N815
    guide = CostGuideSerializer(allow_null=True)


class AboutSerializer(serializers.Serializer[dict[str, bool]]):
    model = serializers.BooleanField()


class AssistantView(APIView):
    """The site's assistant: finds homes, answers questions about renting and the site, and points
    to the right page. It changes nothing and keeps nothing."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_scope = "assistant"

    def get_throttles(self) -> list[Any]:
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    @extend_schema(responses=AboutSerializer, auth=[])
    def get(self, request: Request) -> Response:
        """Whether an outside language model may word the answers, which people are told."""
        return Response({"model": services.uses_model()})

    @extend_schema(request=AskSerializer, responses=ReplySerializer)
    def post(self, request: Request) -> Response:
        data = AskSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        asked = data.validated_data
        ask = Ask(
            turns=tuple(Turn(**turn) for turn in asked["turns"]),
            lang=request_lang(request),
            params=asked["params"],
            shown=tuple(asked["shown"]),
            listing=asked["listing"],
        )
        return Response(services.answer(ask, timezone.now()).as_json())
