from typing import Any

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.paging import PAGE, before
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.identity import services as identity

from .models import Action, Entry


class LogEntrySerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.IntegerField()
    at = serializers.DateTimeField()
    actor = serializers.CharField(help_text="Empty for a command run on the server.")
    actorName = serializers.CharField(allow_null=True)  # noqa: N815
    action = serializers.ChoiceField(Action.values)
    target = serializers.CharField()
    targetName = serializers.CharField(  # noqa: N815
        allow_null=True, help_text="Who it was about, when that is a person with an account."
    )
    note = serializers.CharField()


class LogSerializer(serializers.Serializer[dict[str, Any]]):
    entries = LogEntrySerializer(many=True)
    # Pass as `before` for older entries; null at the end.
    next = serializers.IntegerField(allow_null=True)


class LogView(APIView):
    """What staff did, newest first."""

    permission_classes = [StaffPermission]
    required_permission = "audit.view_entry"

    @extend_schema(
        parameters=[
            OpenApiParameter("action", OpenApiTypes.STR, enum=Action.values),
            OpenApiParameter("before", OpenApiTypes.INT),
        ],
        responses=LogSerializer,
    )
    def get(self, request: Request) -> Response:
        rows = Entry.objects.all()
        action = request.query_params.get("action")
        if action:
            if action not in Action.values:
                raise ApiProblem(400, "VALIDATION", errors=[{"field": "action", "code": "invalid"}])
            rows = rows.filter(action=action)
        cursor = before(request)
        if cursor:
            rows = rows.filter(pk__lt=cursor)
        page = list(rows[: PAGE + 1])
        names = identity.full_names([one for entry in page for one in (entry.actor, entry.target)])
        return Response(
            {
                "entries": [
                    {
                        "id": entry.pk,
                        "at": entry.at.isoformat(),
                        "actor": entry.actor,
                        "actorName": names.get(entry.actor),
                        "action": entry.action,
                        "target": entry.target,
                        "targetName": names.get(entry.target),
                        "note": entry.note,
                    }
                    for entry in page[:PAGE]
                ],
                "next": page[PAGE - 1].pk if len(page) > PAGE else None,
            }
        )
