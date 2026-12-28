"""Descrizione pubblica degli eventi

Testo facoltativo mostrato sul sito e nell'area soci (le note restano interne alla dirigenza).
Colonna nuova e nullable: nessun dato esistente viene toccato.

Revision ID: 20261228_120000
Revises: 20261220_120000
Create Date: 2026-12-28 12:00:00
"""
import sqlalchemy as sa
from alembic import op

revision = "20261228_120000"
down_revision = "20261220_120000"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("eventi_campo", sa.Column("descrizione", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("eventi_campo", "descrizione")
