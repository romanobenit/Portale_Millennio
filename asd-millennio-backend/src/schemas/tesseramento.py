from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class SocioOnboarding(BaseModel):
    """Auto-creazione del profilo adulto al primo accesso (POST /soci/me)."""
    nome: str
    cognome: str
    data_nascita: date
    codice_fiscale: str
    indirizzo: str | None = None
    telefono: str | None = None
    # email non richiesta: si usa quella del token Keycloak

    @field_validator("codice_fiscale")
    @classmethod
    def cf_up(cls, v: str) -> str:
        return v.upper().strip()


class MinoreCreate(BaseModel):
    """Il tutore aggiunge un figlio minorenne (POST /soci/me/minori)."""
    nome: str
    cognome: str
    data_nascita: date
    codice_fiscale: str
    indirizzo: str | None = None

    @field_validator("codice_fiscale")
    @classmethod
    def cf_up(cls, v: str) -> str:
        return v.upper().strip()


class DocumentoResponse(BaseModel):
    id: UUID
    tipo: str
    filename: str
    content_type: str
    size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}


class TesseramentoRequest(BaseModel):
    """Avvio del tesseramento per una categoria (POST /soci/me/tesseramento)."""
    categoria: str  # 'volley','badminton','kung_fu','pickleball','sostenitore'

    @field_validator("categoria")
    @classmethod
    def cat_valida(cls, v: str) -> str:
        validi = {"volley", "badminton", "kung_fu", "pickleball", "sostenitore", "community"}
        if v not in validi:
            raise ValueError(f"Categoria non valida: {v}")
        return v


class TesseramentoCheckoutResponse(BaseModel):
    tessera_id: UUID
    pagamento_id: UUID
    stripe_checkout_url: str
    importo_eur: float


class TesseraEsternaCreate(BaseModel):
    ente: str = Field(..., min_length=2, max_length=120)
    asd_nome: str = Field(..., min_length=2, max_length=160)
    asd_codice: str | None = Field(None, max_length=40)
    numero_tessera: str = Field(..., min_length=1, max_length=60)
    disciplina: str = Field(..., min_length=2, max_length=60)
    data_scadenza: date

    @field_validator("ente", "asd_nome", "numero_tessera", "disciplina", "asd_codice")
    @classmethod
    def ripulisci(cls, v: str | None) -> str | None:
        return v.strip() if v else v


class AnagraficaInSede(BaseModel):
    nome: str = Field(..., min_length=1, max_length=80)
    cognome: str = Field(..., min_length=1, max_length=80)
    data_nascita: date
    codice_fiscale: str
    email: EmailStr
    telefono: str | None = None
    indirizzo: str | None = None

    @field_validator("codice_fiscale")
    @classmethod
    def cf_up(cls, v: str) -> str:
        return v.upper().strip()


class TesseramentoInSedeRequest(BaseModel):
    """
    Tesseramento fatto dalla dirigenza in sede (POST /soci/tesseramento-in-sede):
    quota pagata in sede, documento visto di persona → tessera attiva e già verificata.
    Indicare `socio_id` (socio già registrato) oppure `anagrafica` (nuovo socio).
    """
    socio_id: UUID | None = None
    anagrafica: AnagraficaInSede | None = None
    categoria: str
    consensi_firmati: bool

    @field_validator("categoria")
    @classmethod
    def cat_valida(cls, v: str) -> str:
        if v not in {"volley", "badminton", "kung_fu", "pickleball", "sostenitore"}:
            raise ValueError(f"Categoria non valida: {v}")
        return v

    @model_validator(mode="after")
    def socio_o_anagrafica(self):
        if (self.socio_id is None) == (self.anagrafica is None):
            raise ValueError("Indica un socio esistente oppure i dati di un nuovo socio")
        return self


class EsitoImportRiga(BaseModel):
    riga: int
    cognome: str
    nome: str
    esito: str  # nuovo | esistente | errore
    messaggio: str | None = None
    numero_tessera: str | None = None


class ImportTesseratiResponse(BaseModel):
    importato: bool
    righe: list[EsitoImportRiga]
    nuovi: int
    esistenti: int
    errori: int


