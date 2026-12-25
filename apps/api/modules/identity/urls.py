from django.urls import path

from .staff_views import (
    PeopleView,
    PersonAccessView,
    PersonContactView,
    PersonRoleView,
    PersonView,
    SecondStepView,
    SignInsView,
)
from .views import (
    AccountView,
    GoogleCallbackView,
    GoogleStartView,
    OtpRequestView,
    OtpVerifyView,
    PasswordView,
    PreferencesView,
    ProfileView,
    SessionView,
    SignInMethodsView,
    SignOutView,
)

PERSON = "staff/people/<slug:public_id>"

urlpatterns = [
    path("auth/session", SessionView.as_view(), name="auth-session"),
    path("auth/otp/request", OtpRequestView.as_view(), name="auth-otp-request"),
    path("auth/otp/verify", OtpVerifyView.as_view(), name="auth-otp-verify"),
    path("auth/password", PasswordView.as_view(), name="auth-password"),
    path("auth/methods", SignInMethodsView.as_view(), name="auth-methods"),
    path("auth/social/google", GoogleStartView.as_view(), name="auth-google"),
    path("auth/social/google/callback", GoogleCallbackView.as_view(), name="auth-google-callback"),
    path("auth/signout", SignOutView.as_view(), name="auth-signout"),
    path("me", AccountView.as_view(), name="me"),
    path("me/profile", ProfileView.as_view(), name="me-profile"),
    path("me/preferences", PreferencesView.as_view(), name="me-preferences"),
    path("staff/second-step", SecondStepView.as_view(), name="staff-second-step"),
    path("staff/people", PeopleView.as_view(), name="staff-people"),
    path(PERSON, PersonView.as_view(), name="staff-person"),
    path(f"{PERSON}/contact", PersonContactView.as_view(), name="staff-person-contact"),
    path(f"{PERSON}/access", PersonAccessView.as_view(), name="staff-person-access"),
    path(f"{PERSON}/role", PersonRoleView.as_view(), name="staff-person-role"),
    path("staff/sign-ins", SignInsView.as_view(), name="staff-sign-ins"),
]
