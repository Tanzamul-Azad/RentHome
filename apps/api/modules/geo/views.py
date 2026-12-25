from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .serializers import AreaSerializer


class AreaListView(APIView):
    """The areas and blocks people can search in."""

    permission_classes = [AllowAny]

    @extend_schema(responses=AreaSerializer(many=True), auth=[])
    def get(self, request: Request) -> Response:
        response = Response([AreaSerializer(area).data for area in services.areas()])
        response["Cache-Control"] = "public, max-age=3600"
        return response
