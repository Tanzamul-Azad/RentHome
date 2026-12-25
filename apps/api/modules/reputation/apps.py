from django.apps import AppConfig


class ReputationConfig(AppConfig):
    name = "modules.reputation"
    label = "reputation"
    verbose_name = "Stories from people who used bharaghor"

    def ready(self) -> None:
        from common import events

        from . import services

        events.subscribe(events.ACCOUNT_DELETED, services.withdraw)
