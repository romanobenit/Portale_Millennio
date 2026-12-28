"""Tipo di evento: partita o torneo

I tornei compaiono per primi e in evidenza nell'area soci. Colonna nuova con valore predefinito
"partita": gli eventi esistenti restano partite, nessun altro dato viene toccato.

Revision ID: 20261228_130000
Revises: 20261228_120000
Create Date: 2026-12-28 13:00:00
"""
import sqlalchemy as sa
from alembic import op

revision = "20261228_130000"
down_revision = "20261228_120000"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "eventi_campo",
        sa.Column("tipo", sa.String(20), nullable=False, server_default="partita"),
    )
    op.create_check_constraint("ck_eventi_campo_tipo", "eventi_campo", "tipo IN ('partita', 'torneo')")


def downgrade() -> None:
    op.drop_constraint("ck_eventi_campo_tipo", "eventi_campo", type_="check")
    op.drop_column("eventi_campo", "tipo")
