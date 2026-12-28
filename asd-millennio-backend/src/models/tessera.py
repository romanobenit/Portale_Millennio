import uuid

from sqlalchemy import Column, Date, DateTime, Enum, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import relationship

from core.database import Base

StatoTessera = Enum(
    "bozza", "in_attesa_pagamento", "attiva", "scaduta", "sospesa",
    name="stato_tessera"
)

# Dimensione "verifica" del tesseramento self-service (ibrido: paga → attiva
# provvisoria → staff conferma entro N giorni, silenzio-assenso).
# NULL = tessera non soggetta a verifica onboarding (es. emessa da staff o SOS
# auto-emessa all'acquisto NFT) → trattata come già valida.
VerificaTessera = Enum(
    "in_verifica", "confermata", "rifiutata",
    name="verifica_tessera"
)

# NULL = nessun certificato caricato. Non blocca l'attivazione della tessera
# (tracciamento informativo per la dirigenza, non un requisito del flusso).
TipoCertificatoMedico = Enum(
    "non_agonistico", "agonistico",
    name="tipo_certificato_medico"
)


# Codici delle federazioni ed enti di promozione (vedi ck_tessere_federazioni)
FEDERAZIONI = ("fiba", "fipav", "fitp", "asi")


class Tessera(Base):
    __tablename__ = "tessere"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    socio_id = Column(UUID(as_uuid=True), ForeignKey("soci.id"), nullable=False, index=True)
    numero_tessera = Column(String, unique=True, nullable=False)
    sport = Column(String, nullable=False)
    stato = Column(StatoTessera, nullable=False, default="bozza")
    data_emissione = Column(Date)
    data_scadenza = Column(Date)
    anno_sportivo = Column(String)
    pdf_url = Column(Text)
    # Verifica onboarding (self-service)
    verifica_stato = Column(VerificaTessera, nullable=True)
    verifica_scadenza = Column(DateTime(timezone=True), nullable=True)  # +N giorni: auto-conferma
    verificata_da = Column(UUID(as_uuid=True), ForeignKey("soci.id"), nullable=True)
    verificata_at = Column(DateTime(timezone=True), nullable=True)
    # Certificato medico (self-service, informativo — vedi TipoCertificatoMedico)
    certificato_medico_tipo = Column(TipoCertificatoMedico, nullable=True)
    certificato_medico_scadenza = Column(Date, nullable=True)
    # Federazioni / enti presso cui è registrata la tessera (codici in FEDERAZIONI, vincolo in DB)
    federazioni = Column(ARRAY(String(10)), nullable=False, default=list, server_default="{}")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    socio = relationship("Socio", back_populates="tessere", foreign_keys=[socio_id])
