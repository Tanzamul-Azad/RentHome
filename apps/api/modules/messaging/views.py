from datetime import datetime
from typing import Any

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.idempotency import idempotent, require_key
from modules.identity import services as identity

from . import services
from .models import VisitState
from .serializers import (
    BlockSerializer,
    InboxSerializer,
    NumberSerializer,
    TextSerializer,
    ThreadSerializer,
    UnreadSerializer,
    VisitAnswerSerializer,
    VisitTimeSerializer,
)


def _account(request: Request) -> str:
    account = identity.account_id(request.user)
    assert account is not None  # IsAuthenticated ran first
    return account


def _text(request: Request) -> str:
    data = TextSerializer(data=request.data)
    data.is_valid(raise_exception=True)
    text: str = data.validated_data["text"]
    return text


def _visit_time(request: Request) -> datetime:
    data = VisitTimeSerializer(data=request.data)
    data.is_valid(raise_exception=True)
    at: datetime = data.validated_data["at"]
    return at


def _position(request: Request, key: str) -> int:
    raw = request.query_params.get(key, "0")
    return int(raw) if raw.isdecimal() and len(raw) < 16 else 0


class InboxView(APIView):
    """The signed-in person's conversations, latest first."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=InboxSerializer, operation_id="v1_me_messages_list")
    def get(self, request: Request) -> Response:
        return Response(
            {
                "conversations": services.inbox(
                    _account(request), timezone.now(), _position(request, "offset")
                )
            }
        )


class UnreadView(APIView):
    """How many conversations wait to be read, for the dot on the account button."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=UnreadSerializer)
    def get(self, request: Request) -> Response:
        return Response({"conversations": services.unread(_account(request))})


class WriteView(APIView):
    """Shared by the calls that change a conversation: signed in and rate-limited."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "writes"


class ListingMessageView(WriteView):
    """Write to the person who listed a place."""

    @extend_schema(request=TextSerializer, responses={201: ThreadSerializer})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        thread = services.start(_account(request), public_id, _text(request), timezone.now())
        return Response(thread, status=201)


class ListingVisitView(WriteView):
    """Ask the person who listed a place for a time to see it."""

    @extend_schema(request=VisitTimeSerializer, responses={201: ThreadSerializer})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        at = _visit_time(request)
        thread = services.ask_visit(_account(request), public_id, at, timezone.now())
        return Response(thread, status=201)


class ListingNumberView(WriteView):
    """Ask for the lister's number. Only when they agreed to share it; every reveal is recorded
    and there is a daily limit."""

    @extend_schema(request=None, responses=NumberSerializer)
    def post(self, request: Request, public_id: str) -> Response:
        # Not stored for replay like other calls: asking twice changes nothing, and a stored
        # answer would keep a copy of the number.
        require_key(request)
        response = Response(services.reveal(_account(request), public_id, timezone.now()))
        response["Cache-Control"] = "no-store"
        return response


class ThreadView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=ThreadSerializer)
    def get(self, request: Request, public_id: str) -> Response:
        return Response(
            services.thread(
                _account(request), public_id, timezone.now(), _position(request, "before")
            )
        )


class ReplyView(WriteView):
    @extend_schema(request=TextSerializer, responses={201: ThreadSerializer})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        thread = services.reply(_account(request), public_id, _text(request), timezone.now())
        return Response(thread, status=201)


class VisitView(WriteView):
    """Suggest a time to visit, first or instead of the last one."""

    @extend_schema(request=VisitTimeSerializer, responses={201: ThreadSerializer})
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        at = _visit_time(request)
        thread = services.suggest_visit(_account(request), public_id, at, timezone.now())
        return Response(thread, status=201)


class VisitAnswerView(WriteView):
    """Agree to a visit, decline it or cancel it."""

    @extend_schema(
        request=VisitAnswerSerializer,
        responses=ThreadSerializer,
        operation_id="v1_me_messages_visits_answer",
    )
    @idempotent
    def post(self, request: Request, public_id: str, message: int) -> Response:
        data = VisitAnswerSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        state = VisitState(data.validated_data["state"])
        return Response(
            services.answer_visit(_account(request), public_id, message, state, timezone.now())
        )


class ReadView(WriteView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request: Request, public_id: str) -> Response:
        require_key(request)
        services.mark_read(_account(request), public_id, timezone.now())
        return Response(status=204)


class BlockView(WriteView):
    """Stop a conversation, or open it again."""

    @extend_schema(request=BlockSerializer, responses=ThreadSerializer)
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = BlockSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        blocked: Any = data.validated_data["blocked"]
        return Response(
            services.set_blocked(_account(request), public_id, bool(blocked), timezone.now())
        )
