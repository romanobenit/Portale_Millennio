"""
Registro dei pagamenti dei soci (dirigenza): quote della tessera e rate dei corsi, con periodo, scadenza e
metodo. Accanto alle righe del registro si mostrano, in sola lettura, le quote pagate online con Stripe
(pagamento_tessera). Il registro non sposta denaro e non tocca tessere né credito interno. Nei log solo id.
"""
from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.logger import logger
from models.pagamento_socio import PagamentoSocio
from models.pagamento_tessera import PagamentoTessera
from models.socio import Socio
from models.tessera import Tessera
from modules.pagamenti_soci.regole import (
    chiave_ordine,
    periodo_anno_sportivo,
    serie_rate,
    si_sovrappone,
    stato_riga,
)
from modules.soci.anagrafica_dirigenza import filtro_ricerca
from schemas.pagamenti_soci import (
    SPORT_CORSI,
    PagamentiPagina,
    PagamentoCreate,
    PagamentoRiga,
    PagamentoUpdate,
    RiepilogoPagamenti,
)


def _note(v: str | None) -> str | None:
    v = (v or "").strip()
    return v or None


class PagamentiSociService:
    def __init__(self, db: AsyncSession):
        self.db = db

    # ─── Elenco ──────────────────────────────────────────────────────────────

    async def elenco(
        self, *, q: str | None, tipo: str | None, sport: str | None, stato: str | None,
        dal: date | None, al: date | None, page: int, limit: int, oggi: date | None = None,
    ) -> PagamentiPagina:
        oggi = oggi or date.today()
        cerca = filtro_ricerca(q) if q and q.strip() else []
        righe: list[PagamentoRiga] = []

        stmt = (
            select(PagamentoSocio, Socio, Tessera.numero_tessera)
            .join(Socio, Socio.id == PagamentoSocio.socio_id)
            .outerjoin(Tessera, Tessera.id == PagamentoSocio.tessera_id)
            .where(*cerca)
        )
        if tipo:
            stmt = stmt.where(PagamentoSocio.tipo == tipo)
        if sport:
            stmt = stmt.where(PagamentoSocio.sport == sport)
        for p, s, numero in (await self.db.execute(stmt)).all():
            righe.append(PagamentoRiga(
                id=p.id, origine="registro", socio_id=s.id, nome=s.nome, cognome=s.cognome,
                is_minor=bool(s.is_minor), tipo=p.tipo, sport=p.sport, numero_tessera=numero,
                periodicita=p.periodicita, periodo_inizio=p.periodo_inizio, periodo_fine=p.periodo_fine,
                scadenza=p.scadenza, importo_eur=Decimal(p.importo_eur), stato=stato_riga(p.stato, p.scadenza, oggi),
                metodo=p.metodo, pagato_il=p.pagato_il, note=p.note,
            ))

        # Quote pagate online (Stripe): sola lettura, intestate al titolare della tessera
        if tipo in (None, "quota_tessera"):
            stmt = (
                select(PagamentoTessera, Tessera, Socio)
                .join(Tessera, Tessera.id == PagamentoTessera.tessera_id)
                .join(Socio, Socio.id == Tessera.socio_id)
                .where(PagamentoTessera.stato == "pagato", *cerca)
            )
            if sport:
                stmt = stmt.where(Tessera.sport == sport)
            for pt, t, s in (await self.db.execute(stmt)).all():
                pagato_il = (pt.updated_at or pt.created_at).date()
                periodo = periodo_anno_sportivo(t.anno_sportivo) or (
                    t.data_emissione or pagato_il, t.data_scadenza or t.data_emissione or pagato_il
                )
                righe.append(PagamentoRiga(
                    id=pt.id, origine="online", socio_id=s.id, nome=s.nome, cognome=s.cognome,
                    is_minor=bool(s.is_minor), tipo="quota_tessera", sport=t.sport, numero_tessera=t.numero_tessera,
                    periodicita="annuale" if t.data_scadenza else "unica",
                    periodo_inizio=periodo[0], periodo_fine=max(periodo), scadenza=pagato_il,
                    importo_eur=Decimal(pt.importo_eur), stato="pagato", metodo="online", pagato_il=pagato_il,
                    note=None,
                ))

        righe = [r for r in righe if si_sovrappone(r.periodo_inizio, r.periodo_fine, dal, al)]
        riepilogo = self._riepilogo(righe)
        if stato:
            righe = [r for r in righe if r.stato == stato]
        righe.sort(key=lambda r: chiave_ordine(r.stato, r.scadenza, r.pagato_il, r.cognome, r.nome))
        inizio = (page - 1) * limit
        return PagamentiPagina(items=righe[inizio:inizio + limit], total=len(righe), page=page, limit=limit,
                               riepilogo=riepilogo)

    @staticmethod
    def _riepilogo(righe: list[PagamentoRiga]) -> RiepilogoPagamenti:
        def somma(stati: set[str]) -> tuple[Decimal, int]:
            sel = [r.importo_eur for r in righe if r.stato in stati]
            return sum(sel, Decimal("0")), len(sel)

        incassato, pagati = somma({"pagato"})
        da_incassare, da_pagare = somma({"da_pagare", "in_ritardo"})
        ritardo, in_ritardo = somma({"in_ritardo"})
        return RiepilogoPagamenti(incassato_eur=incassato, pagati=pagati, da_incassare_eur=da_incassare,
                                  da_pagare=da_pagare, in_ritardo_eur=ritardo, in_ritardo=in_ritardo)

    # ─── Registrazione e correzioni ─────────────────────────────────────────

    async def registra(self, data: PagamentoCreate, operatore_id: UUID | None) -> list[UUID]:
        if not (await self.db.execute(select(Socio.id).where(Socio.id == data.socio_id))).scalar_one_or_none():
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Socio non trovato")
        if data.tessera_id:
            proprietario = (await self.db.execute(
                select(Tessera.socio_id).where(Tessera.id == data.tessera_id)
            )).scalar_one_or_none()
            if proprietario != data.socio_id:
                raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La tessera non è di questo socio")
        nuovi = []
        for inizio, fine, scadenza in serie_rate(
            data.periodicita, data.periodo_inizio, data.periodo_fine, data.scadenza, data.rate
        ):
            p = PagamentoSocio(
                socio_id=data.socio_id, tipo=data.tipo, sport=data.sport, tessera_id=data.tessera_id,
                periodicita=data.periodicita, periodo_inizio=inizio, periodo_fine=fine, scadenza=scadenza,
                importo_eur=data.importo_eur, note=_note(data.note), operatore_id=operatore_id,
                stato="pagato" if data.pagato else "da_pagare",
                metodo=data.pagato.metodo if data.pagato else None,
                pagato_il=data.pagato.pagato_il if data.pagato else None,
            )
            self.db.add(p)
            nuovi.append(p)
        await self.db.flush()
        logger.info("Dirigenza: %d pagamenti registrati per il socio %s", len(nuovi), data.socio_id)
        return [p.id for p in nuovi]

    async def modifica(self, pagamento_id: UUID, data: PagamentoUpdate) -> None:
        p = (await self.db.execute(
            select(PagamentoSocio).where(PagamentoSocio.id == pagamento_id).with_for_update()
        )).scalar_one_or_none()
        if not p:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Pagamento non trovato (quelli online non si modificano)")
        d = data.model_dump(exclude_unset=True)
        for campo in ("sport", "periodicita", "periodo_inizio", "periodo_fine", "scadenza", "importo_eur", "stato"):
            if campo in d and d[campo] is None:
                raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Il campo {campo} è obbligatorio")
        if "note" in d:
            d["note"] = _note(d["note"])
        stato = d.get("stato", p.stato)
        if stato == "pagato":
            d["metodo"] = d.get("metodo") or p.metodo
            if not d["metodo"]:
                raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Indica il metodo di pagamento")
            d["pagato_il"] = d.get("pagato_il") or p.pagato_il or date.today()
        elif stato == "da_pagare":
            d["metodo"], d["pagato_il"] = None, None
        inizio = d.get("periodo_inizio", p.periodo_inizio)
        if d.get("periodo_fine", p.periodo_fine) < inizio:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La fine del periodo non può precedere l'inizio")
        if p.tipo == "rata_corso" and d.get("sport", p.sport) not in SPORT_CORSI:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Le rate dei corsi sono solo per gli sport")
        campi = [c for c, v in d.items() if getattr(p, c) != v]
        for c in campi:
            setattr(p, c, d[c])
        await self.db.flush()
        if campi:
            logger.info("Dirigenza: pagamento %s modificato (campi: %s)", p.id, ", ".join(sorted(campi)))
