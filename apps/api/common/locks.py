"""Doing one thing at a time, even when the same request arrives twice at the same moment.

PostgreSQL advisory locks: named by what they protect, held across every API process, and let go
by the database itself if a process dies.
"""

import hashlib
from collections.abc import Iterator
from contextlib import contextmanager

from django.db import connection


def _number(name: str) -> int:
    return int.from_bytes(hashlib.sha256(name.encode()).digest()[:8], signed=True)


def _call(function: str, name: str) -> None:
    with connection.cursor() as cursor:
        cursor.execute(f"SELECT {function}(%s)", [_number(name)])


def until_commit(name: str) -> None:
    """Wait for anyone else holding `name`, then hold it until this transaction ends."""
    _call("pg_advisory_xact_lock", name)


@contextmanager
def alone(name: str) -> Iterator[None]:
    """Hold `name` for a block that runs its own transactions."""
    _call("pg_advisory_lock", name)
    try:
        yield
    finally:
        _call("pg_advisory_unlock", name)
