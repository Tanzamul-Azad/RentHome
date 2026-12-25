"""The console's People section and the sign-in log."""

from typing import Any

from django.contrib.auth.models import User
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle, ScopedRateThrottle
from rest_framework.views import APIView

from common.idempotency import idempotent, require_key
from common.paging import PAGE, before
from common.permissions import (
    StaffPermission,
    pass_second_step,
    require_second_step,
    second_step_passed,
)

from . import second_step, security, services, staff
from .models import EventKind, Intent, Occupation
from .roles import ROLE_NAMES


class SearchInputSerializer(serializers.Serializer[dict[str, Any]]):
    query = serializers.CharField(max_length=80, allow_blank=True, default="")
    group = serializers.ChoiceField(staff.GROUPS, default="all")
    offset = serializers.IntegerField(min_value=0, max_value=100_000, default=0)


class PersonSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.CharField()
    firstName = serializers.CharField()  # noqa: N815
    lastName = serializers.CharField()  # noqa: N815
    intent = serializers.ChoiceField(Intent.values, allow_null=True)
    phoneMasked = serializers.CharField(allow_null=True)  # noqa: N815
    emailMasked = serializers.CharField(allow_null=True)  # noqa: N815
    since = serializers.DateTimeField()
    suspended = serializers.BooleanField()
    role = serializers.ChoiceField(ROLE_NAMES)


class PeopleSerializer(serializers.Serializer[dict[str, Any]]):
    people = PersonSerializer(many=True)
    total = serializers.IntegerField()


class EventSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.IntegerField()
    at = serializers.DateTimeField()
    account = serializers.CharField(allow_blank=True)
    kind = serializers.ChoiceField(EventKind.values)
    method = serializers.CharField(allow_blank=True)
    network = serializers.CharField(allow_blank=True)


class PersonDetailSerializer(PersonSerializer):
    # Deleted by the person: only the id and what we recorded about it are left.
    erased = serializers.BooleanField()
    occupation = serializers.ChoiceField(Occupation.values, allow_null=True)
    profileComplete = serializers.BooleanField()  # noqa: N815
    google = serializers.BooleanField()
    history = EventSerializer(many=True)
    # What the member of staff asking may do to this account.
    mayChangeAccess = serializers.BooleanField()  # noqa: N815
    mayChangeRole = serializers.BooleanField()  # noqa: N815


class NamedEventSerializer(EventSerializer):
    name = serializers.CharField(allow_null=True)


class SignInsSerializer(serializers.Serializer[dict[str, Any]]):
    events = NamedEventSerializer(many=True)
    next = serializers.IntegerField(allow_null=True)


class PersonContactSerializer(serializers.Serializer[dict[str, Any]]):
    phone = serializers.CharField(allow_null=True)
    email = serializers.CharField(allow_null=True)


class AccessInputSerializer(serializers.Serializer[dict[str, Any]]):
    suspended = serializers.BooleanField()
    reason = serializers.CharField(min_length=3, max_length=500)


class RoleInputSerializer(serializers.Serializer[dict[str, str]]):
    role = serializers.ChoiceField(ROLE_NAMES)


class SecondStepSerializer(serializers.Serializer[dict[str, Any]]):
    passed = serializers.BooleanField()
    ready = serializers.BooleanField(help_text="An authenticator app is already set up.")
    key = serializers.CharField(allow_null=True, help_text="Only until the first correct code.")
    link = serializers.CharField(allow_null=True, help_text="The key as an otpauth:// address.")


class CodeInputSerializer(serializers.Serializer[dict[str, str]]):
    code = serializers.RegexField(r"^[0-9]{6}$")


def _private(body: Any) -> Response:
    response = Response(body)
    response["Cache-Control"] = "no-store"
    return response


def _user(request: Request) -> User:
    assert isinstance(request.user, User)  # StaffPermission ran first
    services.account_of(request.user)
    return request.user


class AnyStaff(BasePermission):
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(request.user.is_authenticated and getattr(request.user, "is_staff", False))


class SecondStepView(APIView):
    """The second step of a staff sign-in: what is asked for, and the code that answers it."""

    permission_classes = [AnyStaff]
    throttle_scope = "auth"

    def get_throttles(self) -> list[BaseThrottle]:
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    @extend_schema(responses=SecondStepSerializer)
    def get(self, request: Request) -> Response:
        return _private(second_step.setup(_user(request), second_step_passed(request)))

    @extend_schema(request=CodeInputSerializer, responses=SecondStepSerializer)
    def post(self, request: Request) -> Response:
        # Not stored for replay: a code works once, and the answer says only that it did.
        require_key(request)
        data = CodeInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        user = _user(request)
        code = data.validated_data["code"]
        second_step.verify(user, code, timezone.now(), security.client_of(request))
        pass_second_step(request)
        return _private(second_step.setup(user, passed=True))


class PeopleView(APIView):
    """Find people. A POST, because what staff type may be a phone number and addresses are
    logged; it changes nothing."""

    permission_classes = [StaffPermission]
    required_permission = "identity.view_account"

    @extend_schema(request=SearchInputSerializer, responses=PeopleSerializer)
    def post(self, request: Request) -> Response:
        data = SearchInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        found = data.validated_data
        return _private(
            staff.directory(found["query"].strip(), found["group"], found["offset"], PAGE)
        )


class PersonView(APIView):
    """One person: who they are to us and their latest sign-ins, contact details masked."""

    permission_classes = [StaffPermission]
    required_permission = "identity.view_account"

    @extend_schema(responses=PersonDetailSerializer)
    def get(self, request: Request, public_id: str) -> Response:
        return _private(staff.one(public_id, _user(request)))


class PersonContactView(APIView):
    """The full number and email. Every look is written to the staff log."""

    permission_classes = [StaffPermission]
    required_permission = "identity.view_account"

    @extend_schema(request=None, responses=PersonContactSerializer)
    def post(self, request: Request, public_id: str) -> Response:
        # Not stored for replay: the answer is personal, and a second look is a second look.
        require_key(request)
        return _private(staff.contact(public_id, services.signed_in_id(request.user)))


class PersonAccessView(APIView):
    """Suspend an account, or allow it again, with the reason."""

    permission_classes = [StaffPermission]
    required_permission = "identity.change_account"

    @extend_schema(request=AccessInputSerializer, responses=PersonDetailSerializer)
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = AccessInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        staff.set_access(
            public_id,
            data.validated_data["suspended"],
            data.validated_data["reason"].strip(),
            _user(request),
            timezone.now(),
        )
        return _private(staff.one(public_id, _user(request)))


class AdminOnly(BasePermission):
    """Giving rights to others stays with admins, whatever a role allows."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        allowed = bool(getattr(request.user, "is_superuser", False))
        if allowed:
            require_second_step(request)
        return allowed


class PersonRoleView(APIView):
    """Give someone a staff role, or take it away."""

    permission_classes = [AdminOnly]

    @extend_schema(request=RoleInputSerializer, responses=PersonDetailSerializer)
    @idempotent
    def post(self, request: Request, public_id: str) -> Response:
        data = RoleInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        staff.set_role(public_id, data.validated_data["role"], _user(request))
        return _private(staff.one(public_id, _user(request)))


class SignInsView(APIView):
    """Everyone's sign-ins, failed tries and locks, with a network prefix only."""

    permission_classes = [StaffPermission]
    required_permission = "identity.view_securityevent"

    @extend_schema(
        parameters=[OpenApiParameter("before", OpenApiTypes.INT)], responses=SignInsSerializer
    )
    def get(self, request: Request) -> Response:
        return _private(staff.sign_ins(before(request), PAGE))
