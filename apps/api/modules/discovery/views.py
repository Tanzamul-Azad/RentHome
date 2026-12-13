from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.geo import services as geo

from . import services
from .params import parse_page, parse_query
from .serializers import SearchResultSerializer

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
    OpenApiParameter("offset", OpenApiTypes.INT),
    OpenApiParameter("limit", OpenApiTypes.INT, description="At most 100; 20 by default."),
]


class ListingSearchView(APIView):
    """Vacant places confirmed recently, newest confirmation first or cheapest first."""

    permission_classes = [AllowAny]

    @extend_schema(parameters=_FILTERS, responses=SearchResultSerializer, auth=[])
    def get(self, request: Request) -> Response:
        query = parse_query(request.query_params, geo.area_slugs())
        offset, limit = parse_page(request.query_params)
        page = services.search(query, timezone.now(), offset, limit)
        return Response(
            {"results": page.cards, "total": page.total, "hiddenByUnknown": page.hidden_by_unknown}
        )
