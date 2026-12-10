"""add_external_listing_fields_to_resources

Revision ID: d8b2f5a13c20
Revises: c7a1e4d92b10
Create Date: 2026-12-10 01:11:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d8b2f5a13c20"
down_revision: Union[str, Sequence[str], None] = "c7a1e4d92b10"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add verified external listing, regional hierarchy, and partner safety fields to resources."""
    op.add_column(
        "resources",
        sa.Column("external_slug", sa.String(length=150), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column(
            "source_type",
            sa.String(length=40),
            server_default=sa.text("'invisible_curated'"),
            nullable=False,
        ),
    )
    op.add_column(
        "resources",
        sa.Column("organization_kind", sa.String(length=60), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column("source_url", sa.String(length=500), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column("volunteer_info", sa.String(length=400), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column("state_region", sa.String(length=100), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column("country", sa.String(length=80), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column(
            "verification_status",
            sa.String(length=30),
            server_default=sa.text("'needs_verification'"),
            nullable=False,
        ),
    )
    op.add_column(
        "resources",
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column(
            "is_official_partner",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.add_column(
        "resources",
        sa.Column("latitude", sa.Float(), nullable=True),
    )
    op.add_column(
        "resources",
        sa.Column("longitude", sa.Float(), nullable=True),
    )

    op.create_index(
        "ix_resources_external_slug",
        "resources",
        ["external_slug"],
        unique=True,
    )
    op.create_index(
        "ix_resources_source_type",
        "resources",
        ["source_type"],
        unique=False,
    )
    op.create_index(
        "ix_resources_organization_kind",
        "resources",
        ["organization_kind"],
        unique=False,
    )
    op.create_index(
        "ix_resources_state_region",
        "resources",
        ["state_region"],
        unique=False,
    )
    op.create_index(
        "ix_resources_country",
        "resources",
        ["country"],
        unique=False,
    )
    op.create_index(
        "ix_resources_verification_status",
        "resources",
        ["verification_status"],
        unique=False,
    )


def downgrade() -> None:
    """Remove external listing metadata columns and indexes cleanly without touching existing rows."""
    op.drop_index("ix_resources_verification_status", table_name="resources")
    op.drop_index("ix_resources_country", table_name="resources")
    op.drop_index("ix_resources_state_region", table_name="resources")
    op.drop_index("ix_resources_organization_kind", table_name="resources")
    op.drop_index("ix_resources_source_type", table_name="resources")
    op.drop_index("ix_resources_external_slug", table_name="resources")

    op.drop_column("resources", "longitude")
    op.drop_column("resources", "latitude")
    op.drop_column("resources", "is_official_partner")
    op.drop_column("resources", "verified_at")
    op.drop_column("resources", "verification_status")
    op.drop_column("resources", "country")
    op.drop_column("resources", "state_region")
    op.drop_column("resources", "volunteer_info")
    op.drop_column("resources", "source_url")
    op.drop_column("resources", "organization_kind")
    op.drop_column("resources", "source_type")
    op.drop_column("resources", "external_slug")
