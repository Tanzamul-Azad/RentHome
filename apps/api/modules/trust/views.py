from typing import Any

from django.db import transaction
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
from common.idempotency import idempotent, require_key
from common.lang import request_lang
from common.parsers import JpegParser, photo_upload, read_photo
from common.permissions import StaffPermission
from common.problems import ApiProblem
from modules.audit import services as audit
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.verification import services as verification

from . import desk, services
from .models import Reason, Status, Topic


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


class QuestionInputSerializer(serializers.Serializer[dict[str, str]]):
    topic = serializers.ChoiceField(Topic.values)
    text = serializers.CharField(min_length=5, max_length=1000)
    replyTo = serializers.CharField(min_length=3, max_length=254)  # noqa: N815


class QuestionView(APIView):
    """Write to the team from the help page. Open to anyone."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=QuestionInputSerializer, responses={201: ReceiptSerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        data = QuestionInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        reference = services.ask(
            data.validated_data["topic"],
            data.validated_data["text"],
            data.validated_data["replyTo"],
            identity.account_id(request.user),
            request_lang(request),
            timezone.now(),
        )
        return Response({"reference": reference}, status=201)


class AdvertisingProposalSerializer(serializers.Serializer[dict[str, str]]):
    organization = serializers.CharField(max_length=100)
    name = serializers.CharField(max_length=80)
    email = serializers.EmailField(max_length=254)
    area = serializers.CharField(max_length=80)
    budget = serializers.CharField(max_length=50, allow_blank=True, default="")
    proposal = serializers.CharField(min_length=10, max_length=600)


class AdvertisingProposalView(APIView):
    """Keep a sponsorship proposal in the staff queue and notify the configured inbox."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=AdvertisingProposalSerializer, responses={201: ReceiptSerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        data = AdvertisingProposalSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        reference = services.advertising_proposal(
            data.validated_data,
            identity.account_id(request.user),
            request_lang(request),
            timezone.now(),
        )
        return Response({"reference": reference}, status=201)


class StaffReportSerializer(serializers.Serializer[dict[str, Any]]):
    reference = serializers.CharField()
    listing = serializers.CharField()
    place = inventory.GlimpseSerializer(allow_null=True)
    reason = serializers.ChoiceField(Reason.values)
    details = serializers.CharField()
    status = serializers.ChoiceField(Status.values)
    decisionNote = serializers.CharField()  # noqa: N815
    # Other open reports about the same place.
    others = serializers.IntegerField()
    createdAt = serializers.DateTimeField()  # noqa: N815
    decidedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815


class StaffReportListSerializer(serializers.Serializer[dict[str, Any]]):
    reports = StaffReportSerializer(many=True)
    # Every open report, also those past the first page.
    open = serializers.IntegerField()


class DecisionInputSerializer(serializers.Serializer[dict[str, Any]]):
    status = serializers.ChoiceField([Status.ACTIONED, Status.DISMISSED])
    # A reason is required, so every decision can be explained later.
    note = serializers.CharField(min_length=3, max_length=1000)
    # Take the place out of search too. Its lister then reads the note as what to correct.
    takeDown = serializers.BooleanField(default=False)  # noqa: N815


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
        return Response({"reports": services.queue(status, 100), "open": services.open_count()})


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
            identity.signed_in_id(request.user),
            timezone.now(),
            take_down=data.validated_data["takeDown"],
        )
        return Response(decided)


class SignalSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.ChoiceField(
        [
            "photo_reused",
            "reported_before",
            "rent_low",
            "rent_high",
            "sent_back_before",
            "few_photos",
            "cost_unknown",
        ]
    )
    listings = serializers.ListField(child=serializers.CharField())
    count = serializers.IntegerField(allow_null=True)
    low = serializers.IntegerField(allow_null=True)
    high = serializers.IntegerField(allow_null=True)


class StaffPlaceSerializer(inventory.PlaceSerializer):
    consent = serializers.BooleanField()
    submittedAt = serializers.DateTimeField(allow_null=True)  # noqa: N815
    lister = serializers.CharField()
    listerName = serializers.CharField(allow_null=True)  # noqa: N815
    listerPhone = serializers.CharField(allow_null=True)  # noqa: N815
    signals = SignalSerializer(many=True)


class ReviewedSerializer(serializers.Serializer[dict[str, Any]]):
    listing = serializers.CharField()
    place = inventory.GlimpseSerializer(allow_null=True)
    decision = serializers.ChoiceField(["approved", "sent_back"])
    reason = serializers.CharField(allow_null=True)
    note = serializers.CharField(allow_blank=True)
    at = serializers.DateTimeField()


class StaffPlaceListSerializer(serializers.Serializer[dict[str, Any]]):
    places = StaffPlaceSerializer(many=True)
    # Every waiting place, also those past the first page.
    waiting = serializers.IntegerField()
    decided = ReviewedSerializer(many=True)


