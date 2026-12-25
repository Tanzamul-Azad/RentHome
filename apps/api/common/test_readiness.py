from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from django.test import Client
from django.utils import timezone


@pytest.mark.django_db
def test_remote_heartbeat(client: Client, settings: Any) -> None:
    settings.MEDIA_ROOT = Path.cwd()
    settings.BACKUP_MARKER = "latest"
    with patch.object(Path, "read_text", side_effect=FileNotFoundError):
        assert client.get("/v1/ready").status_code == 503
    now = int(timezone.now().timestamp())
    with patch.object(Path, "read_text", return_value=str(now - 901)):
        assert client.get("/v1/ready").status_code == 503
    with patch.object(Path, "read_text", return_value=str(now)):
        assert client.get("/v1/ready").status_code == 200
