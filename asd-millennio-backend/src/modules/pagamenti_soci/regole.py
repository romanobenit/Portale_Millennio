"""Regole pure del registro dei pagamenti dei soci (senza database)."""
import calendar
from datetime import date

MESI_PER_PERIODO = {"unica": 0, "mensile": 1, "trimestrale": 3, "semestrale": 6, "annuale": 12}
ORDINE_STATO = {"in_ritardo": 0, "da_pagare": 1, "pagato": 2, "annullato": 3}


def aggiungi_mesi(d: date, mesi: int) -> date:
    """Sposta di `mesi` mantenendo il giorno; a fine mese resta a fine mese (31/01 + 1 → 28/02)."""
    ultimo = calendar.monthrange(d.year, d.month)[1]
    m = d.month - 1 + mesi
    anno, mese = d.year + m // 12, m % 12 + 1
    ultimo_nuovo = calendar.monthrange(anno, mese)[1]
    giorno = ultimo_nuovo if d.day == ultimo else min(d.day, ultimo_nuovo)
    return date(anno, mese, giorno)


def serie_rate(periodicita: str, inizio: date, fine: date, scadenza: date, rate: int) -> list[tuple[date, date, date]]:
    """Periodi (inizio, fine, scadenza) di `rate` rate consecutive."""
    passo = MESI_PER_PERIODO[periodicita]
    return [
        (aggiungi_mesi(inizio, i * passo), aggiungi_mesi(fine, i * passo), aggiungi_mesi(scadenza, i * passo))
        for i in range(rate)
    ]


def stato_riga(stato: str, scadenza: date, oggi: date) -> str:
    return "in_ritardo" if stato == "da_pagare" and scadenza < oggi else stato


def periodo_anno_sportivo(anno_sportivo: str | None) -> tuple[date, date] | None:
    """"2026-2027" → 1/7/2026 – 30/6/2027."""
    try:
        inizio, fine = (int(x) for x in (anno_sportivo or "").split("-"))
    except ValueError:
        return None
    return date(inizio, 7, 1), date(fine, 6, 30)


def si_sovrappone(inizio: date, fine: date, dal: date | None, al: date | None) -> bool:
    return (dal is None or fine >= dal) and (al is None or inizio <= al)


def chiave_ordine(stato: str, scadenza: date, pagato_il: date | None, cognome: str, nome: str):
    """Prima i ritardi e i da pagare (scadenza più vicina), poi i pagati (più recenti), poi gli annullati."""
    if stato in ("in_ritardo", "da_pagare"):
        tempo = scadenza.toordinal()
    else:
        tempo = -(pagato_il or scadenza).toordinal()
    return (ORDINE_STATO[stato], tempo, cognome.lower(), nome.lower())
