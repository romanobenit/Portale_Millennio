from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import RequireDirigenza, get_current_user
from models.socio import Socio
from modules.eventi.locandina import MAX_BYTES as IMMAGINE_MAX_BYTES
from modules.voucher.service import VoucherService
from schemas.voucher import (
    UsaVoucherRequest,
    VoucherCreate,
    VoucherDirigenzaResponse,
    VoucherPubblicoResponse,
    VoucherSocioResponse,
    VoucherUpdate,
)

router = APIRouter(prefix="/voucher", tags=["Voucher premio"])
dirigenza_router = APIRouter(prefix="/dirigenza/voucher", tags=["Dirigenza — Voucher premio"])


@router.get("/home", response_model=list[VoucherPubblicoResponse])
async def voucher_home(db: AsyncSession = Depends(get_db, scope="function")):
    """Pubblico: premiati con voucher ancora valido (nome abbreviato, mai minori)."""
    return await VoucherService(db).home()


@router.get("/me", response_model=list[VoucherSocioResponse])
async def miei_voucher(user: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db, scope="function")):
    socio = (await db.execute(select(Socio).where(Socio.keycloak_user_id == user["sub"]))).scalar_one_or_none()
    if not socio:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Profilo non trovato")
    return await VoucherService(db).miei(socio.id)


@router.get("/{voucher_id}/immagine", include_in_schema=False)
async def immagine_voucher(voucher_id: UUID, db: AsyncSession = Depends(get_db, scope="function")):
    """Grafica del voucher (contiene solo il nome di battesimo). URL versionato: cache lunga."""
    img = await VoucherService(db).immagine(voucher_id)
    return Response(
        content=img.contenuto,
        media_type=img.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@dirigenza_router.get("", response_model=list[VoucherDirigenzaResponse])
async def lista(_=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")):
    return await VoucherService(db).lista()


@dirigenza_router.post("", response_model=VoucherDirigenzaResponse, status_code=201)
async def crea(data: VoucherCreate, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")):
    return await VoucherService(db).crea(data)


@dirigenza_router.patch("/{voucher_id}", response_model=VoucherDirigenzaResponse)
async def aggiorna(
    voucher_id: UUID, data: VoucherUpdate, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")
):
    return await VoucherService(db).aggiorna(voucher_id, data)


@dirigenza_router.post("/{voucher_id}/usa", response_model=VoucherDirigenzaResponse)
async def usa(
    voucher_id: UUID, data: UsaVoucherRequest, _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    return await VoucherService(db).usa(voucher_id, data)


@dirigenza_router.post("/{voucher_id}/ripristina", response_model=VoucherDirigenzaResponse)
async def ripristina(voucher_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")):
    return await VoucherService(db).ripristina(voucher_id)


@dirigenza_router.post("/{voucher_id}/annulla", response_model=VoucherDirigenzaResponse)
async def annulla(voucher_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")):
    return await VoucherService(db).annulla(voucher_id)


@dirigenza_router.put("/{voucher_id}/immagine", response_model=VoucherDirigenzaResponse)
async def carica_immagine(
    voucher_id: UUID, file: UploadFile = File(...), _=RequireDirigenza,
    db: AsyncSession = Depends(get_db, scope="function"),
):
    return await VoucherService(db).imposta_immagine(voucher_id, await file.read(IMMAGINE_MAX_BYTES + 1))


@dirigenza_router.delete("/{voucher_id}/immagine", response_model=VoucherDirigenzaResponse)
async def rimuovi_immagine(voucher_id: UUID, _=RequireDirigenza, db: AsyncSession = Depends(get_db, scope="function")):
    return await VoucherService(db).rimuovi_immagine(voucher_id)