class ReviewInputSerializer(serializers.Serializer[dict[str, Any]]):
    version = serializers.IntegerField(min_value=1)
    decision = serializers.ChoiceField(inventory.Decision.values)
    reason = serializers.ChoiceField(inventory.SentBackReason.values, required=False)
    note = serializers.CharField(max_length=500, allow_blank=True, default="")

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        # The lister has to know what to change.
        if attrs["decision"] == inventory.Decision.SENT_BACK and not attrs.get("reason"):
            raise serializers.ValidationError({"reason": "Say why."}, code="required")
        return attrs


class CheckInputSerializer(serializers.Serializer[dict[str, Any]]):
    kind = serializers.ChoiceField(verification.CheckKind.values)
    passed = serializers.BooleanField()
    version = serializers.IntegerField(min_value=1)


def _private(body: Any, status: int = 200) -> Response:
    """Review answers hold a lister's number, so no browser or proxy keeps a copy."""
    response = Response(body, status=status)
    response["Cache-Control"] = "no-store"
    return response


class PlaceSearchSerializer(serializers.Serializer[dict[str, Any]]):
    query = serializers.CharField(max_length=80)


class StaffPlacesView(APIView):
    """Places waiting for review, longest wait first, and the latest decisions."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.change_listing"

    @extend_schema(responses=StaffPlaceListSerializer)
    def get(self, request: Request) -> Response:
        return _private(
            {
                "places": desk.queue(timezone.now()),
                "waiting": inventory.waiting_count(),
                "decided": inventory.review_decisions(20),
            }
        )


class StaffPlaceSearchView(APIView):
    """Search the whole review queue. A POST for the same reason as the directory's: an owner may
    be searched by phone number, and addresses are logged. It changes nothing."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.change_listing"

    @extend_schema(request=PlaceSearchSerializer, responses=StaffPlaceSerializer(many=True))
    def post(self, request: Request) -> Response:
        data = PlaceSearchSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return _private(desk.find(data.validated_data["query"], timezone.now()))


class StaffPlaceDecisionView(APIView):
    """Approve a place, or send it back with a reason its lister will read."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.change_listing"

    @extend_schema(request=ReviewInputSerializer, responses={204: None})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = ReviewInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        verdict = inventory.Verdict(
            approve=data.validated_data["decision"] == inventory.Decision.APPROVED,
            reviewer=identity.signed_in_id(request.user),
            at=timezone.now(),
            reason=data.validated_data.get("reason", ""),
            note=data.validated_data["note"].strip(),
        )
        inventory.decide_review(public_id, data.validated_data["version"], verdict)
        return Response(status=204)


class StaffPlaceCheckView(APIView):
    """Record a check made today (a visit, the owner's permission), or take one back."""

    permission_classes = [StaffPermission]
    required_permission = "verification.add_check"

    @extend_schema(request=CheckInputSerializer, responses=StaffPlaceSerializer)
    def post(self, request: Request, public_id: str) -> Response:
        self._apply_check(request, public_id)
        return _private(desk.one(public_id, timezone.now()))

    @idempotent
    def _apply_check(self, request: Request, public_id: str) -> Response:
        # Only the receipt is replayed. Staff contact details never enter the replay table.
        data = CheckInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        now = timezone.now()
        kind, passed = data.validated_data["kind"], data.validated_data["passed"]
        with transaction.atomic():
            place = inventory.waiting_place(public_id, lock=True)
            if place["version"] != data.validated_data["version"]:
                raise ApiProblem(409, "VERSION_CONFLICT", currentVersion=place["version"])
            if place["lister"] == identity.signed_in_id(request.user):
                raise ApiProblem(403, "OWN_LISTING")
            if any(item["kind"] == kind for item in place["checks"]) == passed:
                return Response(status=204)
            verification.record_check(public_id, kind, passed, now)
            audit.record(
                identity.signed_in_id(request.user),
                audit.Action.PLACE_CHECKED,
                public_id,
                kind if passed else f"{kind} taken back",
            )
        return Response(status=204)


class StaffPlacePhotoView(APIView):
    """Add a photo our team took at the visit."""

    permission_classes = [StaffPermission]
    required_permission = "inventory.change_listing"
    parser_classes = [JpegParser]

    @extend_schema(
        responses={201: StaffPlaceSerializer}, **photo_upload(inventory.PhotoKind.values)
    )
    def post(self, request: Request, public_id: str) -> Response:
        # The same photo twice is refused as a duplicate, so a retry adds nothing.
        require_key(request)
        data, kind = read_photo(request, inventory.PhotoKind.values)
        inventory.add_visit_photo(public_id, data, kind)
        return _private(desk.one(public_id, timezone.now()), status=201)
