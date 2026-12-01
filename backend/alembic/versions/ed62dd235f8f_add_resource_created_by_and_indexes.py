"""add_resource_created_by_and_indexes

Revision ID: ed62dd235f8f
Revises: d9101c0ee1d1
Create Date: 2026-12-01 14:49:31.991529

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ed62dd235f8f'
down_revision: Union[str, Sequence[str], None] = 'd9101c0ee1d1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("resources", sa.Column("created_by", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_resources_category"), "resources", ["category"], unique=False)
    op.create_index(op.f("ix_resources_city"), "resources", ["city"], unique=False)
    op.create_index(op.f("ix_resources_created_by"), "resources", ["created_by"], unique=False)
    op.create_foreign_key(
        "fk_resources_created_by_users",
        "resources",
        "users",
        ["created_by"],
        ["id"],
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint("fk_resources_created_by_users", "resources", type_="foreignkey")
    op.drop_index(op.f("ix_resources_created_by"), table_name="resources")
    op.drop_index(op.f("ix_resources_city"), table_name="resources")
    op.drop_index(op.f("ix_resources_category"), table_name="resources")
    op.drop_column("resources", "created_by")
