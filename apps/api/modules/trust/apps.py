from django.apps import AppConfig


class TrustConfig(AppConfig):
    name = "modules.trust"
    label = "trust"
    verbose_name = "Reports and questions"

    def ready(self) -> None:
        from common import events

        from . import services

        events.subscribe(events.ACCOUNT_DELETED, services.forget)
