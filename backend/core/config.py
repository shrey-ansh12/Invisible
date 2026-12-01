import os
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise ValueError("SECRET_KEY is missing from environment configuration")

ALGORITHM = os.getenv("ALGORITHM", "HS256")


def _parse_int_env(name: str, default: str, minimum: int = 1) -> int:
    raw = os.getenv(name, default)
    try:
        value = int(raw)
    except ValueError as exc:
        raise ValueError(f"{name} must be a valid integer") from exc
    if value < minimum:
        raise ValueError(f"{name} must be at least {minimum}")
    return value


ACCESS_TOKEN_EXPIRE_MINUTES = _parse_int_env("ACCESS_TOKEN_EXPIRE_MINUTES", "30", minimum=1)
AGGREGATION_MIN_COHORT_SIZE = _parse_int_env("AGGREGATION_MIN_COHORT_SIZE", "5", minimum=3)

_raw_origins = os.getenv(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ALLOWED_ORIGINS = [
    origin.strip() for origin in _raw_origins.split(",") if origin.strip()
]

RATE_LIMIT_ENABLED = (
    os.getenv("RATE_LIMIT_ENABLED", "true").strip().lower() in {"1", "true", "yes"}
)
RATE_LIMIT_WINDOW_SECONDS = _parse_int_env("RATE_LIMIT_WINDOW_SECONDS", "60", minimum=1)
RATE_LIMIT_AUTH_MAX_REQUESTS = _parse_int_env("RATE_LIMIT_AUTH_MAX_REQUESTS", "10", minimum=1)
RATE_LIMIT_WRITE_MAX_REQUESTS = _parse_int_env("RATE_LIMIT_WRITE_MAX_REQUESTS", "60", minimum=1)
RATE_LIMIT_STORAGE_BACKEND = os.getenv("RATE_LIMIT_STORAGE_BACKEND", "memory").strip().lower()
