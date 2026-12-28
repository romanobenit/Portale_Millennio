"""Federazioni della tessera (FIBa, FIPAV, FITP, ASI)

Una tessera può essere registrata presso più federazioni o enti (es. FIPAV + ASI). Colonna nuova,
vuota per le tessere esistenti: nessun altro dato viene toccato.

Revision ID: 20261229_120000
Revises: 20261228_130000
Create Date: 2026-12-29 12:00:00
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "20261229_120000"
down_revision = "20261228_130000"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "tessere",
        sa.Column("federazioni", postgresql.ARRAY(sa.String(10)), nullable=False, server_default="{}"),
    )
    op.create_check_constraint(
        "ck_tessere_federazioni", "tessere",
        "federazioni <@ ARRAY['fiba', 'fipav', 'fitp', 'asi']::varchar[]",
    )


def downgrade() -> None:
    op.drop_constraint("ck_tessere_federazioni", "tessere", type_="check")
    op.drop_column("tessere", "federazioni")
