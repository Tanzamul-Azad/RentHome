from typing import Any
from uuid import UUID

from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.idempotency import idempotent
from modules.identity import services as identity

from . import services


class GrantSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.UUIDField()
    listing = serializers.CharField()
    agent = serializers.CharField()
    names = serializers.DictField(child=serializers.CharField())
    block = serializers.CharField()
    floor = serializers.IntegerField()
    rent = serializers.IntegerField()
    version = serializers.IntegerField()
    expires = serializers.DateTimeField()
    active = serializers.BooleanField()


class GrantActionSerializer(serializers.Serializer[dict[str, Any]]):
    version = serializers.IntegerField(min_value=1)
    approve = serializers.BooleanField()


class GrantsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=GrantSerializer(many=True))
    def get(self, request: Request) -> Response:
        return Response(
            services.permissions(identity.signed_in_id(request.user)),
            headers={"Cache-Control": "private, no-store"},
        )


class ConsentView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=GrantActionSerializer, responses={204: None})
    @idempotent
    def post(self, request: Request, pk: UUID) -> Response:
        data = GrantActionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.decide(
            pk,
            identity.signed_in_id(request.user),
            data.validated_data["version"],
            data.validated_data["approve"],
            request.session.get("phone_login", 0),
        )
        return Response(status=204)
