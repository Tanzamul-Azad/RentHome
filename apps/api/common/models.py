import uuid

from django.db import models


class IdempotencyRecord(models.Model):
    """The answer to one state-changing request, replayed when the same key is sent again."""

    # Who sent it: a signed-in account ("u:<id>") or a browser session ("s:<key>").
    scope = models.CharField(max_length=80)
    key = models.CharField(max_length=64)
    fingerprint = models.CharField(max_length=64, default="")
    method = models.CharField(max_length=8)
    path = models.CharField(max_length=200)
    status = models.PositiveSmallIntegerField()
    body = models.JSONField(null=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["scope", "key"], name="idempotency_scope_key"),
        ]

    def __str__(self) -> str:
        return f"{self.scope} {self.key}"


class PendingJob(models.Model):
    """Only pending work has a payload. Successful jobs are removed in the same transaction."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.CharField(max_length=160)
    arguments = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
    due = models.DateTimeField(db_index=True)
    attempts = models.PositiveIntegerField(default=0)

    def __str__(self) -> str:
        return f"{self.task} {self.pk}"
