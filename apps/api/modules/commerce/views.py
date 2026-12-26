import re
from datetime import date
from typing import Any

from django.http import HttpResponse
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.idempotency import idempotent, require_key
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.identity import services as identity

from . import checkout, services
from .models import CATEGORIES, Category, Kind, Method

# The project's first year; an older date is a typing mistake.
FIRST_DAY = date(2026, 1, 1)
MONTH = OpenApiParameter("month", OpenApiTypes.STR, description="YYYY-MM; this month if left out.")


class CheckoutActionSerializer(serializers.Serializer[dict[str, Any]]):
    action = serializers.ChoiceField(["start", "sync"])


class CheckoutResponseSerializer(serializers.Serializer[dict[str, Any]]):
    url = serializers.URLField(allow_null=True)


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=CheckoutActionSerializer, responses=CheckoutResponseSerializer)
    def post(self, request: Request, listing: str) -> Response:
        # The durable fee reference deduplicates starts, even across timeouts and fresh tabs.
        # A hosted checkout URL must never be persisted in idempotency receipts.
        require_key(request)
        data = CheckoutActionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        url = checkout.process(
            listing, identity.signed_in_id(request.user), data.validated_data["action"]
        )
        return Response({"url": url}, headers={"Cache-Control": "private, no-store"})


class AmountSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.ChoiceField(Kind.values)
    category = serializers.ChoiceField(Category.values)
    amount = serializers.IntegerField(min_value=1, max_value=10_000_000)
    method = serializers.ChoiceField(Method.values)
    note = serializers.CharField(max_length=200, allow_blank=True)
    happenedOn = serializers.DateField()  # noqa: N815

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if attrs["category"] not in CATEGORIES[attrs["kind"]]:
            raise serializers.ValidationError({"category": "Not of this kind."}, code="invalid")
        if not FIRST_DAY <= attrs["happenedOn"] <= timezone.localdate():
            raise serializers.ValidationError({"happenedOn": "Not a past day."}, code="invalid")
        return attrs


class MoneyEntrySerializer(serializers.Serializer[dict[str, Any]]):
    reference = serializers.CharField()
    kind = serializers.ChoiceField(Kind.values)
    category = serializers.ChoiceField(Category.values)
    amount = serializers.IntegerField()
    method = serializers.ChoiceField(Method.values)
    note = serializers.CharField()
    happenedOn = serializers.DateField()  # noqa: N815
    reverses = serializers.CharField(allow_null=True)
    reversed = serializers.BooleanField()
    by = serializers.CharField(allow_null=True)


class CategoryTotalSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.ChoiceField(Kind.values)
    category = serializers.ChoiceField(Category.values)
    amount = serializers.IntegerField()


class MonthTotalSerializer(serializers.Serializer[dict[str, Any]]):
    month = serializers.CharField()
    income = serializers.IntegerField()
    expense = serializers.IntegerField()


class BookSerializer(MonthTotalSerializer):
    categories = CategoryTotalSerializer(many=True)
    months = MonthTotalSerializer(many=True)
    entries = MoneyEntrySerializer(many=True)


class ReasonSerializer(serializers.Serializer[dict[str, str]]):
    reason = serializers.CharField(min_length=3, max_length=200)


def _month(request: Request) -> date:
    value = request.query_params.get("month")
    if not value:
        return timezone.localdate().replace(day=1)
    if not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", value):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "month", "code": "invalid"}])
    return date.fromisoformat(f"{value}-01")


class BookView(APIView):
    """The money book: one month, and writing an amount down."""

    permission_classes = [StaffPermission]

    @property
    def required_permission(self) -> str:
        return "commerce.view_entry" if self.request.method == "GET" else "commerce.add_entry"

    @extend_schema(parameters=[MONTH], responses=BookSerializer)
    def get(self, request: Request) -> Response:
        return Response(services.book(_month(request)))

    @extend_schema(request=AmountSerializer, responses={201: MoneyEntrySerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        data = AmountSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        new = services.Amount(
            kind=data.validated_data["kind"],
            category=data.validated_data["category"],
            amount=data.validated_data["amount"],
            method=data.validated_data["method"],
            note=data.validated_data["note"].strip(),
            happened_on=data.validated_data["happenedOn"],
        )
        entry = services.record(new, identity.signed_in_id(request.user), timezone.now())
        return Response(entry, status=201)


class ReverseView(APIView):
    """Undo a wrong entry. Both stay in the book."""

    permission_classes = [StaffPermission]
    required_permission = "commerce.add_entry"

    @extend_schema(request=ReasonSerializer, responses={201: MoneyEntrySerializer})
    @idempotent
    def post(self, request: Request, reference: str) -> Response:
        data = ReasonSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        reason = data.validated_data["reason"].strip()
        entry = services.reverse(
            reference, reason, identity.signed_in_id(request.user), timezone.now()
        )
        return Response(entry, status=201)


class ExportView(APIView):
    """One month as a CSV file for a spreadsheet or an accountant."""

    permission_classes = [StaffPermission]
    required_permission = "commerce.view_entry"

    @extend_schema(parameters=[MONTH], responses={(200, "text/csv"): OpenApiTypes.STR})
    def get(self, request: Request) -> HttpResponse:
        month = _month(request)
        file = HttpResponse(services.as_csv(month), content_type="text/csv; charset=utf-8")
        file["Content-Disposition"] = f'attachment; filename="find-space-money-{month:%Y-%m}.csv"'
        file["Cache-Control"] = "no-store"
        return file
