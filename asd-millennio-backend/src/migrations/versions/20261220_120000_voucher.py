"""Voucher premio (es. vincitori dei tornei): 1 ingresso o 1 lezione

Solo tabelle e tipi nuovi: nessuna tabella esistente viene modificata.

Revision ID: 20261220_120000
Revises: 20261219_120000
Create Date: 2026-12-20 12:00:00
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "20261220_120000"
down_revision = "20261219_120000"
branch_labels = None
depends_on = None

STATO = postgresql.ENUM("attivo", "usato", "annullato", name="stato_voucher", create_type=False)
USO = postgresql.ENUM("ingresso", "lezione", name="uso_voucher", create_type=False)


def upgrade() -> None:
    STATO.create(op.get_bind(), checkfirst=True)
    USO.create(op.get_bind(), checkfirst=True)
    op.create_table(
        "voucher",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("titolo", sa.String(120), nullable=False),
        sa.Column("premio", sa.String(200), nullable=False),
        sa.Column(
            "torneo_id", postgresql.UUID(as_uuid=True),
            sa.ForeignKey("tornei_pickleball.id", ondelete="SET NULL"), nullable=True,
        ),
        sa.Column("socio_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("soci.id", ondelete="RESTRICT"), nullable=True),
        sa.Column(
            "ospite_id", postgresql.UUID(as_uuid=True),
            sa.ForeignKey("giocatori_ospiti.id", ondelete="RESTRICT"), nullable=True,
        ),
        sa.Column("valido_fino_a", sa.Date(), nullable=False),
        sa.Column("visibile_in_home", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("stato", STATO, nullable=False, server_default="attivo"),
        sa.Column("usato_per", USO, nullable=True),
        sa.Column("usato_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("immagine_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("(socio_id IS NULL) <> (ospite_id IS NULL)", name="ck_voucher_un_destinatario"),
    )
    op.create_index("ix_voucher_torneo_id", "voucher", ["torneo_id"])
    op.create_index("ix_voucher_socio_id", "voucher", ["socio_id"])
    op.create_index("ix_voucher_ospite_id", "voucher", ["ospite_id"])
    op.execute(
        """
        CREATE TRIGGER trg_voucher_updated_at
        BEFORE UPDATE ON voucher
        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
        """
    )
    op.create_table(
        "immagini_voucher",
        sa.Column(
            "voucher_id", postgresql.UUID(as_uuid=True),
            sa.ForeignKey("voucher.id", ondelete="CASCADE"), primary_key=True,
        ),
        sa.Column("contenuto", sa.LargeBinary(), nullable=False),
        sa.Column("content_type", sa.String(), nullable=False),
        sa.Column("larghezza", sa.SmallInteger(), nullable=False),
        sa.Column("altezza", sa.SmallInteger(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("immagini_voucher")
    op.execute("DROP TRIGGER IF EXISTS trg_voucher_updated_at ON voucher")
    op.drop_table("voucher")
    USO.drop(op.get_bind(), checkfirst=True)
    STATO.drop(op.get_bind(), checkfirst=True)
