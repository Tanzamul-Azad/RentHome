from django.apps import AppConfig


class InventoryConfig(AppConfig):
    name = "modules.inventory"
    label = "inventory"
    verbose_name = "Listings"

    def ready(self) -> None:
        from common import events

        from . import lister

        events.subscribe(events.ACCOUNT_DELETED, lister.forget)
