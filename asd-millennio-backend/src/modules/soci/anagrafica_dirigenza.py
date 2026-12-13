"""
Anagrafica dei soci per la dirigenza: elenco con ricerca e correzione dei dati, anche per chi
non ha tessere (soci registrati sul sito o abbinati ai risultati del pickleball).

- Stesse regole della correzione da «Modifica» nei tesseramenti (`modifica_anagrafica`).
- L'email non si cambia: è quella dell'accesso. Per i minori non si mostra (è sintetica).
- Nei log solo identificativi e nomi dei campi, mai i valori anagrafici.
"""
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from core.logger import logger
from models.socio import Socio
from models.tessera import Tessera
from modules.soci.gestione_tesseramenti import modifica_anagrafica
from schemas.tesseramento import (
    ModificaSocioDati,
    SocioAnagraficaDettaglio,
    SocioAnagraficaPagina,
    SocioAnagraficaRiga,
    TesseraBreve,
)


def filtro_ricerca(q: str):
    """Cerca in nome, cognome (in entrambi gli ordini), email e codice fiscale."""
    parole = q.replace("%", " ").replace("_", " ").split()
    condizioni = []
    for p in parole[:5]:
        like = f"%{p}%"
        condizioni.append(or_(
            Socio.nome.ilike(like), Socio.cognome.ilike(like),
            Socio.email.ilike(like), Socio.codice_fiscale.ilike(like),
        ))
    return condizioni


class AnagraficaSociService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def lista(self, q: str | None, page: int, limit: int) -> SocioAnagraficaPagina:
        condizioni = filtro_ricerca(q) if q and q.strip() else []
        totale = (await self.db.execute(select(func.count()).select_from(Socio).where(*condizioni))).scalar_one()
        soci = (
            await self.db.execute(
                select(Socio).where(*condizioni)
                .order_by(func.lower(Socio.cognome), func.lower(Socio.nome), Socio.id)
                .offset((page - 1) * limit).limit(limit)
            )
        ).scalars().all()
        tessere: dict[UUID, list[Tessera]] = {s.id: [] for s in soci}
        if soci:
            for t in (await self.db.execute(
                select(Tessera).where(Tessera.socio_id.in_(tessere.keys())).order_by(Tessera.created_at)
            )).scalars().all():
                tessere[t.socio_id].append(t)
        return SocioAnagraficaPagina(
            items=[
                SocioAnagraficaRiga(
                    socio_id=s.id, nome=s.nome, cognome=s.cognome, codice_fiscale=s.codice_fiscale,
                    email=None if s.is_minor else s.email, is_minor=s.is_minor,
                    tessere=len(tessere[s.id]),
                    tessere_attive=sorted({t.sport for t in tessere[s.id] if t.stato == "attiva"}),
                )
                for s in soci
            ],
            total=totale, page=page, limit=limit,
        )

    async def _socio(self, socio_id: UUID, *, per_modifica: bool = False) -> Socio:
        stmt = select(Socio).where(Socio.id == socio_id)
        if per_modifica:
            stmt = stmt.with_for_update()
        s = (await self.db.execute(stmt)).scalar_one_or_none()
        if not s:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Socio non trovato")
        return s

    async def dettaglio(self, socio_id: UUID) -> SocioAnagraficaDettaglio:
        s = await self._socio(socio_id)
        tutore = None
        if s.tutore_id:
            t = aliased(Socio)
            riga = (await self.db.execute(select(t.nome, t.cognome).where(t.id == s.tutore_id))).first()
            tutore = f"{riga.nome} {riga.cognome}" if riga else None
        tessere = (
            await self.db.execute(select(Tessera).where(Tessera.socio_id == s.id).order_by(Tessera.created_at.desc()))
        ).scalars().all()
        return SocioAnagraficaDettaglio(
            socio_id=s.id, nome=s.nome, cognome=s.cognome, codice_fiscale=s.codice_fiscale,
            data_nascita=s.data_nascita, email=None if s.is_minor else s.email,
            telefono=s.telefono, indirizzo=s.indirizzo, is_minor=s.is_minor, tutore=tutore,
            account=bool(s.keycloak_user_id), created_at=s.created_at,
            tessere=[
                TesseraBreve(tessera_id=t.id, numero_tessera=t.numero_tessera, categoria=t.sport,
                             stato=t.stato, anno_sportivo=t.anno_sportivo)
                for t in tessere
            ],
        )

    async def modifica(self, socio_id: UUID, dati: ModificaSocioDati) -> SocioAnagraficaDettaglio:
        s = await self._socio(socio_id, per_modifica=True)
        campi = await modifica_anagrafica(self.db, s, dati.model_dump(exclude_unset=True))
        await self.db.flush()
        if campi:
            logger.info("Dirigenza: anagrafica del socio %s modificata (campi: %s)", s.id, ", ".join(sorted(campi)))
        return await self.dettaglio(s.id)
