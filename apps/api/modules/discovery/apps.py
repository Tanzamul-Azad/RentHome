from django.apps import AppConfig


class DiscoveryConfig(AppConfig):
    name = "modules.discovery"
    label = "discovery"
    verbose_name = "Search"

    def ready(self) -> None:
        from common import events

        from . import renter, services

        events.subscribe(events.LISTING_CHANGED, services.refresh)
        events.subscribe(events.CHECKS_CHANGED, services.refresh)
        events.subscribe(events.ACCOUNT_CHANGED, services.refresh_lister)
        events.subscribe(events.PLACE_OPENED, renter.place_opened)
        events.subscribe(events.PLACE_CLOSED, renter.place_closed)
        events.subscribe(events.ACCOUNT_DELETED, renter.forget)
