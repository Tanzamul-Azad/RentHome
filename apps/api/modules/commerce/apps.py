from django.apps import AppConfig


class CommerceConfig(AppConfig):
    name = "modules.commerce"
    label = "commerce"
    verbose_name = "Money"

    def ready(self) -> None:
        from .checkout import start_date

        start_date()
