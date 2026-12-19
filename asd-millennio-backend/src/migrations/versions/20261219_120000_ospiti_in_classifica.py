"""Ospiti nella classifica pickleball

Gli ospiti compaiono in classifica (nome abbreviato, marcati come ospiti): servono la data
dell'ultima partita (per escludere gli inattivi come i soci), il punteggio massimo e un flag
per nascondere chi chiede di non comparire.

Revision ID: 20261219_120000
Revises: 20261115_120000
Create Date: 2026-12-19 12:00:00
"""
import sqlalchemy as sa
from alembic import op

revision = "20261219_120000"
down_revision = "20261115_120000"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "giocatori_ospiti",
        sa.Column("nascosto_in_classifica", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.add_column("rating_ospiti_pickleball", sa.Column("rating_max", sa.Numeric(7, 2), nullable=True))
    op.add_column("rating_ospiti_pickleball", sa.Column("ultima_partita", sa.Date(), nullable=True))
    # Valori iniziali dalle partite già registrate (al prossimo ricalcolo li riscrive il motore Elo).
    op.execute(
        """
        UPDATE rating_ospiti_pickleball r
        SET ultima_partita = sub.ultima, rating_max = GREATEST(r.rating, sub.massimo)
        FROM (
            SELECT g.ospite_id, p.formato, max(p.data) AS ultima, max(g.rating_dopo) AS massimo
            FROM partite_pickleball_giocatori g
            JOIN partite_pickleball p ON p.id = g.partita_id
            WHERE g.ospite_id IS NOT NULL AND p.stato = 'confermata' AND p.fuori_classifica IS NULL
            GROUP BY g.ospite_id, p.formato
        ) sub
        WHERE sub.ospite_id = r.ospite_id AND sub.formato = r.formato
        """
    )


def downgrade() -> None:
    op.drop_column("rating_ospiti_pickleball", "ultima_partita")
    op.drop_column("rating_ospiti_pickleball", "rating_max")
    op.drop_column("giocatori_ospiti", "nascosto_in_classifica")
