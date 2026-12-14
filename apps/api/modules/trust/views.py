from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.csrf import CsrfProtected
from common.idempotency import idempotent
from modules.identity import services as identity

from . import services
from .models import Reason


class ReportInputSerializer(serializers.Serializer[dict[str, str]]):
    listing = serializers.CharField(min_length=1, max_length=80)
    reason = serializers.ChoiceField(Reason.values)
    details = serializers.CharField(max_length=500, allow_blank=True)


class ReceiptSerializer(serializers.Serializer[dict[str, str]]):
    reference = serializers.CharField()


class ReportView(APIView):
    """Report a listing (taken, wrong, a scam, harassment). Open to anyone; one per action."""

    permission_classes = [AllowAny, CsrfProtected]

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
