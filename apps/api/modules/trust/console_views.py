"""The console's questions and its list of every place."""

from typing import Any

from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.idempotency import idempotent
from common.paging import PAGE
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.identity import services as identity
from modules.inventory import services as inventory

from . import services
from .models import Topic


class StaffQuestionSerializer(serializers.Serializer[dict[str, Any]]):
    reference = serializers.CharField()
    topic = serializers.ChoiceField(Topic.values)
    text = serializers.CharField()
    replyTo = serializers.CharField()  # noqa: N815
    language = serializers.ChoiceField(["bn", "en"])
    account = serializers.CharField(allow_null=True)
    answer = serializers.CharField()
    createdAt = serializers.DateTimeField()  # noqa: N815
    answeredAt = serializers.DateTimeField(allow_null=True)  # noqa: N815


class StaffQuestionsSerializer(serializers.Serializer[dict[str, Any]]):
    questions = StaffQuestionSerializer(many=True)
    # Every open question, also those past the first page.
    waiting = serializers.IntegerField()


class AnswerInputSerializer(serializers.Serializer[dict[str, str]]):
    answer = serializers.CharField(min_length=3, max_length=2000)


class AnsweredSerializer(serializers.Serializer[dict[str, Any]]):
    question = StaffQuestionSerializer()
    # False: nobody was written to, so staff call the person.
    emailed = serializers.BooleanField()


class StaffQuestionsView(APIView):
    """What people asked from the help page."""

    permission_classes = [StaffPermission]
    required_permission = "trust.change_question"

    @extend_schema(
        parameters=[OpenApiParameter("status", OpenApiTypes.STR, enum=["waiting", "answered"])],
        responses=StaffQuestionsSerializer,
    )
    def get(self, request: Request) -> Response:
        status = request.query_params.get("status", "waiting")
        if status not in ("waiting", "answered"):
            raise ApiProblem(400, "VALIDATION", errors=[{"field": "status", "code": "invalid"}])
        found = services.questions(status == "answered", 100)
        response = Response({"questions": found, "waiting": services.waiting_questions()})
        response["Cache-Control"] = "no-store"
        return response


class StaffAnswerView(APIView):
    """Answer an open question. It goes out by email when the person left one."""

    permission_classes = [StaffPermission]
    required_permission = "trust.change_question"

    @extend_schema(request=AnswerInputSerializer, responses=AnsweredSerializer)
    @idempotent
    def post(self, request: Request, reference: str) -> Response:
        data = AnswerInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        by = identity.signed_in_id(request.user)
        text = data.validated_data["answer"].strip()
        return Response(services.answer_waiting(reference, text, by, timezone.now()))


class DirectoryInputSerializer(serializers.Serializer[dict[str, Any]]):
    query = serializers.CharField(max_length=80, allow_blank=True, default="")
    state = serializers.ChoiceField(list(inventory.STATES), allow_null=True, default=None)
    # Only this person's places.
    lister = serializers.CharField(max_length=24, allow_null=True, default=None)
    offset = serializers.IntegerField(min_value=0, max_value=100_000, default=0)


class DirectoryPlaceSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.CharField()
    place = inventory.GlimpseSerializer()
    lister = serializers.CharField(allow_blank=True)
    listerName = serializers.CharField(allow_null=True)  # noqa: N815
    state = serializers.ChoiceField(list(inventory.STATES))
    rent = serializers.IntegerField(allow_null=True)
    serviceCharge = serializers.IntegerField(allow_null=True)  # noqa: N815
    utilitiesEstimate = serializers.IntegerField(allow_null=True)  # noqa: N815
    confirmedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815
    createdAt = serializers.DateTimeField()  # noqa: N815
    openReports = serializers.IntegerField()  # noqa: N815


class DirectorySerializer(serializers.Serializer[dict[str, Any]]):
    places = DirectoryPlaceSerializer(many=True)
    total = serializers.IntegerField()


class DirectoryView(APIView):
    """Every place, by its id, area or owner. A POST, because an owner may be searched by phone
    number and addresses are logged; it changes nothing."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.view_listing"

    @extend_schema(request=DirectoryInputSerializer, responses=DirectorySerializer)
    def post(self, request: Request) -> Response:
        data = DirectoryInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        asked = data.validated_data
        text = "" if asked["lister"] else asked["query"].strip()
        listers = [asked["lister"]] if asked["lister"] else identity.ids_matching(text)
        rows, total = inventory.places(
            text, listers if text or asked["lister"] else [], asked["state"], asked["offset"], PAGE
        )
        names = identity.full_names(row["lister"] for row in rows)
        reports = services.open_against([row["id"] for row in rows])
        found = [
            {
                **row,
                "listerName": names.get(row["lister"]),
                "openReports": reports.get(row["id"], 0),
            }
            for row in rows
        ]
        return Response({"places": found, "total": total})


class TakeDownInputSerializer(serializers.Serializer[dict[str, str]]):
    reason = serializers.ChoiceField(inventory.SentBackReason.values)
    # The owner reads this.
    note = serializers.CharField(min_length=3, max_length=500)


class TakeDownView(APIView):
    """Take an approved place out of search without waiting for a report."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.change_listing"

    @extend_schema(request=TakeDownInputSerializer, responses={204: None})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = TakeDownInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        verdict = inventory.Verdict(
            approve=False,
            reviewer=identity.signed_in_id(request.user),
            at=timezone.now(),
            reason=data.validated_data["reason"],
            note=data.validated_data["note"].strip(),
        )
        if not inventory.take_down(public_id, verdict):
            raise ApiProblem(409, "ALREADY_DECIDED")
        return Response(status=204)
