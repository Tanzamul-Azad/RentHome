from django.urls import path

from .views import (
    PlaceAvailabilityView,
    PlaceCoverView,
    PlaceListView,
    PlacePhotoListView,
    PlacePhotoView,
    PlaceSubmitView,
    PlaceView,
)

PLACE = "me/places/<slug:public_id>"

urlpatterns = [
    path("me/places", PlaceListView.as_view(), name="me-places"),
    path(PLACE, PlaceView.as_view(), name="me-place"),
    path(f"{PLACE}/submit", PlaceSubmitView.as_view(), name="me-place-submit"),
    path(f"{PLACE}/availability", PlaceAvailabilityView.as_view(), name="me-place-availability"),
    path(f"{PLACE}/photos", PlacePhotoListView.as_view(), name="me-place-photos"),
    path(f"{PLACE}/photos/<int:photo>", PlacePhotoView.as_view(), name="me-place-photo"),
    path(f"{PLACE}/photos/<int:photo>/cover", PlaceCoverView.as_view(), name="me-place-cover"),
]
