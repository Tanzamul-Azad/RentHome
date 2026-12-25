from django.urls import path

from .views import BookView, ExportView, ReverseView

urlpatterns = [
    path("staff/money", BookView.as_view(), name="staff-money"),
    path("staff/money/export", ExportView.as_view(), name="staff-money-export"),
    path("staff/money/<str:reference>/reverse", ReverseView.as_view(), name="staff-money-reverse"),
]
