from django.urls import path

from .views import BookView, CheckoutView, ExportView, ReverseView

urlpatterns = [
    path("me/places/<slug:listing>/checkout", CheckoutView.as_view()),
    path("staff/money", BookView.as_view(), name="staff-money"),
    path("staff/money/export", ExportView.as_view(), name="staff-money-export"),
    path("staff/money/<str:reference>/reverse", ReverseView.as_view(), name="staff-money-reverse"),
]
