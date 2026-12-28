"""
Archivio delle partite confermate del club, per i soci.

Stesse regole di riservatezza della classifica: nomi abbreviati ("Mario R."); i minori, i soci
cancellati (procedura GDPR), chi ha tolto la visibilità in classifica e gli ospiti nascosti o
minorenni compaiono come «Giocatore», senza nome. Niente id dei giocatori né note delle partite.
"""
from datetime import date
from uuid import UUID

from sqlalchemy import exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.pickleball import GiocatoreOspite, GiocatorePartita, PartitaPickleball, ProfiloAtleta, TorneoPickleball
from models.socio import Socio
from modules.pickleball.service import PickleballService, nome_breve, ospite_minorenne
from schemas.pickleball import ArchivioPartiteResponse, GiocatoreArchivio, PartitaArchivio, TorneoArchivio

NOME_RISERVATO = "Giocatore"


def socio_riservato(s: Socio, visibile_in_classifica: bool | None) -> bool:
    return bool(s.is_minor) or s.nome == "RIMOSSO" or visibile_in_classifica is False


def ospite_riservato(o: GiocatoreOspite, oggi: date) -> bool:
    return bool(o.nascosto_in_classifica) or ospite_minorenne(o, oggi)


def nome_in_archivio(giocatore, riservato: bool) -> str:
    return NOME_RISERVATO if riservato else nome_breve(giocatore)


class ArchivioService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.pb = PickleballService(db)

    async def archivio(
        self,
        *,
        viewer_id: UUID | None,
        formato: str | None = None,
        tipo: str | None = None,          # "torneo" | "amichevole"
        torneo_id: UUID | None = None,
        solo_mie: bool = False,
        page: int = 1,
        limit: int = 20,
    ) -> ArchivioPartiteResponse:
        q = select(PartitaPickleball).where(PartitaPickleball.stato == "confermata")
        if formato:
            q = q.where(PartitaPickleball.formato == formato)
        di_torneo = or_(PartitaPickleball.torneo_id.is_not(None), PartitaPickleball.torneo.is_not(None))
        if tipo == "torneo":
            q = q.where(di_torneo)
        elif tipo == "amichevole":
            q = q.where(~di_torneo)
        if torneo_id:
            q = q.where(PartitaPickleball.torneo_id == torneo_id)
        if solo_mie and viewer_id:
            q = q.where(exists().where(
                GiocatorePartita.partita_id == PartitaPickleball.id, GiocatorePartita.socio_id == viewer_id
            ))

        totale = (await self.db.execute(select(func.count()).select_from(q.subquery()))).scalar_one()
        partite = (
            await self.db.execute(
                q.order_by(PartitaPickleball.data.desc(), PartitaPickleball.created_at.desc())
                .offset((page - 1) * limit).limit(limit)
            )
        ).scalars().all()

        return ArchivioPartiteResponse(
            partite=await self._righe(list(partite), viewer_id),
            totale=totale, page=page, limit=limit, tornei=await self._tornei(),
        )

    async def _righe(self, partite: list[PartitaPickleball], viewer_id: UUID | None) -> list[PartitaArchivio]:
        gioc = await self.pb._giocatori([p.id for p in partite])
        tutti = [g for lst in gioc.values() for g in lst]
        soci = await self.pb._soci([g.socio_id for g in tutti])
        ospiti = await self.pb._ospiti([g.ospite_id for g in tutti])
        visibilita: dict = {}
        if soci:
            r = await self.db.execute(
                select(ProfiloAtleta.socio_id, ProfiloAtleta.visibile_in_classifica)
                .where(ProfiloAtleta.socio_id.in_(list(soci)))
            )
            visibilita = dict(r.all())
        tornei_ids = {p.torneo_id for p in partite if p.torneo_id}
        nomi_tornei: dict = {}
        if tornei_ids:
            r = await self.db.execute(
                select(TorneoPickleball.id, TorneoPickleball.nome).where(TorneoPickleball.id.in_(tornei_ids))
            )
            nomi_tornei = dict(r.all())
        oggi = date.today()

        def giocatore(g: GiocatorePartita) -> GiocatoreArchivio:
            if g.socio_id:
                s = soci.get(g.socio_id)
                if s is None:
                    return GiocatoreArchivio(nome=NOME_RISERVATO, squadra=g.squadra)
                tu = g.socio_id == viewer_id
                # chi guarda vede sempre il proprio nome, anche se ha scelto di non comparire
                nome = nome_breve(s) if tu else nome_in_archivio(s, socio_riservato(s, visibilita.get(s.id)))
                return GiocatoreArchivio(nome=nome, squadra=g.squadra, tu=tu)
            o = ospiti.get(g.ospite_id)
            if o is None or ospite_riservato(o, oggi):
                return GiocatoreArchivio(nome=NOME_RISERVATO, squadra=g.squadra)
            return GiocatoreArchivio(nome=nome_breve(o), ospite=True, squadra=g.squadra)

        return [
            PartitaArchivio(
                id=p.id, formato=p.formato, data=p.data, punteggi=p.punteggi, vincitore=p.vincitore,
                torneo=nomi_tornei.get(p.torneo_id, p.torneo), categoria=p.categoria, fase=p.fase,
                walkover=p.walkover, fuori_classifica=p.fuori_classifica,
                giocatori=[giocatore(g) for g in sorted(gioc[p.id], key=lambda g: g.squadra)],
            )
            for p in partite
        ]

    async def _tornei(self) -> list[TorneoArchivio]:
        r = await self.db.execute(
            select(TorneoPickleball.id, TorneoPickleball.nome, TorneoPickleball.data)
            .where(exists().where(
                PartitaPickleball.torneo_id == TorneoPickleball.id, PartitaPickleball.stato == "confermata"
            ))
            .order_by(TorneoPickleball.data.desc())
        )
        return [TorneoArchivio(id=i, nome=n, data=d) for i, n, d in r.all()]
