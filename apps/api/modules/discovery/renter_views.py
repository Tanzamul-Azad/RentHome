from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.idempotency import idempotent, require_key
from modules.identity import services as identity

from . import renter


class SavedIdsSerializer(serializers.Serializer[dict[str, object]]):
    ids = serializers.ListField(child=serializers.CharField())


class ChannelsSerializer(serializers.Serializer[dict[str, bool]]):
    sms = serializers.BooleanField()
    email = serializers.BooleanField()

    def validate(self, attrs: dict[str, bool]) -> dict[str, bool]:
        if not (attrs["sms"] or attrs["email"]):
            raise serializers.ValidationError("Choose a channel.", code="NO_CHANNEL")
        return attrs


class AlertInputSerializer(serializers.Serializer[dict[str, object]]):
    query = serializers.CharField(max_length=500, allow_blank=True)
    channels = ChannelsSerializer()
    frequency = serializers.ChoiceField(["instant", "daily"])


class AlertSerializer(AlertInputSerializer):
    id = serializers.CharField()
    createdAt = serializers.DateTimeField()  # noqa: N815
    newPlaces = serializers.ListField(child=serializers.CharField())  # noqa: N815


class AlertListSerializer(serializers.Serializer[dict[str, object]]):
    alerts = AlertSerializer(many=True)


def _account(request: Request) -> str:
    account = identity.account_id(request.user)
    assert account is not None  # IsAuthenticated ran first
    return account


class SavedListView(APIView):
    """The signed-in renter's saved places, newest first."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=SavedIdsSerializer)
    def get(self, request: Request) -> Response:
        return Response({"ids": renter.saved_ids(_account(request))})


class SavedPlaceView(APIView):
    """Save or unsave one place. Both are safe to repeat."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def put(self, request: Request, listing: str) -> Response:
        require_key(request)
        renter.save(_account(request), listing)
        return Response(status=204)

    @extend_schema(request=None, responses={204: None})
    def delete(self, request: Request, listing: str) -> Response:
        require_key(request)
        renter.unsave(_account(request), listing)
        return Response(status=204)


class AlertListView(APIView):
    """New-match alerts: one per search."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=AlertListSerializer)
    def get(self, request: Request) -> Response:
        return Response({"alerts": renter.alerts(_account(request), timezone.now())})

    @extend_schema(request=AlertInputSerializer, responses={201: AlertSerializer})
    @idempotent
    def post(self, request: Request) -> Response:
        data = AlertInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        channels = data.validated_data["channels"]
        alert = renter.set_alert(
            _account(request),
            data.validated_data["query"],
            channels["sms"],
            channels["email"],
            data.validated_data["frequency"],
            timezone.now(),
        )
        return Response(alert, status=201)


class AlertView(APIView):
    """One alert of the signed-in person."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def delete(self, request: Request, alert: str) -> Response:
        require_key(request)
        renter.stop_alert(_account(request), alert)
        return Response(status=204)


class AlertSeenView(APIView):
    """The person opened what an alert found, so it is no longer new to them."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def put(self, request: Request, alert: str) -> Response:
        require_key(request)
        renter.seen(_account(request), alert)
        return Response(status=204)
