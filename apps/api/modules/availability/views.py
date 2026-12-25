from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.csrf import CsrfProtected
from common.idempotency import require_key

from . import services


class LinkSerializer(serializers.Serializer[dict[str, str]]):
    token = serializers.CharField(max_length=200)


class LinkAnswerSerializer(LinkSerializer):
    action = serializers.ChoiceField(["confirm", "rented"])


class LinkPlaceSerializer(serializers.Serializer[dict[str, Any]]):
    category = serializers.CharField()
    block = serializers.CharField()
    rent = serializers.IntegerField()
    photoUrl = serializers.CharField(allow_null=True)  # noqa: N815
    confirmedAt = serializers.DateTimeField()  # noqa: N815


class _LinkView(APIView):
    """Open to anyone holding a link; the token is the permission, sent in the body so it stays
    out of addresses and logs."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "writes"


class LinkLookView(_LinkView):
    """The place a "still vacant?" link is about. Changes nothing."""

    @extend_schema(request=LinkSerializer, responses=LinkPlaceSerializer)
    def post(self, request: Request) -> Response:
        data = LinkSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return Response(services.look(data.validated_data["token"]))


class LinkAnswerView(_LinkView):
    """Answer it: still vacant, or rented. A link answers once."""

    @extend_schema(request=LinkAnswerSerializer, responses={204: None})
    def post(self, request: Request) -> Response:
        # A repeat needs no stored answer: the link is used up by the first one.
        require_key(request)
        data = LinkAnswerSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.answer(data.validated_data["token"], data.validated_data["action"], timezone.now())
        return Response(status=204)
