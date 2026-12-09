from logging.config import fileConfig

from sqlalchemy import create_engine, pool
from alembic import context

from database import Base, database_url
from models.user import User  # noqa: F401
from models.profile import Profile  # noqa: F401
from models.checkin import CheckIn  # noqa: F401
from models.community import Community  # noqa: F401
from models.support_request import SupportRequest  # noqa: F401
from models.resource import Resource  # noqa: F401
from models.membership import CommunityMembership  # noqa: F401
from models.privacy import UserConsent, ConsentAuditLog, PrivacyPreference  # noqa: F401
from models.impact import MatchEvent, ParticipationRecord  # noqa: F401
from models.charity_event import (  # noqa: F401
    CharityEvent,
    CharityEventCommunity,
    CharityEventParticipant,
)

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Model metadata for 'autogenerate' support
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    context.configure(
        url=database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = create_engine(
        database_url,
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
