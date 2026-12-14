from django.urls import path

from .views import (
    AccountView,
    OtpRequestView,
    OtpVerifyView,
    PasswordView,
    PreferencesView,
    ProfileView,
    SessionView,
    SignOutView,
    SocialView,
)

urlpatterns = [
    path("auth/session", SessionView.as_view(), name="auth-session"),
    path("auth/otp/request", OtpRequestView.as_view(), name="auth-otp-request"),
    path("auth/otp/verify", OtpVerifyView.as_view(), name="auth-otp-verify"),
    path("auth/password", PasswordView.as_view(), name="auth-password"),
    path("auth/social/<slug:provider>", SocialView.as_view(), name="auth-social"),
    path("auth/signout", SignOutView.as_view(), name="auth-signout"),
    path("me", AccountView.as_view(), name="me"),
    path("me/profile", ProfileView.as_view(), name="me-profile"),
    path("me/preferences", PreferencesView.as_view(), name="me-preferences"),
]
