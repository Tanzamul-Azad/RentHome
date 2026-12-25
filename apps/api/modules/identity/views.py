import logging
from typing import Literal
from urllib.parse import urlencode

from django.contrib.auth import login, logout
from django.contrib.auth.models import User
from django.http import HttpResponse, HttpResponseRedirect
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
from common.lang import request_lang
from common.problems import ApiProblem

from . import google, services
from .security import client_of
from .serializers import (
    AccountDetailsSerializer,
    AccountEditSerializer,
    OtpRequestedSerializer,
    OtpRequestSerializer,
    OtpVerifySerializer,
    PasswordLoginSerializer,
    PreferencesInputSerializer,
    ProfileInputSerializer,
    ProfileSavedSerializer,
    SessionSerializer,
    SignedInSerializer,
    SignInMethodsSerializer,
    SocialStartedSerializer,
    SocialStartSerializer,
)

logger = logging.getLogger(__name__)

# Where the visitor's session keeps a Google sign-in on its way.
GOOGLE_FLOW = "google_sign_in"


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
        request.session["phone_login"] = (
            int(timezone.now().timestamp()) if data.validated_data["channel"] == "sms" else 0
        )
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
        request.session.pop("phone_login", None)
        return Response({"user": services.session_user(user), "isNew": False})


class SignInMethodsView(APIView):
    """The ways to sign in that work right now, so the page never offers one that cannot."""

    permission_classes = [AllowAny]

    @extend_schema(responses=SignInMethodsSerializer, auth=[])
    def get(self, request: Request) -> Response:
        return Response({"methods": services.sign_in_methods()})


class GoogleStartView(AuthView):
    """Start signing in with Google: the answer holds the address to open."""

    @extend_schema(request=SocialStartSerializer, responses=SocialStartedSerializer, auth=[])
    def post(self, request: Request) -> Response:
        require_key(request)
        data = SocialStartSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        if not google.available():
            raise ApiProblem(503, "PROVIDER_FAILED")
        url, flow = google.begin(request_lang(request), data.validated_data["next"], timezone.now())
        request._request.session[GOOGLE_FLOW] = flow
        return Response({"url": url})


class GoogleCallbackView(APIView):
    """Google sends the browser here. Whatever happens, the person lands on our sign-in page:
    signed in, or told why not. Each sign-in is used once."""

    permission_classes = [AllowAny]

    @extend_schema(responses={302: OpenApiResponse(description="To the sign-in page")}, auth=[])
    def get(self, request: Request) -> HttpResponse:
        flow = request._request.session.pop(GOOGLE_FLOW, None)
        problem = self._sign_in(request, flow)
        query = {"google": problem or "done"}
        if flow and flow["next"]:
            query["next"] = flow["next"]
        lang = flow["lang"] if flow else "en"
        response = HttpResponseRedirect(f"/{lang}/signin?{urlencode(query)}")
        response["Cache-Control"] = "no-store"
        return response

    def _sign_in(self, request: Request, flow: google.Flow | None) -> str | None:
        """Sign the person in, or say in one word what stopped it."""
        if request.query_params.get("error") == "access_denied":
            return "cancelled"
        if flow is None:
            return "failed"
        now = timezone.now()
        try:
            person = google.finish(
                flow,
                request.query_params.get("state", ""),
                request.query_params.get("code", ""),
                now,
            )
            lang: Literal["bn", "en"] = "bn" if flow["lang"] == "bn" else "en"
            user, _ = services.google_user(person, lang, now, client_of(request))
        except google.GoogleError as error:
            logger.warning("Google sign-in: %s", error)
            return "failed"
        except ApiProblem as refused:
            return {"ACCOUNT_SUSPENDED": "suspended", "EMAIL_NOT_VOUCHED": "email"}.get(
                refused.problem_code, "failed"
            )
        login(request._request, user, backend="django.contrib.auth.backends.ModelBackend")
        request.session.pop("phone_login", None)
        return None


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

    @extend_schema(responses=AccountDetailsSerializer)
    def get(self, request: Request) -> Response:
        return Response(services.details(_user(request)))

    @extend_schema(request=AccountEditSerializer, responses=AccountDetailsSerializer)
    @idempotent
    def patch(self, request: Request) -> Response:
        data = AccountEditSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return Response(services.edit_details(_user(request), dict(data.validated_data)))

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
    """What the person is looking for: asked at sign-up, changed in settings."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=PreferencesInputSerializer, responses=AccountDetailsSerializer)
    @idempotent
    def post(self, request: Request) -> Response:
        data = PreferencesInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.save_preferences(_user(request), dict(data.validated_data))
        return Response(services.details(_user(request)))
