"""
Voucher premio (es. vincitori di un torneo): assegnati dalla dirigenza a soci o ospiti, visibili al socio
nella sua area e, finché validi, nella home pubblica (grafica + nome abbreviato). Li segna usati la dirigenza.
"""
from datetime import date, datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from core.logger import logger
from models.pickleball import GiocatoreOspite, TorneoPickleball
from models.socio import Socio
from models.voucher import ImmagineVoucher, Voucher
from modules.eventi.locandina import prepara_locandina
from modules.pickleball.service import nome_breve, ospite_minorenne
from schemas.voucher import (
    UsaVoucherRequest,
    VoucherCreate,
    VoucherDirigenzaResponse,
    VoucherPubblicoResponse,
    VoucherSocioResponse,
    VoucherUpdate,
)

PREFISSO_IMMAGINE = "/voucher"  # relativo alla base dell'API, come le locandine


def oggi() -> date:
    return date.today()


def stato_effettivo(v: Voucher, giorno: date) -> str:
    if v.stato == "attivo" and v.valido_fino_a < giorno:
        return "scaduto"
    return v.stato


def immagine_url(v: Voucher) -> str | None:
    if not v.immagine_at:
        return None
    return f"{PREFISSO_IMMAGINE}/{v.id}/immagine?v={int(v.immagine_at.timestamp())}"


def solo_ultimo_torneo(vs: list, date_tornei: dict) -> list:
    """
    La home mostra solo i premiati dell'ultimo torneo: tiene i voucher del torneo con la data più recente.
    Un voucher senza torneo conta come un gruppo a sé, datato al giorno in cui è stato assegnato.
    A parità di data vince il gruppo assegnato per ultimo.
    """
    gruppi: dict = {}
    for v in vs:
        chiave = v.torneo_id if v.torneo_id in date_tornei else ("singolo", v.id)
        gruppi.setdefault(chiave, []).append(v)
    if not gruppi:
        return []

    def riferimento(chiave):
        assegnato = max(v.created_at for v in gruppi[chiave])
        giorno = date_tornei[chiave] if chiave in date_tornei else assegnato.date()
        return giorno, assegnato

    return gruppi[max(gruppi, key=riferimento)]


