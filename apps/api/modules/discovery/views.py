from typing import Any

from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.problems import ApiProblem
from modules.geo import services as geo

from . import services
from .cache import public_answer
from .params import parse_page, parse_query
from .serializers import (
    FacetListSerializer,
    ListingDetailListSerializer,
    ListingDetailSerializer,
    SearchResultSerializer,
    SearchSummarySerializer,
)

_FILTERS = [
    OpenApiParameter("type", OpenApiTypes.STR, enum=["seat", "room", "mess", "flat"]),
    OpenApiParameter("area", OpenApiTypes.STR),
    OpenApiParameter("max", OpenApiTypes.INT, description="Highest monthly total, in taka."),
    OpenApiParameter("women", OpenApiTypes.STR, enum=["1"]),
    OpenApiParameter("men", OpenApiTypes.STR, enum=["1"]),
    OpenApiParameter("by", OpenApiTypes.DATE, description="Available on or before this date."),
    OpenApiParameter(
        "has", OpenApiTypes.STR, description="Comma-separated features, all required."
    ),
    OpenApiParameter("sort", OpenApiTypes.STR, enum=["fresh", "price"]),
    OpenApiParameter("unknown", OpenApiTypes.STR, enum=["1"], description="Include lower bounds."),
]
_PAGING = [
    OpenApiParameter("offset", OpenApiTypes.INT),
    OpenApiParameter("limit", OpenApiTypes.INT, description="At most 100; 20 by default."),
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
                }
                for block in summary.blocks
            ],
            "oldestConfirmedAt": services.iso(oldest) if oldest else None,
            "countsWithout": summary.counts_without,
        }


class ListingFacetsView(APIView):
    """One anonymous row per listed place of a type, so the filter sheet can count matches for
    any mix of its filters without asking again."""

    permission_classes = [AllowAny]

    @extend_schema(parameters=_FILTERS[:1], responses=FacetListSerializer, auth=[])
    def get(self, request: Request) -> Response:
        return public_answer(request, lambda: self._facets(request))

    def _facets(self, request: Request) -> dict[str, Any]:
        category = parse_query(request.query_params, set()).category
        facets = services.facets(category, timezone.now())
        return {
            "facets": [
                {
                    "area": facet.area,
                    "monthly": facet.monthly,
                    "monthlyIsPartial": facet.monthly_is_partial,
                    "gender": facet.gender,
                    "availableFrom": facet.available_from.isoformat(),
                    "features": facet.features,
                }
                for facet in facets
            ]
        }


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
