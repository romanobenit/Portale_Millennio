import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    LargeBinary,
    SmallInteger,
    String,
    Text,
    Boolean,
    func,
)
from sqlalchemy.dialects.postgresql import UUID

from core.database import Base

StatoVoucher = Enum("attivo", "usato", "annullato", name="stato_voucher")
UsoVoucher = Enum("ingresso", "lezione", name="uso_voucher")


class Voucher(Base):
    """
    Premio assegnato dalla dirigenza (es. vincitori di un torneo): 1 ingresso o 1 lezione.
    Va a un socio **o** a un ospite; quando l'ospite si iscrive e viene collegato al socio, il voucher
    passa al socio. Lo usa la dirigenza (stato «usato»). «Scaduto» non è uno stato: si ricava dalla data.
    """
    __tablename__ = "voucher"
    __table_args__ = (
        CheckConstraint("(socio_id IS NULL) <> (ospite_id IS NULL)", name="ck_voucher_un_destinatario"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    titolo = Column(String(120), nullable=False)          # es. "Vincitore torneo a squadre"
    premio = Column(String(200), nullable=False)          # es. "1 ingresso o 1 lezione di pickleball"
    torneo_id = Column(
        UUID(as_uuid=True), ForeignKey("tornei_pickleball.id", ondelete="SET NULL"), nullable=True, index=True
    )
    socio_id = Column(UUID(as_uuid=True), ForeignKey("soci.id", ondelete="RESTRICT"), nullable=True, index=True)
    ospite_id = Column(
        UUID(as_uuid=True), ForeignKey("giocatori_ospiti.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    valido_fino_a = Column(Date, nullable=False)
    visibile_in_home = Column(Boolean, nullable=False, default=True, server_default="true")
    stato = Column(StatoVoucher, nullable=False, default="attivo", server_default="attivo")
    usato_per = Column(UsoVoucher, nullable=True)
    usato_at = Column(DateTime(timezone=True), nullable=True)
    note = Column(Text, nullable=True)
    # Quando è stata caricata la grafica (None = nessuna): entra nell'URL pubblico per invalidare la cache.
    immagine_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class ImmagineVoucher(Base):
    """Grafica del voucher, in una tabella a parte così le liste non la caricano."""
    __tablename__ = "immagini_voucher"

    voucher_id = Column(UUID(as_uuid=True), ForeignKey("voucher.id", ondelete="CASCADE"), primary_key=True)
    contenuto = Column(LargeBinary, nullable=False)
    content_type = Column(String, nullable=False)
    larghezza = Column(SmallInteger, nullable=False)
    altezza = Column(SmallInteger, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
