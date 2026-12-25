from django.urls import path

from .staff_views import StaffStoriesView, StaffStoryDecisionView
from .views import OwnStoryView, StoriesView

urlpatterns = [
    path("staff/stories", StaffStoriesView.as_view(), name="staff-stories"),
    path(
        "staff/stories/<int:story>/decision", StaffStoryDecisionView.as_view(), name="staff-story"
    ),
    path("stories", StoriesView.as_view(), name="stories"),
    path("me/story", OwnStoryView.as_view(), name="own-story"),
]
