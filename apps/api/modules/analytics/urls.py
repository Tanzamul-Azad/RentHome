from django.urls import path

from .views import PilotView

urlpatterns = [path("staff/pilot", PilotView.as_view(), name="staff-pilot")]
