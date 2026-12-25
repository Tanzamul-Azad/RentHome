from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.idempotency import idempotent, require_key
from common.lang import request_lang
from modules.identity import services as identity

from . import services
from .models import Role, Status

SHOWN = 4


class StoryInputSerializer(serializers.Serializer[dict[str, str]]):
    role = serializers.ChoiceField(Role.values)
    text = serializers.CharField(min_length=20, max_length=280)
    area = serializers.SlugField(max_length=40, allow_null=True)


class OwnStorySerializer(StoryInputSerializer):
    status = serializers.ChoiceField(Status.values)


class OwnStoryAnswerSerializer(serializers.Serializer[dict[str, Any]]):
    story = OwnStorySerializer(allow_null=True)


class StoryNameSerializer(serializers.Serializer[dict[str, str]]):
    bn = serializers.CharField()
    en = serializers.CharField()


class StorySerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.IntegerField()
    firstName = StoryNameSerializer()  # noqa: N815
    role = serializers.ChoiceField(Role.values)
    text = serializers.CharField()
    language = serializers.ChoiceField(["bn", "en"])
    area = serializers.SlugField(allow_null=True)
    # Synthetic, from seed_sample: the page must say so.
    sample = serializers.BooleanField()


class StoryListSerializer(serializers.Serializer[dict[str, Any]]):
    stories = StorySerializer(many=True)


class StoriesView(APIView):
    """What people say about finding a place here, read by staff before it is shown."""

    permission_classes = [AllowAny]

    @extend_schema(responses=StoryListSerializer)
    def get(self, request: Request) -> Response:
        return Response({"stories": services.published(SHOWN)})


class OwnStoryView(APIView):
    """The signed-in person's own story: read, write or take back."""

    permission_classes = [IsAuthenticated]

    def get_throttles(self) -> list[Any]:
        self.throttle_scope = "writes"
        return [] if self.request.method == "GET" else [ScopedRateThrottle()]

    @extend_schema(responses=OwnStoryAnswerSerializer)
    def get(self, request: Request) -> Response:
        return Response({"story": services.own(identity.signed_in_id(request.user))})

    @extend_schema(request=StoryInputSerializer, responses=OwnStoryAnswerSerializer)
    @idempotent
    def post(self, request: Request) -> Response:
        data = StoryInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        story = services.write(
            identity.signed_in_id(request.user),
            data.validated_data["role"],
            data.validated_data["text"],
            data.validated_data["area"] or "",
            request_lang(request),
            timezone.now(),
        )
        return Response({"story": story})

    @extend_schema(responses={204: None})
    def delete(self, request: Request) -> Response:
        require_key(request)
        services.withdraw(identity.signed_in_id(request.user))
        return Response(status=204)
