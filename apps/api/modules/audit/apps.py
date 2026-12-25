from django.apps import AppConfig


class AuditConfig(AppConfig):
    name = "modules.audit"
    label = "audit"
    verbose_name = "Staff log"

    def ready(self) -> None:
        from django.contrib.admin.models import LogEntry
        from django.db.models.signals import post_save

        from .admin_changes import keep

        post_save.connect(keep, sender=LogEntry, dispatch_uid="audit.admin_changes")
