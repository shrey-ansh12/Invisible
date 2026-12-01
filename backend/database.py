
import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, URL
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables
load_dotenv()


def build_database_url() -> str | URL:
    """Build a validated database URL from environment variables."""
    direct_url = os.getenv("DATABASE_URL")
    if direct_url:
        return direct_url

    db_user = os.getenv("DB_USER")
    db_password = os.getenv("DB_PASSWORD")
    db_host = os.getenv("DB_HOST")
    db_name = os.getenv("DB_NAME")
    db_port_raw = os.getenv("DB_PORT", "5432")

    missing = [
        name
        for name, val in (
            ("DB_USER", db_user),
            ("DB_PASSWORD", db_password),
            ("DB_HOST", db_host),
            ("DB_NAME", db_name),
        )
        if not val
    ]
    if missing:
        raise ValueError(
            f"Missing required database environment variable(s): {', '.join(missing)}"
        )

    try:
        db_port = int(db_port_raw)
    except ValueError as exc:
        raise ValueError("DB_PORT must be a valid integer") from exc

    return URL.create(
        drivername="postgresql+psycopg",
        username=db_user,
        password=db_password,
        host=db_host,
        port=db_port,
        database=db_name,
    )


database_url = build_database_url()

# Create database engine
engine = create_engine(
    database_url,
    pool_pre_ping=True,
)

# Create database sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base class for database models
Base = declarative_base()
