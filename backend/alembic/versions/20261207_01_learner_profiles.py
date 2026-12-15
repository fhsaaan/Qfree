"""Add learner_profiles table

Revision ID: 20261207_01
Revises: bae0699f9485
Create Date: 2026-12-07 21:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261207_01"
down_revision: Union[str, Sequence[str], None] = "bae0699f9485"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "learner_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("display_name", sa.String(), nullable=True),
        sa.Column("research_focus", sa.String(), nullable=True),
        sa.Column("streak_days", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("last_login_date", sa.String(), nullable=True),
        sa.Column("xp", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("level", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("module_progress", sa.JSON(), nullable=False),
        sa.Column("completed_challenges", sa.JSON(), nullable=False),
        sa.Column("quiz_scores", sa.JSON(), nullable=False),
        sa.Column("activity_log", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(op.f("ix_learner_profiles_id"), "learner_profiles", ["id"], unique=False)
    op.create_index(op.f("ix_learner_profiles_user_id"), "learner_profiles", ["user_id"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_learner_profiles_user_id"), table_name="learner_profiles")
    op.drop_index(op.f("ix_learner_profiles_id"), table_name="learner_profiles")
    op.drop_table("learner_profiles")
