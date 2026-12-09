"""add_charity_events_tables

Revision ID: c7a1e4d92b10
Revises: be6c6dfc459a
Create Date: 2026-12-09 23:52:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "c7a1e4d92b10"
down_revision: Union[str, Sequence[str], None] = "be6c6dfc459a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create charity_events, charity_event_communities, and charity_event_participants tables."""
    op.create_table(
        "charity_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=150), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("event_date", sa.Date(), nullable=False),
        sa.Column("event_time", sa.String(length=50), nullable=False),
        sa.Column("location", sa.String(length=200), nullable=False),
        sa.Column("event_type", sa.String(length=80), nullable=False),
        sa.Column("cause", sa.String(length=150), nullable=False),
        sa.Column(
            "organization_mode",
            sa.String(length=30),
            server_default=sa.text("'independent'"),
            nullable=False,
        ),
        sa.Column("partner_ngo_name", sa.String(length=150), nullable=True),
        sa.Column(
            "status",
            sa.String(length=30),
            server_default=sa.text("'upcoming'"),
            nullable=False,
        ),
        sa.Column("created_by", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_charity_events_id", "charity_events", ["id"], unique=False)
    op.create_index("ix_charity_events_event_date", "charity_events", ["event_date"], unique=False)
    op.create_index("ix_charity_events_status", "charity_events", ["status"], unique=False)
    op.create_index("ix_charity_events_created_by", "charity_events", ["created_by"], unique=False)

    op.create_table(
        "charity_event_communities",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("community_id", sa.Integer(), nullable=False),
        sa.Column(
            "added_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["community_id"], ["communities.id"]),
        sa.ForeignKeyConstraint(["event_id"], ["charity_events.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "event_id",
            "community_id",
            name="uq_charity_event_community",
        ),
    )
    op.create_index(
        "ix_charity_event_communities_id",
        "charity_event_communities",
        ["id"],
        unique=False,
    )
    op.create_index(
        "ix_charity_event_communities_event_id",
        "charity_event_communities",
        ["event_id"],
        unique=False,
    )
    op.create_index(
        "ix_charity_event_communities_community_id",
        "charity_event_communities",
        ["community_id"],
        unique=False,
    )

    op.create_table(
        "charity_event_participants",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=20),
            server_default=sa.text("'joined'"),
            nullable=False,
        ),
        sa.Column("role", sa.String(length=60), nullable=True),
        sa.Column(
            "joined_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("left_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["event_id"], ["charity_events.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "event_id",
            "user_id",
            name="uq_charity_event_participant_event_user",
        ),
    )
    op.create_index(
        "ix_charity_event_participants_id",
        "charity_event_participants",
        ["id"],
        unique=False,
    )
    op.create_index(
        "ix_charity_event_participants_event_id",
        "charity_event_participants",
        ["event_id"],
        unique=False,
    )
    op.create_index(
        "ix_charity_event_participants_user_id",
        "charity_event_participants",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    """Drop charity events tables."""
    op.drop_index("ix_charity_event_participants_user_id", table_name="charity_event_participants")
    op.drop_index("ix_charity_event_participants_event_id", table_name="charity_event_participants")
    op.drop_index("ix_charity_event_participants_id", table_name="charity_event_participants")
    op.drop_table("charity_event_participants")

    op.drop_index("ix_charity_event_communities_community_id", table_name="charity_event_communities")
    op.drop_index("ix_charity_event_communities_event_id", table_name="charity_event_communities")
    op.drop_index("ix_charity_event_communities_id", table_name="charity_event_communities")
    op.drop_table("charity_event_communities")

    op.drop_index("ix_charity_events_created_by", table_name="charity_events")
    op.drop_index("ix_charity_events_status", table_name="charity_events")
    op.drop_index("ix_charity_events_event_date", table_name="charity_events")
    op.drop_index("ix_charity_events_id", table_name="charity_events")
    op.drop_table("charity_events")
