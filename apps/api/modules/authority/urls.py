from django.urls import path

from .views import ConsentView, GrantsView

urlpatterns = [
    path("me/grants", GrantsView.as_view()),
    path("me/grants/<uuid:pk>/owner-consent", ConsentView.as_view()),
]