class TesseramentoInSedeResponse(BaseModel):
    socio_id: UUID
    nome: str
    cognome: str
    tessera_id: UUID
    numero_tessera: str
    categoria: str
    data_scadenza: date | None


# ── verifica staff ────────────────────────────────────────────────────────────

class DocumentoBreve(BaseModel):
    id: UUID
    tipo: str
    filename: str


class SocioBreve(BaseModel):
    id: UUID
    nome: str
    cognome: str
    codice_fiscale: str
    is_minor: bool


class TesseraEsternaResponse(BaseModel):
    id: UUID
    socio_id: UUID
    ente: str
    asd_nome: str
    asd_codice: str | None
    numero_tessera: str
    disciplina: str
    data_scadenza: date
    documento_id: UUID | None
    verifica_stato: str
    verifica_scadenza: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class TesseramentoDaVerificare(BaseModel):
    # "tesseramento" = nuova tessera (anche community); "rinnovo_tessera_esterna" =
    # tessera esterna aggiornata da un iscritto community già confermato.
    tipo: str = "tesseramento"
    tessera_id: UUID
    numero_tessera: str
    categoria: str
    anno_sportivo: str | None
    verifica_scadenza: datetime | None
    importo_eur: float | None
    socio: SocioBreve
    tutore: SocioBreve | None
    documenti: list[DocumentoBreve]
    tessera_esterna: TesseraEsternaResponse | None = None


class TesseratoResponse(BaseModel):
    """Riga della lista completa dei tesserati (tutte le tessere, non solo quelle in verifica)."""
    tessera_id: UUID
    numero_tessera: str
    categoria: str
    stato: str
    anno_sportivo: str | None
    data_scadenza: date | None
    verifica_stato: str | None
    certificato_medico_tipo: str | None
    certificato_medico_scadenza: date | None
    tessera_esterna_scadenza: date | None = None
    socio: SocioBreve
    tutore: SocioBreve | None


class CertificatoMedicoResponse(BaseModel):
    tessera_id: UUID
    certificato_medico_tipo: str
    certificato_medico_scadenza: date


# ── quote (dirigenza) ─────────────────────────────────────────────────────────

class QuotaCreate(BaseModel):
    categoria: str
    is_minore: bool = False
    importo_eur: float
    anno_sportivo: str
    note: str | None = None

    @field_validator("categoria")
    @classmethod
    def cat_valida(cls, v: str) -> str:
        validi = {"volley", "badminton", "kung_fu", "pickleball", "sostenitore", "community"}
        if v not in validi:
            raise ValueError(f"Categoria non valida: {v}")
        return v


class QuotaUpdate(BaseModel):
    importo_eur: float | None = None
    attivo: bool | None = None
    note: str | None = None


class QuotaResponse(BaseModel):
    id: UUID
    categoria: str
    is_minore: bool
    importo_eur: float
    anno_sportivo: str
    attivo: bool
    note: str | None

    model_config = {"from_attributes": True}


# ── gestione tesseramenti (dirigenza) ─────────────────────────────────────────

class ModificaTesseraDati(BaseModel):
    """Campi della tessera correggibili dalla dirigenza (solo quelli inviati)."""
    categoria: str | None = None            # cambia anche il numero tessera (nuovo prefisso)
    stato: Literal["attiva", "sospesa", "scaduta"] | None = None
    data_scadenza: date | None = None
    certificato_medico_tipo: Literal["non_agonistico", "agonistico"] | None = None
    certificato_medico_scadenza: date | None = None
    # FIBa, FIPAV, FITP, ASI: anche più di una (lista vuota = nessuna)
    federazioni: list[Literal["fiba", "fipav", "fitp", "asi"]] | None = None

    @field_validator("federazioni")
    @classmethod
    def _federazioni_ordinate(cls, v):
        # senza doppioni e sempre nello stesso ordine, così il confronto con quelle salvate è stabile
        return None if v is None else [f for f in ("fiba", "fipav", "fitp", "asi") if f in v]


