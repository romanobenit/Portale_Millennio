from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator


def _pulito(v: str | None) -> str | None:
    return " ".join(v.split()) if isinstance(v, str) else v


class VoucherCreate(BaseModel):
    titolo: str = Field(..., min_length=2, max_length=120)
    premio: str = Field("1 ingresso o 1 lezione di pickleball", min_length=2, max_length=200)
    torneo_id: UUID | None = None
    socio_id: UUID | None = None
    ospite_id: UUID | None = None
    valido_fino_a: date
    visibile_in_home: bool = True
    note: str | None = Field(None, max_length=500)

    _pulisci = field_validator("titolo", "premio", mode="before")(_pulito)

    @model_validator(mode="after")
    def _un_destinatario(self):
        if (self.socio_id is None) == (self.ospite_id is None):
            raise ValueError("Indica un socio oppure un ospite")
        return self


class VoucherUpdate(BaseModel):
    titolo: str | None = Field(None, min_length=2, max_length=120)
    premio: str | None = Field(None, min_length=2, max_length=200)
    torneo_id: UUID | None = None
    togli_torneo: bool = False
    valido_fino_a: date | None = None
    visibile_in_home: bool | None = None
    note: str | None = Field(None, max_length=500)

    _pulisci = field_validator("titolo", "premio", mode="before")(_pulito)


class UsaVoucherRequest(BaseModel):
    usato_per: Literal["ingresso", "lezione"]
    note: str | None = Field(None, max_length=500)


class VoucherDirigenzaResponse(BaseModel):
    id: UUID
    titolo: str
    premio: str
    torneo_id: UUID | None
    torneo_nome: str | None
    socio_id: UUID | None
    ospite_id: UUID | None
    destinatario: str            # nome per esteso, "(ospite)" per gli ospiti
    valido_fino_a: date
    visibile_in_home: bool
    stato: str                   # attivo | usato | annullato | scaduto (ricavato)
    usato_per: str | None
    usato_at: datetime | None
    note: str | None
    immagine_url: str | None
    created_at: datetime


class VoucherSocioResponse(BaseModel):
    id: UUID
    titolo: str
    premio: str
    torneo_nome: str | None
    valido_fino_a: date
    stato: str
    usato_per: str | None
    usato_at: datetime | None
    immagine_url: str | None


class VoucherPubblicoResponse(BaseModel):
    id: UUID
    titolo: str
    premio: str
    nome: str                    # nome abbreviato, es. "Fabio G."
    torneo_nome: str | None
    valido_fino_a: date
    immagine_url: str | None
