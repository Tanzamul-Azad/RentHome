"""Sends search reads to a read replica when one is configured (DATABASE_REPLICA_URL).

Only the public projection is read there: it is rebuilt from the primary's own changes, a second
of replica lag only delays a new place in search, and nothing written in the same request is
read back from it. Everything else, and every write and migration, uses the primary.
"""

from typing import Any

from django.conf import settings
from django.db.models import Model

REPLICA_MODELS = {("discovery", "discoverableunit")}


class ReplicaRouter:
    def db_for_read(self, model: type[Model], **hints: Any) -> str | None:
        meta = model._meta
        if "replica" in settings.DATABASES and (meta.app_label, meta.model_name) in REPLICA_MODELS:
            return "replica"
        return None

    def db_for_write(self, model: type[Model], **hints: Any) -> str | None:
        return "default"

    def allow_relation(self, obj1: Model, obj2: Model, **hints: Any) -> bool | None:
        return True

    def allow_migrate(self, db: str, app_label: str, **hints: Any) -> bool:
        return db == "default"
