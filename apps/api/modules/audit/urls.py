from django.urls import path

from .views import LogView

urlpatterns = [path("staff/log", LogView.as_view(), name="staff-log")]
