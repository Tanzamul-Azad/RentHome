from django.urls import path

from .views import ListingFacetsView, ListingSearchView, ListingSummaryView

urlpatterns = [
    path("listings", ListingSearchView.as_view(), name="listing-search"),
    path("listings/summary", ListingSummaryView.as_view(), name="listing-summary"),
    path("listings/facets", ListingFacetsView.as_view(), name="listing-facets"),
]
