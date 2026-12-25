from django.urls import path

from .renter_views import AlertListView, AlertSeenView, AlertView, SavedListView, SavedPlaceView
from .views import (
    DescribeView,
    ImpressionView,
    ListingCountView,
    ListingDetailsView,
    ListingDetailView,
    ListingSearchView,
    ListingSummaryView,
    RentGuideView,
)

urlpatterns = [
    path("search-impressions", ImpressionView.as_view(), name="search-impressions"),
    path("describe-search", DescribeView.as_view(), name="describe-search"),
    path("rent-guide", RentGuideView.as_view(), name="rent-guide"),
    path("listings", ListingSearchView.as_view(), name="listing-search"),
    path("listings/summary", ListingSummaryView.as_view(), name="listing-summary"),
    path("listings/count", ListingCountView.as_view(), name="listing-count"),
    path("listings/details", ListingDetailsView.as_view(), name="listing-details"),
    path("listings/<slug:public_id>", ListingDetailView.as_view(), name="listing-detail"),
    path("me/saved", SavedListView.as_view(), name="me-saved"),
    path("me/saved/<slug:listing>", SavedPlaceView.as_view(), name="me-saved-place"),
    path("me/alerts", AlertListView.as_view(), name="me-alerts"),
    path("me/alerts/<slug:alert>", AlertView.as_view(), name="me-alert"),
    path("me/alerts/<slug:alert>/seen", AlertSeenView.as_view(), name="me-alert-seen"),
]
