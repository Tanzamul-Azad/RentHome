from django.urls import path

from .views import AreaListView

urlpatterns = [path("areas", AreaListView.as_view(), name="areas")]
