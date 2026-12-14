from django.urls import path

from .renter_views import AlertListView, SavedListView, SavedPlaceView
from .views import (
    ListingDetailsView,
    ListingDetailView,
    ListingFacetsView,
    ListingSearchView,
    ListingSummaryView,
)

urlpatterns = [
    path("listings", ListingSearchView.as_view(), name="listing-search"),
    path("listings/summary", ListingSummaryView.as_view(), name="listing-summary"),
    path("listings/facets", ListingFacetsView.as_view(), name="listing-facets"),
    path("listings/details", ListingDetailsView.as_view(), name="listing-details"),
    path("listings/<slug:public_id>", ListingDetailView.as_view(), name="listing-detail"),
    path("me/saved", SavedListView.as_view(), name="me-saved"),
    path("me/saved/<slug:listing>", SavedPlaceView.as_view(), name="me-saved-place"),
    path("me/alerts", AlertListView.as_view(), name="me-alerts"),
]