class VoucherService:
    def __init__(self, db: AsyncSession):
        self.db = db

    # ─── helpers ────────────────────────────────────────────────────────────

    async def _voucher(self, voucher_id: UUID) -> Voucher:
        v = await self.db.get(Voucher, voucher_id)
        if not v:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Voucher non trovato")
        return v

    async def _contesto(self, vs: list[Voucher]):
        soci_ids = {v.socio_id for v in vs if v.socio_id}
        ospiti_ids = {v.ospite_id for v in vs if v.ospite_id}
        tornei_ids = {v.torneo_id for v in vs if v.torneo_id}
        soci = {s.id: s for s in (await self.db.execute(select(Socio).where(Socio.id.in_(soci_ids)))).scalars()} \
            if soci_ids else {}
        ospiti = {o.id: o for o in (await self.db.execute(
            select(GiocatoreOspite).where(GiocatoreOspite.id.in_(ospiti_ids))
        )).scalars()} if ospiti_ids else {}
        tornei = {t.id: t.nome for t in (await self.db.execute(
            select(TorneoPickleball).where(TorneoPickleball.id.in_(tornei_ids))
        )).scalars()} if tornei_ids else {}
        return soci, ospiti, tornei

    async def _verifica_riferimenti(self, socio_id=None, ospite_id=None, torneo_id=None) -> None:
        if socio_id and not await self.db.get(Socio, socio_id):
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Socio non trovato")
        if ospite_id and not await self.db.get(GiocatoreOspite, ospite_id):
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Ospite non trovato")
        if torneo_id and not await self.db.get(TorneoPickleball, torneo_id):
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Torneo non trovato")

    def _risposta(self, v: Voucher, soci, ospiti, tornei, giorno: date) -> VoucherDirigenzaResponse:
        if v.socio_id:
            s = soci.get(v.socio_id)
            destinatario = f"{s.nome} {s.cognome}" if s else "Socio"
        else:
            o = ospiti.get(v.ospite_id)
            destinatario = f"{o.nome} {o.cognome} (ospite)" if o else "Ospite"
        return VoucherDirigenzaResponse(
            id=v.id, titolo=v.titolo, premio=v.premio, torneo_id=v.torneo_id,
            torneo_nome=tornei.get(v.torneo_id), socio_id=v.socio_id, ospite_id=v.ospite_id,
            destinatario=destinatario, valido_fino_a=v.valido_fino_a, visibile_in_home=v.visibile_in_home,
            stato=stato_effettivo(v, giorno), usato_per=v.usato_per, usato_at=v.usato_at, note=v.note,
            immagine_url=immagine_url(v), created_at=v.created_at,
        )

    async def _una(self, v: Voucher) -> VoucherDirigenzaResponse:
        await self.db.flush()
        await self.db.refresh(v)
        soci, ospiti, tornei = await self._contesto([v])
        return self._risposta(v, soci, ospiti, tornei, oggi())

    # ─── dirigenza ──────────────────────────────────────────────────────────

    async def lista(self) -> list[VoucherDirigenzaResponse]:
        vs = list((await self.db.execute(
            select(Voucher).order_by(Voucher.created_at.desc())
        )).scalars())
        soci, ospiti, tornei = await self._contesto(vs)
        giorno = oggi()
        return [self._risposta(v, soci, ospiti, tornei, giorno) for v in vs]

    async def crea(self, data: VoucherCreate) -> VoucherDirigenzaResponse:
        await self._verifica_riferimenti(data.socio_id, data.ospite_id, data.torneo_id)
        v = Voucher(**data.model_dump())
        self.db.add(v)
        resp = await self._una(v)
        logger.info("Voucher %s creato", v.id)
        return resp

    async def aggiorna(self, voucher_id: UUID, data: VoucherUpdate) -> VoucherDirigenzaResponse:
        v = await self._voucher(voucher_id)
        valori = data.model_dump(exclude_unset=True)
        if valori.pop("togli_torneo", False):
            v.torneo_id = None
            valori.pop("torneo_id", None)
        if valori.get("torneo_id"):
            await self._verifica_riferimenti(torneo_id=valori["torneo_id"])
        for campo in ("titolo", "premio", "valido_fino_a", "visibile_in_home"):
            if valori.get(campo) is not None:
                setattr(v, campo, valori[campo])
        if valori.get("torneo_id"):
            v.torneo_id = valori["torneo_id"]
        if "note" in valori:
            v.note = (valori["note"] or "").strip() or None
        logger.info("Voucher %s modificato (%s)", v.id, ", ".join(sorted(valori)))
        return await self._una(v)

    async def usa(self, voucher_id: UUID, data: UsaVoucherRequest) -> VoucherDirigenzaResponse:
        v = await self._voucher(voucher_id)
        stato = stato_effettivo(v, oggi())
        if stato == "scaduto":
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail="Voucher scaduto: se vuoi accettarlo lo stesso, prima sposta la data di validità.",
            )
        if stato != "attivo":
            raise HTTPException(status.HTTP_409_CONFLICT, detail=f"Il voucher è già {stato}.")
        v.stato, v.usato_per, v.usato_at = "usato", data.usato_per, datetime.now(timezone.utc)
        if data.note:
            v.note = data.note.strip() or v.note
        logger.info("Voucher %s usato (%s)", v.id, data.usato_per)
        return await self._una(v)

    async def ripristina(self, voucher_id: UUID) -> VoucherDirigenzaResponse:
        """Annulla un «usato» o un «annullato» segnato per errore."""
        v = await self._voucher(voucher_id)
        if v.stato == "attivo":
            raise HTTPException(status.HTTP_409_CONFLICT, detail="Il voucher è già attivo.")
        v.stato, v.usato_per, v.usato_at = "attivo", None, None
        logger.info("Voucher %s ripristinato", v.id)
        return await self._una(v)

    async def annulla(self, voucher_id: UUID) -> VoucherDirigenzaResponse:
        v = await self._voucher(voucher_id)
        if v.stato == "usato":
            raise HTTPException(status.HTTP_409_CONFLICT, detail="Il voucher è già stato usato: prima ripristinalo.")
        v.stato, v.usato_per, v.usato_at = "annullato", None, None
        logger.info("Voucher %s annullato", v.id)
        return await self._una(v)

    async def imposta_immagine(self, voucher_id: UUID, contenuto: bytes) -> VoucherDirigenzaResponse:
        v = await self._voucher(voucher_id)
        try:
            jpeg, w, h = prepara_locandina(contenuto)
        except ValueError as exc:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
        img = await self.db.get(ImmagineVoucher, v.id)
        if img:
            img.contenuto, img.content_type, img.larghezza, img.altezza = jpeg, "image/jpeg", w, h
        else:
            self.db.add(ImmagineVoucher(voucher_id=v.id, contenuto=jpeg, content_type="image/jpeg",
                                        larghezza=w, altezza=h))
        v.immagine_at = datetime.now(timezone.utc)
        return await self._una(v)

    async def rimuovi_immagine(self, voucher_id: UUID) -> VoucherDirigenzaResponse:
        v = await self._voucher(voucher_id)
        await self.db.execute(delete(ImmagineVoucher).where(ImmagineVoucher.voucher_id == v.id))
        v.immagine_at = None
        return await self._una(v)

    # ─── socio e pubblico ───────────────────────────────────────────────────

    async def miei(self, socio_id: UUID) -> list[VoucherSocioResponse]:
        vs = list((await self.db.execute(
            select(Voucher).where(Voucher.socio_id == socio_id, Voucher.stato != "annullato")
            .order_by(Voucher.valido_fino_a.desc(), Voucher.created_at.desc())
        )).scalars())
        _, _, tornei = await self._contesto(vs)
        giorno = oggi()
        return [
            VoucherSocioResponse(
                id=v.id, titolo=v.titolo, premio=v.premio, torneo_nome=tornei.get(v.torneo_id),
                valido_fino_a=v.valido_fino_a, stato=stato_effettivo(v, giorno), usato_per=v.usato_per,
                usato_at=v.usato_at, immagine_url=immagine_url(v),
            )
            for v in vs
        ]

    async def home(self) -> list[VoucherPubblicoResponse]:
        """
        Voucher ancora validi e visibili in home, solo dell'ultimo torneo; mai i minori né i soci che hanno
        chiesto la cancellazione.
        """
        giorno = oggi()
        vs = list((await self.db.execute(
            select(Voucher).where(
                Voucher.visibile_in_home.is_(True), Voucher.stato != "annullato", Voucher.valido_fino_a >= giorno,
            ).order_by(Voucher.created_at)
        )).scalars())
        soci, ospiti, tornei = await self._contesto(vs)
        mostrabili = []
        for v in vs:
            if v.socio_id:
                s = soci.get(v.socio_id)
                if not s or s.is_minor or s.nome == "RIMOSSO":
                    continue
            else:
                o = ospiti.get(v.ospite_id)
                if not o or ospite_minorenne(o, giorno) or o.nascosto_in_classifica:
                    continue
            mostrabili.append(v)
        tornei_ids = {v.torneo_id for v in mostrabili if v.torneo_id}
        date_tornei = {t.id: t.data for t in (await self.db.execute(
            select(TorneoPickleball).where(TorneoPickleball.id.in_(tornei_ids))
        )).scalars()} if tornei_ids else {}
        out = []
        for v in solo_ultimo_torneo(mostrabili, date_tornei):
            nome = nome_breve(soci[v.socio_id] if v.socio_id else ospiti[v.ospite_id])
            out.append(VoucherPubblicoResponse(
                id=v.id, titolo=v.titolo, premio=v.premio, nome=nome, torneo_nome=tornei.get(v.torneo_id),
                valido_fino_a=v.valido_fino_a, immagine_url=immagine_url(v),
            ))
        return out

    async def immagine(self, voucher_id: UUID) -> ImmagineVoucher:
        img = await self.db.get(ImmagineVoucher, voucher_id)
        if not img:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Immagine non trovata")
        return img
