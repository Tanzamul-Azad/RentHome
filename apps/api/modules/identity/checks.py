from typing import Any

from django.conf import settings
from django.core.checks import Error, register


@register()
def fixed_code_only_in_development(**kwargs: Any) -> list[Error]:
    """A fixed sign-in code (for browser tests) must never reach a real deployment."""
    if settings.AUTH_TEST_CODE and not settings.DEBUG:
        return [Error("AUTH_TEST_CODE is set with DEBUG off.", id="identity.E001")]
    return []
