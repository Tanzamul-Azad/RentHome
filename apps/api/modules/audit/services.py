"""The audit module's public interface: write down what staff did. Call `record` inside the same
transaction as the change, so neither exists without the other."""

from django.utils import timezone

from .models import Action, Entry

__all__ = ["Action", "record"]


def record(actor: str, action: Action, target: str = "", note: str = "") -> None:
    Entry.objects.create(
        at=timezone.now(), actor=actor, action=action, target=target[:80], note=note[:1000]
    )
