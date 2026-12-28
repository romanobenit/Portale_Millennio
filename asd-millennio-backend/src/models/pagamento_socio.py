import uuid

from sqlalchemy import CheckConstraint, Column, Date, DateTime, ForeignKey, Numeric, String, Text, func
from sqlalchemy.dialects.postgresql import UUID

from core.database import Base

TIPI = ("quota_tessera", "rata_corso")
PERIODICITA = ("unica", "mensile", "trimestrale", "semestrale", "annuale")
STATI = ("da_pagare", "pagato", "annullato")
METODI = ("contanti", "bonifico", "pos", "assegno", "altro")
CATEGORIE = ("volley", "badminton", "kung_fu", "pickleball", "sostenitore", "community")


def _in(colonna: str, valori: tuple[str, ...]) -> str:
    return f"{colonna} IN ({', '.join(repr(v) for v in valori)})"


class PagamentoSocio(Base):
    """
    Registro dei pagamenti dei soci tenuto dalla dirigenza: quote della tessera (anche pagate in sede) e
    rate dei corsi, con periodo, scadenza e metodo. Non sposta denaro e non tocca le tessere né il credito
    interno: serve a sapere chi ha pagato cosa e chi è in ritardo. I pagamenti online delle quote (Stripe)
    restano in pagamento_tessera e si mostrano accanto a questi. Non si cancella: si annulla.
    """
    __tablename__ = "pagamenti_soci"
    __table_args__ = (
        CheckConstraint(_in("tipo", TIPI), name="ck_pagamenti_soci_tipo"),
        CheckConstraint(_in("periodicita", PERIODICITA), name="ck_pagamenti_soci_periodicita"),
        CheckConstraint(_in("stato", STATI), name="ck_pagamenti_soci_stato"),
        CheckConstraint(f"metodo IS NULL OR {_in('metodo', METODI)}", name="ck_pagamenti_soci_metodo"),
        CheckConstraint(_in("sport", CATEGORIE), name="ck_pagamenti_soci_sport"),
        CheckConstraint("periodo_fine >= periodo_inizio", name="ck_pagamenti_soci_periodo"),
        CheckConstraint("importo_eur > 0", name="ck_pagamenti_soci_importo"),
        CheckConstraint(
            "stato <> 'pagato' OR (metodo IS NOT NULL AND pagato_il IS NOT NULL)", name="ck_pagamenti_soci_pagato"
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    socio_id = Column(UUID(as_uuid=True), ForeignKey("soci.id"), nullable=False, index=True)
    tipo = Column(String(20), nullable=False)
    sport = Column(String(20), nullable=False)
    tessera_id = Column(UUID(as_uuid=True), ForeignKey("tessere.id"), nullable=True, index=True)
    periodicita = Column(String(20), nullable=False)
    periodo_inizio = Column(Date, nullable=False)
    periodo_fine = Column(Date, nullable=False)
    scadenza = Column(Date, nullable=False, index=True)
    importo_eur = Column(Numeric(10, 2), nullable=False)
    stato = Column(String(20), nullable=False, default="da_pagare", server_default="da_pagare")
    metodo = Column(String(20), nullable=True)
    pagato_il = Column(Date, nullable=True)
    note = Column(Text, nullable=True)
    operatore_id = Column(UUID(as_uuid=True), ForeignKey("soci.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
