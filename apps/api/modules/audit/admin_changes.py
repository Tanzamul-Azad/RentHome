"""What staff change in Django Admin goes to the same log as what they do in the web console."""

from typing import Any

from django.contrib.admin.models import LogEntry
from django.contrib.contenttypes.models import ContentType

from modules.identity import services as identity

from . import services


def keep(instance: LogEntry, created: bool, **kwargs: Any) -> None:
    if not created or instance.content_type_id is None:
        return
    kind = ContentType.objects.get_for_id(instance.content_type_id).model
    services.record(
        identity.account_id(instance.user) or "",
        services.Action.ADMIN_CHANGED,
        f"{kind} {instance.object_id}",
        instance.get_change_message(),
    )
