from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import RequireDirigenza
from modules.soci.anagrafica_dirigenza import AnagraficaSociService
from modules.soci.gestione_tesseramenti import GestioneTesseramentiService
from schemas.tesseramento import (
    ModificaSocioDati,
    ModificaTesseramentoRequest,
    SocioAnagraficaDettaglio,
    SocioAnagraficaPagina,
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


@anagrafica_router.get("", response_model=SocioAnagraficaPagina)
async def lista_soci(
    q: str | None = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Elenco dei soci (anche senza tessera), con ricerca per nome, email o codice fiscale."""
    return await AnagraficaSociService(db).lista(q, page, limit)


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
