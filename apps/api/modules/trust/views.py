from typing import Any

from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.csrf import CsrfProtected
from common.idempotency import idempotent
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.identity import services as identity

from . import services
from .models import Reason, Status


class ReportInputSerializer(serializers.Serializer[dict[str, str]]):
    listing = serializers.CharField(min_length=1, max_length=80)
    reason = serializers.ChoiceField(Reason.values)
    details = serializers.CharField(max_length=500, allow_blank=True)


class ReceiptSerializer(serializers.Serializer[dict[str, str]]):
    reference = serializers.CharField()


class ReportView(APIView):
    """Report a listing (taken, wrong, a scam, harassment). Open to anyone; one per action."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "writes"

    @extend_schema(request=ReportInputSerializer, responses={201: ReceiptSerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        data = ReportInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        reference = services.report(
            data.validated_data["listing"],
            data.validated_data["reason"],
            data.validated_data["details"].strip(),
            identity.account_id(request.user),
        )
        return Response({"reference": reference}, status=201)


class StaffReportSerializer(serializers.Serializer[dict[str, Any]]):
    reference = serializers.CharField()
    listing = serializers.CharField()
    reason = serializers.ChoiceField(Reason.values)
    details = serializers.CharField()
    status = serializers.ChoiceField(Status.values)
    decisionNote = serializers.CharField()  # noqa: N815
    createdAt = serializers.DateTimeField()  # noqa: N815
    decidedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815


class StaffReportListSerializer(serializers.Serializer[dict[str, Any]]):
    reports = StaffReportSerializer(many=True)


class DecisionInputSerializer(serializers.Serializer[dict[str, str]]):
    status = serializers.ChoiceField([Status.ACTIONED, Status.DISMISSED])
    # A reason is required, so every decision can be explained later.
    note = serializers.CharField(min_length=3, max_length=1000)


class StaffReportsView(APIView):
    """The report queue for reviewers."""

    permission_classes = [StaffPermission]
    required_permission = "trust.view_report"

    @extend_schema(
        parameters=[OpenApiParameter("status", OpenApiTypes.STR, enum=Status.values)],
        responses=StaffReportListSerializer,
    )
    def get(self, request: Request) -> Response:
        status = request.query_params.get("status", Status.OPEN)
        if status not in Status.values:
            raise ApiProblem(400, "VALIDATION", errors=[{"field": "status", "code": "invalid"}])
        return Response({"reports": services.queue(status, 100)})


class StaffDecisionView(APIView):
    """Decide an open report: actioned or dismissed, with the reason."""

    permission_classes = [StaffPermission]
    required_permission = "trust.change_report"

    @extend_schema(request=DecisionInputSerializer, responses=StaffReportSerializer)
    @idempotent
    def post(self, request: Request, reference: str) -> Response:
        data = DecisionInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        decided = services.decide(
            reference,
            data.validated_data["status"],
            data.validated_data["note"].strip(),
            timezone.now(),
        )
        return Response(decided)
