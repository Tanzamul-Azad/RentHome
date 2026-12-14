from django.urls import path

from .views import PlaceAvailabilityView, PlaceListView, PlaceSubmitView, PlaceView

urlpatterns = [
    path("me/places", PlaceListView.as_view(), name="me-places"),
    path("me/places/<slug:public_id>", PlaceView.as_view(), name="me-place"),
    path("me/places/<slug:public_id>/submit", PlaceSubmitView.as_view(), name="me-place-submit"),
    path(
        "me/places/<slug:public_id>/availability",
        PlaceAvailabilityView.as_view(),
        name="me-place-availability",
    ),
]
