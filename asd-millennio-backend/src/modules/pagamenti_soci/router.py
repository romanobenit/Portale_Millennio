from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import RequireDirigenza
from models.socio import Socio
from modules.pagamenti_soci.service import PagamentiSociService
from schemas.pagamenti_soci import PagamentiPagina, PagamentoCreate, PagamentoUpdate

router = APIRouter(prefix="/dirigenza/pagamenti", tags=["Dirigenza — Pagamenti soci"])


@router.get("", response_model=PagamentiPagina)
async def elenco_pagamenti(
    q: str | None = Query(None, max_length=100),
    tipo: str | None = Query(None, pattern="^(quota_tessera|rata_corso)$"),
    sport: str | None = Query(None, pattern="^(volley|badminton|kung_fu|pickleball|sostenitore|community)$"),
    stato: str | None = Query(None, pattern="^(da_pagare|in_ritardo|pagato|annullato)$"),
    dal: date | None = None,
    al: date | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Quote e rate dei soci nel periodo (sovrapposizione col periodo pagato), con riepilogo degli importi."""
    return await PagamentiSociService(db).elenco(
        q=q, tipo=tipo, sport=sport, stato=stato, dal=dal, al=al, page=page, limit=limit
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def registra_pagamento(
    data: PagamentoCreate, user: dict = RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")
) -> dict:
    """Registra una quota o una o più rate (da pagare o già pagate)."""
    operatore_id = (
        await db.execute(select(Socio.id).where(Socio.keycloak_user_id == user["sub"]))
    ).scalar_one_or_none()
    ids = await PagamentiSociService(db).registra(data, operatore_id)
    return {"ids": [str(i) for i in ids]}


@router.patch("/{pagamento_id}", status_code=status.HTTP_204_NO_CONTENT)
async def modifica_pagamento(
    pagamento_id: UUID, data: PagamentoUpdate, _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    """Correzioni, «pagato» (metodo e data), «da pagare» o «annullato». Non si cancella."""
    await PagamentiSociService(db).modifica(pagamento_id, data)
