"""Registro dei pagamenti dei soci (quote della tessera e rate dei corsi)

Tabella nuova: periodo, scadenza, metodo di pagamento. Nessuna tabella esistente viene toccata.

Revision ID: 20261229_130000
Revises: 20261229_120000
Create Date: 2026-12-29 13:00:00
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "20261229_130000"
down_revision = "20261229_120000"
branch_labels = None
depends_on = None


def _in(colonna, valori):
    return f"{colonna} IN ({', '.join(repr(v) for v in valori)})"


def upgrade() -> None:
    op.create_table(
        "pagamenti_soci",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("socio_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("soci.id"), nullable=False),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("sport", sa.String(20), nullable=False),
        sa.Column("tessera_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tessere.id"), nullable=True),
        sa.Column("periodicita", sa.String(20), nullable=False),
        sa.Column("periodo_inizio", sa.Date(), nullable=False),
        sa.Column("periodo_fine", sa.Date(), nullable=False),
        sa.Column("scadenza", sa.Date(), nullable=False),
        sa.Column("importo_eur", sa.Numeric(10, 2), nullable=False),
        sa.Column("stato", sa.String(20), nullable=False, server_default="da_pagare"),
        sa.Column("metodo", sa.String(20), nullable=True),
        sa.Column("pagato_il", sa.Date(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("operatore_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("soci.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(_in("tipo", ("quota_tessera", "rata_corso")), name="ck_pagamenti_soci_tipo"),
        sa.CheckConstraint(
            _in("periodicita", ("unica", "mensile", "trimestrale", "semestrale", "annuale")),
            name="ck_pagamenti_soci_periodicita",
        ),
        sa.CheckConstraint(_in("stato", ("da_pagare", "pagato", "annullato")), name="ck_pagamenti_soci_stato"),
        sa.CheckConstraint(
            "metodo IS NULL OR " + _in("metodo", ("contanti", "bonifico", "pos", "assegno", "altro")),
            name="ck_pagamenti_soci_metodo",
        ),
        sa.CheckConstraint(
            _in("sport", ("volley", "badminton", "kung_fu", "pickleball", "sostenitore", "community")),
            name="ck_pagamenti_soci_sport",
        ),
        sa.CheckConstraint("periodo_fine >= periodo_inizio", name="ck_pagamenti_soci_periodo"),
        sa.CheckConstraint("importo_eur > 0", name="ck_pagamenti_soci_importo"),
        sa.CheckConstraint(
            "stato <> 'pagato' OR (metodo IS NOT NULL AND pagato_il IS NOT NULL)", name="ck_pagamenti_soci_pagato"
        ),
    )
    op.create_index("ix_pagamenti_soci_socio_id", "pagamenti_soci", ["socio_id"])
    op.create_index("ix_pagamenti_soci_tessera_id", "pagamenti_soci", ["tessera_id"])
    op.create_index("ix_pagamenti_soci_scadenza", "pagamenti_soci", ["scadenza"])
    op.execute(
        """
        CREATE TRIGGER trg_pagamenti_soci_updated_at
        BEFORE UPDATE ON pagamenti_soci
        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_pagamenti_soci_updated_at ON pagamenti_soci")
    op.drop_table("pagamenti_soci")
