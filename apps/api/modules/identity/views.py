from typing import Literal

from django.contrib.auth import login, logout
from django.contrib.auth.models import User
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.csrf import CsrfProtected
from common.idempotency import idempotent, require_key
from common.problems import ApiProblem

from . import services
from .security import client_of
from .serializers import (
    OtpRequestedSerializer,
    OtpRequestSerializer,
    OtpVerifySerializer,
    PasswordLoginSerializer,
    PreferencesInputSerializer,
    ProfileInputSerializer,
    ProfileSavedSerializer,
    SessionSerializer,
    SignedInSerializer,
)


def request_lang(request: Request) -> Literal["bn", "en"]:
    return "bn" if request.headers.get("Accept-Language", "").startswith("bn") else "en"


def _user(request: Request) -> User:
    user = request.user
    assert isinstance(user, User)
    return user


class AuthView(APIView):
    """Sign-in calls: open to anyone, CSRF-checked, rate-limited per address, keyed."""

    permission_classes = [AllowAny, CsrfProtected]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


@method_decorator(ensure_csrf_cookie, name="get")
class SessionView(APIView):
    """Who is signed in, if anyone. Also sets the `csrftoken` cookie the web sends back."""

    permission_classes = [AllowAny]

    @extend_schema(responses=SessionSerializer, auth=[])
    def get(self, request: Request) -> Response:
        user = request.user
        return Response({"user": services.session_user(user) if isinstance(user, User) else None})


class OtpRequestView(AuthView):
    """Send a 6-digit code by SMS or email."""

    @extend_schema(request=OtpRequestSerializer, responses=OtpRequestedSerializer, auth=[])
    def post(self, request: Request) -> Response:
        require_key(request)
        data = OtpRequestSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        expires_in, resend_in = services.request_code(
            data.validated_data["channel"],
            data.validated_data["to"],
            request_lang(request),
            timezone.now(),
        )
        return Response({"expiresIn": expires_in, "resendIn": resend_in})


class OtpVerifyView(AuthView):
    """Check a code; signs in, creating the account on first use."""

    @extend_schema(request=OtpVerifySerializer, responses=SignedInSerializer, auth=[])
    def post(self, request: Request) -> Response:
        require_key(request)
        data = OtpVerifySerializer(data=request.data)
        data.is_valid(raise_exception=True)
        user, is_new = services.verify_code(
            data.validated_data["channel"],
            data.validated_data["to"],
            data.validated_data["code"],
            request_lang(request),
            timezone.now(),
            client_of(request),
        )
        login(request._request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response({"user": services.session_user(user), "isNew": is_new})


class PasswordView(AuthView):
    """Sign in with an email and password."""

    @extend_schema(request=PasswordLoginSerializer, responses=SignedInSerializer, auth=[])
    def post(self, request: Request) -> Response:
        require_key(request)
        data = PasswordLoginSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        user = services.password_user(
            data.validated_data["email"],
            data.validated_data["password"],
            timezone.now(),
            client_of(request),
        )
        login(request._request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response({"user": services.session_user(user), "isNew": False})


class SocialView(AuthView):
    """Google and Facebook sign-in. Not available until the founder registers the apps."""

    @extend_schema(request=None, responses={503: OpenApiResponse(description="Not set up")})
    def post(self, request: Request, provider: str) -> Response:
        require_key(request)
        raise ApiProblem(503, "PROVIDER_FAILED")


class SignOutView(APIView):
    permission_classes = [AllowAny, CsrfProtected]

    @extend_schema(request=None, responses={204: None})
    def post(self, request: Request) -> Response:
        require_key(request)
        services.signed_out(request.user, timezone.now(), client_of(request))
        logout(request._request)
        return Response(status=204)


class AccountView(APIView):
    """The signed-in person's own account."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def delete(self, request: Request) -> Response:
        """Delete the account: contact details, names, preferences, saved places and alerts are
        erased, and every session ends."""
        require_key(request)
        services.delete_account(_user(request), timezone.now(), client_of(request))
        logout(request._request)
        return Response(status=204)


class ProfileView(APIView):
    """Sign-up step "About you"."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=ProfileInputSerializer, responses=ProfileSavedSerializer)
    @idempotent
    def post(self, request: Request) -> Response:
        data = ProfileInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        user = services.save_profile(_user(request), dict(data.validated_data), timezone.now())
        return Response({"user": user})


class PreferencesView(APIView):
    """Sign-up step "What you're looking for"."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=PreferencesInputSerializer, responses={204: None})
    @idempotent
    def post(self, request: Request) -> Response:
        data = PreferencesInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.save_preferences(_user(request), dict(data.validated_data))
        return Response(status=204)
