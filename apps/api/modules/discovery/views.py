from dataclasses import asdict
from typing import Any
from urllib.parse import urlencode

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
from common.problems import ApiProblem
from modules.analytics import services as analytics
from modules.geo import services as geo

from . import describe, services
from .cache import public_answer
from .params import parse_page, parse_query, read_query
from .serializers import (
    DescribedSearchSerializer,
    ListingDetailListSerializer,
    ListingDetailSerializer,
    RentGuideSerializer,
    SearchCountSerializer,
    SearchResultSerializer,
    SearchSummarySerializer,
)

_FILTERS = [
    OpenApiParameter(
        "type",
        OpenApiTypes.STR,
        description="seat, room, mess or flat; several separated by commas.",
    ),
    OpenApiParameter("area", OpenApiTypes.STR, description="An area; several separated by commas."),
    OpenApiParameter(
        "near",
        OpenApiTypes.STR,
        enum=geo.LANDMARK_SLUGS,
        description="Within 30 minutes of a landmark, by the usual way there.",
    ),
    OpenApiParameter("max", OpenApiTypes.INT, description="Highest monthly total, in taka."),
    OpenApiParameter("women", OpenApiTypes.STR, enum=["1", "open"]),
    OpenApiParameter("men", OpenApiTypes.STR, enum=["1", "open"]),
    OpenApiParameter("by", OpenApiTypes.DATE, description="Available on or before this date."),
    OpenApiParameter(
        "has", OpenApiTypes.STR, description="Comma-separated features, all required."
    ),
    OpenApiParameter("sort", OpenApiTypes.STR, enum=["fresh", "price"]),
    OpenApiParameter("unknown", OpenApiTypes.STR, enum=["1"], description="Include lower bounds."),
]
_PAGING = [
    OpenApiParameter("offset", OpenApiTypes.INT),
    OpenApiParameter("limit", OpenApiTypes.INT, description="At most 100; 24 by default."),
]


class ListingSearchView(APIView):
    """Vacant places confirmed recently, newest confirmation first or cheapest first."""

    permission_classes = [AllowAny]

    @extend_schema(
        operation_id="v1_listings_search",
        parameters=_FILTERS + _PAGING,
        responses=SearchResultSerializer,
        auth=[],
    )
    def get(self, request: Request) -> Response:
        return public_answer(request, lambda: self._page(request))

    def _page(self, request: Request) -> dict[str, Any]:
        query = parse_query(request.query_params, geo.area_slugs())
        offset, limit = parse_page(request.query_params)
        page = services.search(query, timezone.now(), offset, limit)
        return {
            "results": page.cards,
            "total": page.total,
            "hiddenByUnknown": page.hidden_by_unknown,
        }


class ListingSummaryView(APIView):
    """About all the places a search matches: map markers by block, the oldest confirmation, and
    how many places would match without each filter in use."""

    permission_classes = [AllowAny]

    @extend_schema(parameters=_FILTERS, responses=SearchSummarySerializer, auth=[])
    def get(self, request: Request) -> Response:
        return public_answer(request, lambda: self._summary(request))

    def _summary(self, request: Request) -> dict[str, Any]:
        query = parse_query(request.query_params, geo.area_slugs())
        summary = services.summary(query, timezone.now())
        oldest = summary.oldest_confirmed_at
        return {
            "blocks": [
                {
                    "block": block.block,
                    "count": block.count,
                    "monthly": block.monthly,
                    "monthlyIsPartial": block.monthly_is_partial,
                    "firstIndex": block.first_index,
                    "firstId": block.first_id,
                    "confirmedAt": services.iso(block.confirmed_at),
                }
                for block in summary.blocks
            ],
            "oldestConfirmedAt": services.iso(oldest) if oldest else None,
            "countsWithout": summary.counts_without,
            "availability": summary.availability,
        }


class ListingCountView(APIView):
    """How many places a search finds, so the filter sheet can say it before anything opens."""

    permission_classes = [AllowAny]

    @extend_schema(parameters=_FILTERS, responses=SearchCountSerializer, auth=[])
    def get(self, request: Request) -> Response:
        return public_answer(request, lambda: self._count(request))

    def _count(self, request: Request) -> dict[str, int]:
        query = parse_query(request.query_params, geo.area_slugs())
        return {"total": services.count(query, timezone.now())}


class ListingDetailView(APIView):
    """One place search shows: card, photos, facts, rules, commutes and the lister's first name."""

    permission_classes = [AllowAny]

    @extend_schema(responses=ListingDetailSerializer, auth=[])
    def get(self, request: Request, public_id: str) -> Response:
        def build() -> dict[str, Any]:
            found = services.detail(public_id, timezone.now())
            if found is None:
                raise ApiProblem(404, "NOT_FOUND")
            return found

        return public_answer(request, build)


class WordsInputSerializer(serializers.Serializer[dict[str, str]]):
    q = serializers.CharField(max_length=200)


class ImpressionInputSerializer(serializers.Serializer[dict[str, str]]):
    filters = serializers.CharField(max_length=500)


class ImpressionView(APIView):
    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "writes"

    @extend_schema(request=ImpressionInputSerializer, responses={204: None}, auth=[])
    @idempotent
    def post(self, request: Request) -> Response:
        data = ImpressionInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        query = read_query(data.validated_data["filters"], geo.area_slugs())
        if query.is_filtered:
            analytics.record_search(services.count(query, timezone.now()), timezone.localdate())
        return Response(status=204)


class DescribeView(APIView):
    """Translate a private sentence into shareable filters."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "assistant"

    @extend_schema(request=WordsInputSerializer, responses=DescribedSearchSerializer, auth=[])
    def post(self, request: Request) -> Response:
        require_key(request)
        data = WordsInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        found = describe.understand(data.validated_data["q"], geo.areas(), timezone.localdate())
        response = Response({"params": urlencode(found.params), "unused": found.unused})
        response["Cache-Control"] = "private, no-store"
        return response


class RentGuideView(APIView):
    """What similar places cost now: the middle half of their full monthly totals. `range` is
    null when too few are listed to say."""

    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                "type", OpenApiTypes.STR, enum=["seat", "room", "mess", "flat"], required=True
            ),
            OpenApiParameter("area", OpenApiTypes.STR),
            OpenApiParameter("not", OpenApiTypes.STR, description="A listing id to leave out."),
        ],
        responses=RentGuideSerializer,
        auth=[],
    )
    def get(self, request: Request) -> Response:
        query = parse_query(request.query_params, geo.area_slugs())
        if len(query.categories) != 1:
            raise ApiProblem(400, "VALIDATION", errors=[{"field": "type", "code": "required"}])
        (category,) = query.categories
        area = query.areas[0] if len(query.areas) == 1 else None

        def build() -> dict[str, Any]:
            found = services.rent_guide(
                category, area, timezone.now(), request.query_params.get("not", "")
            )
            return {"range": asdict(found) if found else None}

        return public_answer(request, build)


MAX_IDS = 100


class ListingDetailsView(APIView):
    """Several places at once (a saved list), in the order asked; ones no longer shown are left
    out."""

    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[OpenApiParameter("ids", OpenApiTypes.STR, description="Comma-separated.")],
        responses=ListingDetailListSerializer,
        auth=[],
    )
    def get(self, request: Request) -> Response:
        ids = [i for i in (request.query_params.get("ids") or "").split(",") if i][:MAX_IDS]
        return public_answer(request, lambda: {"listings": services.details(ids, timezone.now())})
