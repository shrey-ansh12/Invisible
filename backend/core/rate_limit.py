from collections import defaultdict, deque
import math
import threading
import time

from fastapi import HTTPException, Request, status

import core.config as app_config


class InMemorySlidingWindowLimiter:
    """Thread-safe in-memory sliding-window rate limiter for single-worker/dev use.

    Note: Multi-worker production deployments must replace this with a shared backend
    (such as Redis) or enforce rate limits at the reverse-proxy / API gateway layer.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, math.ceil(bucket[0] + window_seconds - now))
                return False, retry_after
            bucket.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = InMemorySlidingWindowLimiter()


def rate_limit(scope: str, max_requests: int | None = None, window_seconds: int | None = None):
    """Return a FastAPI dependency enforcing per-IP sliding-window rate limits."""

    def _dependency(request: Request) -> None:
        if not app_config.RATE_LIMIT_ENABLED:
            return

        if max_requests is not None:
            limit = max_requests
        elif scope == "auth":
            limit = app_config.RATE_LIMIT_AUTH_MAX_REQUESTS
        else:
            limit = app_config.RATE_LIMIT_WRITE_MAX_REQUESTS

        window = (
            window_seconds
            if window_seconds is not None
            else app_config.RATE_LIMIT_WINDOW_SECONDS
        )

        client_host = request.client.host if request.client else "unknown"
        bucket_key = f"{scope}:{request.url.path}:{client_host}"
        allowed, retry_after = rate_limiter.check(bucket_key, limit, window)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please try again later.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency
