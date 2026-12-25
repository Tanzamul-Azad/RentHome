from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import StaffPermission

from . import pilot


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
