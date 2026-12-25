from typing import Any

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.idempotency import idempotent
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.identity import services as identity

from . import services
from .models import Status
from .views import StorySerializer


class StaffStorySerializer(StorySerializer):
    status = serializers.ChoiceField(Status.values)
    account = serializers.CharField()
    writtenAt = serializers.DateTimeField()  # noqa: N815


class StaffStoriesSerializer(serializers.Serializer[dict[str, Any]]):
    stories = StaffStorySerializer(many=True)
    waiting = serializers.IntegerField()


class StoryDecisionSerializer(serializers.Serializer[dict[str, str]]):
    status = serializers.ChoiceField([Status.PUBLISHED, Status.DECLINED])
    # The words staff read: a story reworded since then is read again first.
    writtenAt = serializers.CharField(max_length=40)  # noqa: N815


class StaffStoriesView(APIView):
    """Stories to read before they are shown."""

    permission_classes = [StaffPermission]
    required_permission = "reputation.change_story"

    @extend_schema(
        parameters=[OpenApiParameter("status", OpenApiTypes.STR, enum=Status.values)],
        responses=StaffStoriesSerializer,
    )
    def get(self, request: Request) -> Response:
        status = request.query_params.get("status", Status.WAITING)
        if status not in Status.values:
            raise ApiProblem(400, "VALIDATION", errors=[{"field": "status", "code": "invalid"}])
        return Response(
            {"stories": services.for_staff(status, 100), "waiting": services.waiting_count()}
        )


class StaffStoryDecisionView(APIView):
    """Show a story in public, or take it out."""

    permission_classes = [StaffPermission]
    required_permission = "reputation.change_story"

    @extend_schema(request=StoryDecisionSerializer, responses={204: None})
    @idempotent
    def post(self, request: Request, story: int) -> Response:
        data = StoryDecisionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        read_at = parse_datetime(data.validated_data["writtenAt"])
        by = identity.signed_in_id(request.user)
        services.decide(story, data.validated_data["status"], read_at, by, timezone.now())
        return Response(status=204)
