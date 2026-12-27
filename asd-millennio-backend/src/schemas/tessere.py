from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, field_serializer

from core.config import get_settings
from core.link_firmati import parametri_firmati

SPORT_PREFISSI = {
    "volley": "VOL",
    "badminton": "BDM",
    "kung_fu": "KFU",
    "pickleball": "PCK",
}


class TesseraCreate(BaseModel):
    socio_id: UUID | None = None   # iniettato dal path nel router POST /{socio_id}/tessere
    sport: str
    anno_sportivo: str | None = None


class TesseraResponse(BaseModel):
    id: UUID
    socio_id: UUID
    numero_tessera: str
    sport: str
    stato: str
    verifica_stato: str | None = None
    data_emissione: date | None
    data_scadenza: date | None
    anno_sportivo: str | None
    pdf_url: str | None
    certificato_medico_tipo: str | None = None
    certificato_medico_scadenza: date | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("pdf_url")
    def _pdf_firmato(self, _valore: str | None) -> str:
        """Il PDF contiene nome e cognome: si scarica solo con un link firmato a scadenza (24 h)."""
        base = f"{get_settings().app_url}/api/v1/tessere/{self.id}/pdf"
        return f"{base}?{parametri_firmati('tessera-pdf', str(self.id))}"


class TesseraVerificaResponse(BaseModel):
    valida: bool
    numero_tessera: str
    sport: str
    stato: str
    data_scadenza: date | None
    socio_nome: str
    socio_cognome: str
