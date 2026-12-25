from django.urls import path

from .views import OverviewView, PilotView

urlpatterns = [
    path("staff/pilot", PilotView.as_view(), name="staff-pilot"),
    path("staff/overview", OverviewView.as_view(), name="staff-overview"),
]
