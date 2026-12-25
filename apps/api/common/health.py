from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import DatabaseError, connection
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthView(APIView):
    """For the load balancer and Docker: the process answers and the database is reachable."""

    permission_classes = [AllowAny]
    authentication_classes: list[type] = []

    @extend_schema(
        responses=inline_serializer("Health", {"status": serializers.CharField()}),
        auth=[],
    )
    def get(self, request: Request) -> Response:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"status": "ok"})


class ReadyView(HealthView):
    """Redacted dependency probe. Do not expose exceptions or operational details."""

    @extend_schema(responses={200: None, 503: None}, auth=[])
    def get(self, request: Request) -> Response:
        headers = {"Cache-Control": "no-store"}
        try:
            call_command("release_health", stdout=StringIO())
        except (CommandError, DatabaseError, OSError, ValueError):
            return Response(status=503, headers=headers)
        return Response(status=200, headers=headers)
