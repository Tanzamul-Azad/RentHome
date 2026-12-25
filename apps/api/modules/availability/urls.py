from django.urls import path

from .views import LinkAnswerView, LinkLookView

urlpatterns = [
    path("vacancy/look", LinkLookView.as_view(), name="vacancy-look"),
    path("vacancy/answer", LinkAnswerView.as_view(), name="vacancy-answer"),
]
