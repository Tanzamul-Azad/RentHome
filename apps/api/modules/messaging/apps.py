from django.apps import AppConfig


class MessagingConfig(AppConfig):
    name = "modules.messaging"
    label = "messaging"
    verbose_name = "Messages"

    def ready(self) -> None:
        from common import events

        from . import services

        events.subscribe(events.ACCOUNT_DELETED, services.forget)
