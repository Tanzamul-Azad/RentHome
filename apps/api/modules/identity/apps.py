from django.apps import AppConfig


class IdentityConfig(AppConfig):
    name = "modules.identity"
    label = "identity"
    verbose_name = "Accounts"

    def ready(self) -> None:
        from django.db.models.signals import post_migrate

        from . import checks  # noqa: F401  (registers the system check)
        from .roles import ensure_roles

        # After every app's permissions exist (post_migrate runs once per app, so the last run
        # sees them all).
        post_migrate.connect(ensure_roles, dispatch_uid="identity.ensure_roles")
