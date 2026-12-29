"""Keeps token maps in memory for a few minutes, so the API can restore replies.

The maps hold real values: never write them to disk or logs.
"""

from __future__ import annotations

import secrets
import threading
import time
from typing import Callable


class SessionStore:
    def __init__(
        self, ttl_seconds: float = 600, max_sessions: int = 1000, clock: Callable[[], float] = time.monotonic
    ) -> None:
        self._ttl = ttl_seconds
        self._max = max_sessions
        self._clock = clock
        self._lock = threading.Lock()  # the API answers several requests at once
        self._items: dict[str, tuple[float, dict[str, str]]] = {}  # id -> (expiry time, map), oldest first

    def save(self, mapping: dict[str, str]) -> str:
        """Keep a map and return a new ID for it that nobody can guess."""
        session_id = secrets.token_urlsafe(24)
        with self._lock:
            self._drop_old()
            while len(self._items) >= self._max:
                del self._items[next(iter(self._items))]
            self._items[session_id] = (self._clock() + self._ttl, mapping)
        return session_id

    def get(self, session_id: str) -> dict[str, str] | None:
        """Return the map, or None if the ID is unknown or too old."""
        with self._lock:
            self._drop_old()
            item = self._items.get(session_id)
        return item[1] if item else None

    def _drop_old(self) -> None:
        now = self._clock()
        while self._items:
            oldest = next(iter(self._items))
            if self._items[oldest][0] > now:
                break
            del self._items[oldest]
