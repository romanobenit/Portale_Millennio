"""
Scadenze dei soci per la dirigenza (pagina Soci → Scadenze), divise per categoria di tessera.

Per ogni socio e categoria si guarda l'ultima tessera (attiva, in attesa di pagamento o scaduta):
- quota: validità della tessera Millennio (30 giugno), oppure «da pagare» se il pagamento non è arrivato;
  la community non scade;
- certificato medico: tipo e scadenza, o «mancante»; non previsto per sostenitori e community;
- tessera esterna (solo community): l'ultima tessera dell'altra ASD non rifiutata.

Informativo come il certificato medico: non cambia nulla nelle tessere. I soci cancellati (procedura GDPR)
non compaiono. L'elenco è calcolato in memoria (poche centinaia di tessere) e poi paginato.
"""
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.socio import Socio
from models.tessera import Tessera
from models.tessera_esterna import TesseraEsterna
from modules.soci.anagrafica_dirigenza import filtro_ricerca
from schemas.tesseramento import ScadenzaSocioRiga, ScadenzaVoce, ScadenzeSociPagina

GIORNI_PREAVVISO = 30
STATI_CONSIDERATI = ("attiva", "in_attesa_pagamento", "scaduta")
SENZA_CERTIFICATO = {"sostenitore", "community"}
DA_SISTEMARE = {"scaduta", "in_scadenza", "mancante", "da_pagare"}
TIPI_CERTIFICATO = {"non_agonistico": "non agonistico", "agonistico": "agonistico"}


def stato_data(d: date | None, oggi: date) -> str | None:
    if d is None:
        return None
    if d < oggi:
        return "scaduta"
    if d <= oggi + timedelta(days=GIORNI_PREAVVISO):
        return "in_scadenza"
    return "ok"


def voce_quota(t: Tessera, oggi: date) -> ScadenzaVoce:
    if t.stato == "in_attesa_pagamento":
        return ScadenzaVoce(data=None, stato="da_pagare")
    if t.sport == "community":
        return ScadenzaVoce(data=None, stato="ok", dettaglio="non scade")
    stato = "scaduta" if t.stato == "scaduta" else stato_data(t.data_scadenza, oggi)
    return ScadenzaVoce(data=t.data_scadenza, stato=stato)


def voce_certificato(t: Tessera, oggi: date) -> ScadenzaVoce:
    if t.sport in SENZA_CERTIFICATO:
        return ScadenzaVoce(data=None, stato=None)
    if not t.certificato_medico_tipo or not t.certificato_medico_scadenza:
        return ScadenzaVoce(data=None, stato="mancante")
    return ScadenzaVoce(
        data=t.certificato_medico_scadenza,
        stato=stato_data(t.certificato_medico_scadenza, oggi),
        dettaglio=TIPI_CERTIFICATO.get(t.certificato_medico_tipo, t.certificato_medico_tipo),
    )


def voce_tessera_esterna(t: Tessera, esterna: TesseraEsterna | None, oggi: date) -> ScadenzaVoce:
    if t.sport != "community":
        return ScadenzaVoce(data=None, stato=None)
    if esterna is None:
        return ScadenzaVoce(data=None, stato="mancante")
    return ScadenzaVoce(data=esterna.data_scadenza, stato=stato_data(esterna.data_scadenza, oggi),
                        dettaglio=esterna.ente)


def riga(t: Tessera, s: Socio, esterna: TesseraEsterna | None, oggi: date) -> ScadenzaSocioRiga:
    quota = voce_quota(t, oggi)
    certificato = voce_certificato(t, oggi)
    tessera_esterna = voce_tessera_esterna(t, esterna, oggi)
    return ScadenzaSocioRiga(
        socio_id=s.id, tessera_id=t.id, nome=s.nome, cognome=s.cognome, is_minor=bool(s.is_minor),
        categoria=t.sport, numero_tessera=t.numero_tessera, stato_tessera=t.stato, anno_sportivo=t.anno_sportivo,
        quota=quota, certificato=certificato, tessera_esterna=tessera_esterna,
        da_sistemare=any(v.stato in DA_SISTEMARE for v in (quota, certificato, tessera_esterna)),
    )


def chiave_ordine(r: ScadenzaSocioRiga):
    """Prima le righe da sistemare, poi la scadenza più vicina, poi il nome."""
    date_rilevanti = [v.data for v in (r.quota, r.certificato, r.tessera_esterna) if v.data]
    return (not r.da_sistemare, min(date_rilevanti) if date_rilevanti else date.max,
            r.cognome.lower(), r.nome.lower())


class ScadenzeSociService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _righe(self, q: str | None, oggi: date) -> list[ScadenzaSocioRiga]:
        condizioni = filtro_ricerca(q) if q and q.strip() else []
        coppie = (await self.db.execute(
            select(Tessera, Socio)
            .join(Socio, Socio.id == Tessera.socio_id)
            .where(Tessera.stato.in_(STATI_CONSIDERATI), Socio.nome != "RIMOSSO", *condizioni)
            # l'ultima tessera per socio e categoria
            .distinct(Tessera.socio_id, Tessera.sport)
            .order_by(Tessera.socio_id, Tessera.sport, Tessera.created_at.desc())
        )).all()
        community = [s.id for t, s in coppie if t.sport == "community"]
        esterne: dict[UUID, TesseraEsterna] = {}
        if community:
            for e in (await self.db.execute(
                select(TesseraEsterna)
                .where(TesseraEsterna.socio_id.in_(community), TesseraEsterna.verifica_stato != "rifiutata")
                .distinct(TesseraEsterna.socio_id)
                .order_by(TesseraEsterna.socio_id, TesseraEsterna.created_at.desc())
            )).scalars().all():
                esterne[e.socio_id] = e
        return [riga(t, s, esterne.get(s.id), oggi) for t, s in coppie]

    async def elenco(
        self, *, q: str | None, sport: str | None, solo_da_sistemare: bool, page: int, limit: int,
        oggi: date | None = None,
    ) -> ScadenzeSociPagina:
        oggi = oggi or date.today()
        tutte = await self._righe(q, oggi)
        tessere_per_sport: dict[str, int] = {}
        da_sistemare_per_sport: dict[str, int] = {}
        for r in tutte:
            tessere_per_sport[r.categoria] = tessere_per_sport.get(r.categoria, 0) + 1
            if r.da_sistemare:
                da_sistemare_per_sport[r.categoria] = da_sistemare_per_sport.get(r.categoria, 0) + 1
        righe = [r for r in tutte if (not sport or r.categoria == sport) and (not solo_da_sistemare or r.da_sistemare)]
        righe.sort(key=chiave_ordine)
        inizio = (page - 1) * limit
        return ScadenzeSociPagina(
            items=righe[inizio:inizio + limit], total=len(righe), page=page, limit=limit,
            da_sistemare_per_sport=da_sistemare_per_sport, tessere_per_sport=tessere_per_sport,
        )
