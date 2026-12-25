from typing import Any
from unittest.mock import Mock

import pytest
from django.db import transaction
from django.utils import timezone

from common import jobs
from common.models import PendingJob
from modules.notifications import services, tasks

pytestmark = pytest.mark.django_db


def test_https_is_an_explicit_opt_in(settings: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    settings.SMS_BACKEND = "https"
    settings.SMS_URL = "https://example.invalid/sms"
    settings.SMS_TOKEN = "synthetic-test"
    assert not services.sms_available()
    settings.SMS_SEND_ENABLED = True
    assert services.sms_available()
    opener = Mock()
    from unittest.mock import MagicMock

    response = MagicMock()
    response.__enter__.return_value.status = 202
    opener.open.return_value = response
    monkeypatch.setattr(services, "build_opener", lambda _: opener)
    services.deliver_sms("01700000000", "Sample message", "test")
    assert opener.open.call_count == 1
    settings.SMS_URL = "http://example.invalid/sms"
    assert not services.sms_available()


def test_outbox_is_durable_and_retryable(settings: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    settings.CELERY_TASK_ALWAYS_EAGER = False
    mock = Mock(side_effect=OSError("offline"))
    monkeypatch.setattr(services, "deliver_email", mock)
    args = ("reader@example.invalid", "subject", "text", "test")
    with transaction.atomic():
        jobs.run_later(tasks.deliver_email, *args)
        transaction.set_rollback(True)
    assert not PendingJob.objects.exists()
    jobs.run_later(tasks.deliver_email, *args)
    assert jobs.drain() == 0
    assert PendingJob.objects.get().attempts == 1
    PendingJob.objects.update(due=timezone.now())
    mock.side_effect = None
    mock.return_value = None
    assert jobs.drain() == 1
    assert jobs.drain() == 0
    assert mock.call_count == 2


def test_eager_rollback_never_sends(
    django_capture_on_commit_callbacks: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    mock = Mock()
    monkeypatch.setattr(tasks.deliver_email, "delay", mock)
    with django_capture_on_commit_callbacks(execute=True), transaction.atomic():
        services.send_email("reader@example.invalid", "subject", "text", "test")
        transaction.set_rollback(True)
    mock.assert_not_called()
