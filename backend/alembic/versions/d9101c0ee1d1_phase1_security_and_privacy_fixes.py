"""phase1_security_and_privacy_fixes

Revision ID: d9101c0ee1d1
Revises: 00e9c759f30e
Create Date: 2026-12-01 14:37:32.003256

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd9101c0ee1d1'
down_revision: Union[str, Sequence[str], None] = '00e9c759f30e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Apply Phase 1 security, authorization, and privacy type fixes."""
    bind = op.get_bind()

    # Verify all existing check_ins.is_private values map unambiguously before altering type
    unexpected_values = bind.execute(
        sa.text(
            """
            SELECT DISTINCT is_private
            FROM check_ins
            WHERE is_private IS NOT NULL
              AND LOWER(BTRIM(is_private)) NOT IN (
                  'private', 'true', '1', 'yes', 't',
                  'public', 'false', '0', 'no', 'f'
              )
            """
        )
    ).fetchall()
    if unexpected_values:
        raise RuntimeError(
            f"Cannot safely migrate check_ins.is_private; unexpected values found: "
            f"{[row[0] for row in unexpected_values]}"
        )

    op.execute(
        sa.text(
            """
            ALTER TABLE check_ins
            ALTER COLUMN is_private TYPE BOOLEAN
            USING (
                CASE
                    WHEN is_private IS NULL THEN TRUE
                    WHEN LOWER(BTRIM(is_private)) IN ('private', 'true', '1', 'yes', 't') THEN TRUE
                    WHEN LOWER(BTRIM(is_private)) IN ('public', 'false', '0', 'no', 'f') THEN FALSE
                END
            )
            """
        )
    )
    op.alter_column(
        "check_ins",
        "is_private",
        existing_type=sa.Boolean(),
        server_default=sa.text("true"),
        nullable=False,
    )

    op.add_column("communities", sa.Column("created_by", sa.Integer(), nullable=True))
    op.create_index(
        op.f("ix_communities_created_by"), "communities", ["created_by"], unique=False
    )
    op.create_foreign_key(
        "fk_communities_created_by_users",
        "communities",
        "users",
        ["created_by"],
        ["id"],
    )

    op.add_column(
        "users",
        sa.Column(
            "is_admin",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    """Revert Phase 1 security, authorization, and privacy type fixes."""
    op.drop_column("users", "is_admin")

    op.drop_constraint(
        "fk_communities_created_by_users", "communities", type_="foreignkey"
    )
    op.drop_index(op.f("ix_communities_created_by"), table_name="communities")
    op.drop_column("communities", "created_by")

    op.alter_column(
        "check_ins",
        "is_private",
        existing_type=sa.Boolean(),
        server_default=None,
        nullable=True,
    )
    op.execute(
        sa.text(
            """
            ALTER TABLE check_ins
            ALTER COLUMN is_private TYPE VARCHAR
            USING (
                CASE
                    WHEN is_private IS TRUE THEN 'private'
                    WHEN is_private IS FALSE THEN 'public'
                    ELSE NULL
                END
            )
            """
        )
    )
