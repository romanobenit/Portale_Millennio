from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import RequireDirigenza
from modules.soci.anagrafica_dirigenza import AnagraficaSociService
from modules.soci.gestione_tesseramenti import GestioneTesseramentiService
from modules.soci.scadenze_soci import ScadenzeSociService
from schemas.tesseramento import (
    ModificaSocioDati,
    ModificaTesseramentoRequest,
    SocioAnagraficaDettaglio,
    SocioAnagraficaPagina,
    ScadenzeSociPagina,
    TesseramentoDettaglioResponse,
)

router = APIRouter(prefix="/dirigenza/tesseramenti", tags=["Dirigenza — Tesseramenti"])


@router.get("/{tessera_id}", response_model=TesseramentoDettaglioResponse)
async def dettaglio_tesseramento(
    tessera_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")
):
    return await GestioneTesseramentiService(db).dettaglio(tessera_id)


@router.patch("/{tessera_id}", response_model=TesseramentoDettaglioResponse)
async def modifica_tesseramento(
    tessera_id: UUID,
    data: ModificaTesseramentoRequest,
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Corregge la tessera e/o l'anagrafica del socio (solo i campi inviati)."""
    return await GestioneTesseramentiService(db).modifica(tessera_id, data)


@router.delete("/{tessera_id}", status_code=status.HTTP_204_NO_CONTENT)
async def elimina_tesseramento(
    tessera_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")
):
    """Elimina una tessera inserita per errore, se non ha pagamenti online registrati."""
    await GestioneTesseramentiService(db).elimina(tessera_id)


# ─── Anagrafica soci ──────────────────────────────────────────────────────────

anagrafica_router = APIRouter(prefix="/dirigenza/soci", tags=["Dirigenza — Anagrafica soci"])


# Categorie di tessera; "nessuna" = soci senza tessere (solo nell'anagrafica)
FILTRO_SPORT = "^(volley|badminton|kung_fu|pickleball|sostenitore|community|nessuna)$"


@anagrafica_router.get("", response_model=SocioAnagraficaPagina)
async def lista_soci(
    q: str | None = Query(None, max_length=100),
    sport: str | None = Query(None, pattern=FILTRO_SPORT),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Elenco dei soci (anche senza tessera), con ricerca per nome, email o codice fiscale e filtro per sport."""
    return await AnagraficaSociService(db).lista(q, page, limit, sport)


# Dichiarata prima di /{socio_id}, altrimenti "scadenze" verrebbe letto come id
@anagrafica_router.get("/scadenze", response_model=ScadenzeSociPagina)
async def scadenze_soci(
    q: str | None = Query(None, max_length=100),
    sport: str | None = Query(None, pattern=FILTRO_SPORT.replace("|nessuna", "")),
    solo_da_sistemare: bool = False,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Scadenze per sport: quota della tessera, certificato medico, tessera esterna (community)."""
    return await ScadenzeSociService(db).elenco(
        q=q, sport=sport, solo_da_sistemare=solo_da_sistemare, page=page, limit=limit
    )


@anagrafica_router.get("/{socio_id}", response_model=SocioAnagraficaDettaglio)
async def dettaglio_socio(
    socio_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")
):
    return await AnagraficaSociService(db).dettaglio(socio_id)


@anagrafica_router.patch("/{socio_id}", response_model=SocioAnagraficaDettaglio)
async def modifica_socio(
    socio_id: UUID,
    data: ModificaSocioDati,
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Corregge l'anagrafica del socio (solo i campi inviati; l'email no)."""
    return await AnagraficaSociService(db).modifica(socio_id, data)
