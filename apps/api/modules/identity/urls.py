from django.urls import path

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
]
