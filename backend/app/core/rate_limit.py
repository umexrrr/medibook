from collections import defaultdict, deque
import time
from fastapi import Request, HTTPException, status


class InMemoryRateLimiter:
    """Simple sliding-window rate limiter per client IP + key."""

    def __init__(self, max_requests: int = 20, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, request: Request, key_prefix: str = "default") -> None:
        client_ip = request.client.host if request.client else "unknown"
        key = f"{key_prefix}:{client_ip}"
        now = time.monotonic()
        window_start = now - self.window_seconds

        dq = self._hits[key]
        while dq and dq[0] < window_start:
            dq.popleft()

        if len(dq) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
            )
        dq.append(now)


auth_rate_limiter = InMemoryRateLimiter(max_requests=30, window_seconds=60)
