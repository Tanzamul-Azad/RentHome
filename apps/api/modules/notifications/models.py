from django.db import models


class Channel(models.TextChoices):
    SMS = "sms"
    EMAIL = "email"


class Delivery(models.Model):
    """One message sent, for support and rate questions. Holds no message text and only a masked
    address, so the log never becomes a copy of people's numbers or codes."""

    channel = models.CharField(max_length=8, choices=Channel.choices)
    to_masked = models.CharField(max_length=80)
    template = models.CharField(max_length=40)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-sent_at"]
        verbose_name_plural = "deliveries"

    def __str__(self) -> str:
        return f"{self.template} by {self.channel} to {self.to_masked}"
