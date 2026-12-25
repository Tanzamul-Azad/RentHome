from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.idempotency import idempotent
from common.parsers import JpegParser, photo_upload, read_photo
from modules.identity import services as identity

from . import lister
from .models import PhotoKind
from .serializers import (
    AvailabilityChangeSerializer,
    DraftChangeSerializer,
    DraftSerializer,
    PlaceListSerializer,
    PlaceSerializer,
    SubmitSerializer,
)


def _account(request: Request) -> str:
    account = identity.account_id(request.user)
    assert account is not None  # IsAuthenticated ran first
    return account


def _valid(serializer: Any, request: Request) -> dict[str, Any]:
    data = serializer(data=request.data)
    data.is_valid(raise_exception=True)
    validated: dict[str, Any] = dict(data.validated_data)
    return validated


class PlaceListView(APIView):
    """The signed-in lister's places, and starting a new draft."""

    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id="v1_me_places_list", responses=PlaceListSerializer)
    def get(self, request: Request) -> Response:
        return Response({"places": lister.mine(_account(request))})

    @extend_schema(request=DraftSerializer, responses={201: PlaceSerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        place = lister.create(_account(request), _valid(DraftSerializer, request))
        return Response(place, status=201)


class PlaceView(APIView):
    """One of the lister's places. Changes name the version they read."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=PlaceSerializer)
    def get(self, request: Request, public_id: str) -> Response:
        return Response(lister.get(_account(request), public_id))

    @extend_schema(request=DraftChangeSerializer, responses=PlaceSerializer)
    @idempotent
    def patch(self, request: Request, public_id: str) -> Response:
        data = _valid(DraftChangeSerializer, request)
        version = data.pop("version")
        return Response(lister.update(_account(request), public_id, version, data))


class PlaceSubmitView(APIView):
    """Send a finished draft to review."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=SubmitSerializer, responses=PlaceSerializer)
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = _valid(SubmitSerializer, request)
        return Response(
            lister.submit(
                _account(request),
                public_id,
                data["version"],
                timezone.now(),
                data.get("ownerPhone"),
            )
        )


class PlacePhotoListView(APIView):
    """Add a photo to a draft: the JPEG is the request body. Its metadata (position, device,
    time) is removed before it is stored."""

    permission_classes = [IsAuthenticated]
    parser_classes = [JpegParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "writes"

    @extend_schema(responses={201: PlaceSerializer}, **photo_upload(PhotoKind.values))
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data, kind = read_photo(request, PhotoKind.values)
        return Response(lister.add_photo(_account(request), public_id, data, kind), status=201)


class PlacePhotoView(APIView):
    """Remove one photo from a draft."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses=PlaceSerializer)
    @idempotent
    def delete(self, request: Request, public_id: str, photo: int) -> Response:
        return Response(lister.remove_photo(_account(request), public_id, photo))


class PlaceCoverView(APIView):
    """Make one photo the first, the one search shows."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses=PlaceSerializer)
    @idempotent
    def post(self, request: Request, public_id: str, photo: int) -> Response:
        return Response(lister.make_cover(_account(request), public_id, photo))


class PlaceAvailabilityView(APIView):
    """Still vacant, paused, rented, or open again."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=AvailabilityChangeSerializer, responses=PlaceSerializer)
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = _valid(AvailabilityChangeSerializer, request)
        change = lister.Change(action=data["action"], at=timezone.now())
        return Response(
            lister.change_availability(_account(request), public_id, data["version"], change)
        )
