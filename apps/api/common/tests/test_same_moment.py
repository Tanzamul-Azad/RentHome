"""The same request twice at the same moment does its work once."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from django.db import connection

from conftest import Api
from modules.trust.models import Question

BODY = {"topic": "other", "text": "Sent by a double tap.", "replyTo": "rafi@example.com"}
TAPS = 6


@pytest.mark.django_db(transaction=True)
def test_one_key_sent_at_once_does_the_work_once() -> None:
    api = Api()
    api.call("POST", "/v1/questions", {**BODY, "text": "Starts the session."})
    together = Barrier(TAPS)

    def tap(_: int) -> str:
        try:
            same_browser = Api()
            same_browser.client.cookies = api.client.cookies
            together.wait()
            sent = same_browser.call("POST", "/v1/questions", BODY, key="double-tap")
            assert sent.status_code == 201
            return str(sent.json()["reference"])
        finally:
            connection.close()

    with ThreadPoolExecutor(TAPS) as pool:
        references = set(pool.map(tap, range(TAPS)))

    assert len(references) == 1
    assert Question.objects.filter(text=BODY["text"]).count() == 1
