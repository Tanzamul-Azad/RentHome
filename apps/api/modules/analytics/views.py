from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import StaffPermission

from . import pilot
from .overview import overview


class MeasureSerializer(serializers.Serializer[dict[str, Any]]):
    key = serializers.CharField()
    value = serializers.FloatField(allow_null=True, help_text="null: nothing to count yet.")
    unit = serializers.ChoiceField(["count", "percent", "hours"])
    target = serializers.FloatField(allow_null=True)
    atMost = serializers.BooleanField()  # noqa: N815
    basedOn = serializers.IntegerField(allow_null=True)  # noqa: N815


class PilotSerializer(serializers.Serializer[dict[str, Any]]):
    measures = MeasureSerializer(many=True)


class PilotView(APIView):
    """How the pilot is doing, for staff."""

    permission_classes = [StaffPermission]
    required_permission = "analytics.view_searchday"

    @extend_schema(responses=PilotSerializer)
    def get(self, request: Request) -> Response:
        return Response(
            {
                "measures": [
                    {
                        "key": measure.key,
                        "value": measure.value,
                        "unit": measure.unit,
                        "target": measure.target,
                        "atMost": measure.at_most,
                        "basedOn": measure.based_on,
                    }
                    for measure in pilot.measures(timezone.now())
                ]
            }
        )


class QueueSerializer(serializers.Serializer[dict[str, Any]]):
    waiting = serializers.IntegerField()
    oldest = serializers.DateTimeField(allow_null=True)


class QueuesSerializer(serializers.Serializer[dict[str, Any]]):
    places = QueueSerializer()
    reports = QueueSerializer()
    questions = QueueSerializer()
    stories = QueueSerializer()


class DaySerializer(serializers.Serializer[dict[str, Any]]):
    day = serializers.DateField()
    people = serializers.IntegerField()
    places = serializers.IntegerField()
    chats = serializers.IntegerField()
    searches = serializers.IntegerField()


class OverviewSerializer(serializers.Serializer[dict[str, Any]]):
    queues = QueuesSerializer()
    people = serializers.IntegerField()
    places = serializers.IntegerField(help_text="Places renters can find now.")
    days = DaySerializer(many=True)


class OverviewView(APIView):
    """What waits for staff now, and the last four weeks day by day."""

    permission_classes = [StaffPermission]
    required_permission = "analytics.view_searchday"

    @extend_schema(responses=OverviewSerializer)
    def get(self, request: Request) -> Response:
        return Response(overview(timezone.now()))
