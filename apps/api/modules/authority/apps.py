from django.apps import AppConfig


class AuthorityConfig(AppConfig):
    name = "modules.authority"

    def ready(self) -> None:
        from common import events

        from . import services

        events.subscribe(events.ACCOUNT_DELETED, services.forget)
