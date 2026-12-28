from datetime import date
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

TipoPagamento = Literal["quota_tessera", "rata_corso"]
Periodicita = Literal["unica", "mensile", "trimestrale", "semestrale", "annuale"]
MetodoPagamento = Literal["contanti", "bonifico", "pos", "assegno", "altro"]
Categoria = Literal["volley", "badminton", "kung_fu", "pickleball", "sostenitore", "community"]
SPORT_CORSI = {"volley", "badminton", "kung_fu", "pickleball"}
NOTE_MAX = 500


class Incasso(BaseModel):
    metodo: MetodoPagamento
    pagato_il: date


class PagamentoCreate(BaseModel):
    socio_id: UUID
    tipo: TipoPagamento
    sport: Categoria
    tessera_id: UUID | None = None
    periodicita: Periodicita
    periodo_inizio: date
    periodo_fine: date
    scadenza: date
    importo_eur: Decimal = Field(gt=0, le=10000, decimal_places=2)
    note: str | None = Field(None, max_length=NOTE_MAX)
    # Più rate in una volta (es. 10 rate mensili del corso): ognuna spostata di un periodo
    rate: int = Field(1, ge=1, le=12)
    # Già pagato al momento della registrazione (solo con una rata)
    pagato: Incasso | None = None

    @model_validator(mode="after")
    def _coerente(self):
        if self.periodo_fine < self.periodo_inizio:
            raise ValueError("La fine del periodo non può precedere l'inizio")
        if self.tipo == "rata_corso" and self.sport not in SPORT_CORSI:
            raise ValueError("Le rate dei corsi sono solo per gli sport")
        if self.rate > 1 and self.periodicita == "unica":
            raise ValueError("Per più rate scegli una periodicità (mensile, trimestrale…)")
        if self.rate > 1 and self.pagato:
            raise ValueError("Con più rate registra i pagamenti uno alla volta")
        return self


class PagamentoUpdate(BaseModel):
    """Solo i campi inviati. Stato «pagato» richiede il metodo (la data, se manca, è oggi)."""
    sport: Categoria | None = None
    periodicita: Periodicita | None = None
    periodo_inizio: date | None = None
    periodo_fine: date | None = None
    scadenza: date | None = None
    importo_eur: Decimal | None = Field(None, gt=0, le=10000, decimal_places=2)
    note: str | None = Field(None, max_length=NOTE_MAX)
    stato: Literal["da_pagare", "pagato", "annullato"] | None = None
    metodo: MetodoPagamento | None = None
    pagato_il: date | None = None


# "in_ritardo" = da pagare con la scadenza passata (calcolato, non salvato)
StatoRiga = Literal["da_pagare", "in_ritardo", "pagato", "annullato"]


class PagamentoRiga(BaseModel):
    id: UUID
    origine: Literal["registro", "online"]   # online = quota pagata con Stripe (sola lettura)
    socio_id: UUID
    nome: str
    cognome: str
    is_minor: bool
    tipo: TipoPagamento
    sport: str
    numero_tessera: str | None
    periodicita: str
    periodo_inizio: date
    periodo_fine: date
    scadenza: date
    importo_eur: Decimal
    stato: StatoRiga
    metodo: str | None                        # "online" per Stripe
    pagato_il: date | None
    note: str | None


class RiepilogoPagamenti(BaseModel):
    incassato_eur: Decimal
    pagati: int
    da_incassare_eur: Decimal
    da_pagare: int
    in_ritardo_eur: Decimal
    in_ritardo: int


class PagamentiPagina(BaseModel):
    items: list[PagamentoRiga]
    total: int
    page: int
    limit: int
    riepilogo: RiepilogoPagamenti