class ModificaSocioDati(BaseModel):
    """Anagrafica correggibile dalla dirigenza. L'email no: è quella dell'accesso."""
    nome: str | None = Field(None, min_length=1, max_length=80)
    cognome: str | None = Field(None, min_length=1, max_length=80)
    codice_fiscale: str | None = Field(None, min_length=16, max_length=16)
    data_nascita: date | None = None
    telefono: str | None = Field(None, max_length=30)
    indirizzo: str | None = Field(None, max_length=200)


class ModificaTesseramentoRequest(BaseModel):
    tessera: ModificaTesseraDati | None = None
    socio: ModificaSocioDati | None = None


class PagamentoTesseraBreve(BaseModel):
    importo_eur: Decimal
    stato: str
    created_at: datetime


class TesseramentoDettaglioResponse(BaseModel):
    tessera_id: UUID
    numero_tessera: str
    categoria: str
    stato: str
    anno_sportivo: str | None
    data_emissione: date | None
    data_scadenza: date | None
    verifica_stato: str | None
    certificato_medico_tipo: str | None
    certificato_medico_scadenza: date | None
    federazioni: list[str] = []
    socio_id: UUID
    nome: str
    cognome: str
    codice_fiscale: str
    data_nascita: date
    email: str
    telefono: str | None
    indirizzo: str | None
    is_minor: bool
    altre_tessere: int                      # altre tessere dello stesso socio
    pagamenti: list[PagamentoTesseraBreve]
    eliminabile: bool
    motivo_non_eliminabile: str | None


# ─── Anagrafica soci (dirigenza) ──────────────────────────────────────────────


class TesseraBreve(BaseModel):
    tessera_id: UUID
    numero_tessera: str
    categoria: str
    stato: str
    anno_sportivo: str | None


class SocioAnagraficaRiga(BaseModel):
    socio_id: UUID
    nome: str
    cognome: str
    codice_fiscale: str
    email: str | None                       # None per i minori (email sintetica, non reale)
    is_minor: bool
    tessere: int
    tessere_attive: list[str]               # categorie delle tessere attive


class SocioAnagraficaPagina(BaseModel):
    items: list[SocioAnagraficaRiga]
    total: int
    page: int
    limit: int
    # Soci per categoria (con la ricerca applicata, senza il filtro per sport); "nessuna" = senza tessera,
    # "tutti" = totale
    per_sport: dict[str, int] = {}


# ─── Scadenze dei soci (dirigenza) ──────────────────────────────────────────

# "scaduta" = data passata, "in_scadenza" = entro i prossimi 30 giorni, "mancante" = certificato non caricato,
# "da_pagare" = tessera in attesa di pagamento, "ok" = in regola, None = non previsto per la categoria
StatoScadenza = Literal["scaduta", "in_scadenza", "mancante", "da_pagare", "ok"]


class ScadenzaVoce(BaseModel):
    data: date | None
    stato: StatoScadenza | None
    dettaglio: str | None = None            # es. tipo di certificato, ente della tessera esterna


class ScadenzaSocioRiga(BaseModel):
    socio_id: UUID
    tessera_id: UUID
    nome: str
    cognome: str
    is_minor: bool
    categoria: str
    numero_tessera: str
    stato_tessera: str
    anno_sportivo: str | None
    quota: ScadenzaVoce                     # validità della tessera Millennio (o quota da pagare)
    certificato: ScadenzaVoce               # certificato medico (non previsto per sostenitore e community)
    tessera_esterna: ScadenzaVoce           # solo community: tessera dell'altra ASD
    da_sistemare: bool


class ScadenzeSociPagina(BaseModel):
    items: list[ScadenzaSocioRiga]
    total: int
    page: int
    limit: int
    da_sistemare_per_sport: dict[str, int]  # con la ricerca applicata, senza il filtro per sport
    tessere_per_sport: dict[str, int]


class SocioAnagraficaDettaglio(BaseModel):
    socio_id: UUID
    nome: str
    cognome: str
    codice_fiscale: str
    data_nascita: date
    email: str | None
    telefono: str | None
    indirizzo: str | None
    is_minor: bool
    tutore: str | None                      # nome e cognome del tutore, per i minori
    account: bool                           # ha un accesso (Keycloak) collegato
    created_at: datetime
    tessere: list[TesseraBreve]
