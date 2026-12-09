
from contextlib import asynccontextmanager
import logging
import os
from pathlib import Path
import subprocess
import sys

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from core.config import CORS_ALLOWED_ORIGINS
from database import engine
from routers.auth import router as auth_router
from routers.profile import router as profile_router
from routers.checkin import router as checkin_router
from routers.support_request import router as support_request_router
from routers.community import router as community_router
from routers.resource import router as resource_router
from routers.membership import router as membership_router
from routers.privacy import router as privacy_router
from routers.matching import router as matching_router
from routers.intelligence import router as intelligence_router
from routers.impact import router as impact_router
from routers.charity_event import router as charity_event_router

logger = logging.getLogger(__name__)
BACKEND_DIR = Path(__file__).resolve().parent


def _should_auto_migrate() -> bool:
    """Enable automatic startup migrations on Render or when explicitly configured."""
    return (
        os.getenv("RENDER", "").strip().lower() in {"1", "true", "yes"}
        or os.getenv("AUTO_RUN_MIGRATIONS", "").strip().lower() in {"1", "true", "yes"}
    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if _should_auto_migrate():
        logger.info("Running Alembic database migrations on startup")
        result = subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=str(BACKEND_DIR),
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0:
            logger.error("Startup Alembic migration failed (exit %s)", result.returncode)
            raise RuntimeError("Startup database migration failed")
        logger.info("Startup Alembic migrations completed")
    yield


app = FastAPI(
    title="INVISIBLE API",
    description="Privacy-first community connection platform",
    version="1.0.0",
    lifespan=lifespan,
)

def _sanitized_internal_error_response(request: Request, exc: Exception) -> JSONResponse:
    """Log exception type without sensitive details and return a generic 500 response."""
    logger.error("Unhandled server error (%s) on %s", type(exc).__name__, request.url.path)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal error occurred"},
    )


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    try:
        response = await call_next(request)
    except Exception as exc:
        # Handle unhandled exceptions inside CORSMiddleware so 500 responses still get CORS headers.
        response = _sanitized_internal_error_response(request, exc)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith(("/auth", "/privacy")):
        response.headers["Cache-Control"] = "no-store"
    return response


# Register CORSMiddleware last so it wraps all routes and inner middlewares (outermost).
allow_wildcard = "*" in CORS_ALLOWED_ORIGINS
cors_origins = ["*"] if allow_wildcard else CORS_ALLOWED_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=not allow_wildcard,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return _sanitized_internal_error_response(request, exc)

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(checkin_router)
app.include_router(support_request_router)
app.include_router(community_router)
app.include_router(resource_router)
app.include_router(membership_router)
app.include_router(privacy_router)
app.include_router(matching_router)
app.include_router(intelligence_router)
app.include_router(impact_router)
app.include_router(charity_event_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to INVISIBLE Backend!",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
    }


@app.get("/db-health")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "PostgreSQL",
        }

    except SQLAlchemyError:
        logger.warning("Database health check failed")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "error",
                "message": "Database connection unavailable",
            },
        )
