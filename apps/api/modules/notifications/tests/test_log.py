"""The delivery log forgets old messages on schedule."""

from datetime import timedelta

import pytest
from django.utils import timezone

from modules.notifications import services
from modules.notifications.models import Channel, Delivery


@pytest.mark.django_db
def test_the_log_is_kept_180_days() -> None:
    now = timezone.now()
    for template, days in (("old", 181), ("recent", 179)):
        sent = Delivery.objects.create(
            channel=Channel.EMAIL, to_masked="r•••@example.com", template=template
        )
        Delivery.objects.filter(pk=sent.pk).update(sent_at=now - timedelta(days=days))
    assert services.purge_log(now) == 1
    assert Delivery.objects.get().template == "recent"
