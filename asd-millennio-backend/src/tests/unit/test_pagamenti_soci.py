from datetime import date
from uuid import uuid4

import pytest
from pydantic import ValidationError

from modules.pagamenti_soci.regole import (
    aggiungi_mesi,
    chiave_ordine,
    periodo_anno_sportivo,
    serie_rate,
    si_sovrappone,
    stato_riga,
)
from schemas.pagamenti_soci import PagamentoCreate


def test_aggiungi_mesi_fine_mese():
    assert aggiungi_mesi(date(2027, 1, 31), 1) == date(2027, 2, 28)
    assert aggiungi_mesi(date(2027, 2, 28), 1) == date(2027, 3, 31)  # fine mese resta fine mese
    assert aggiungi_mesi(date(2027, 1, 15), 12) == date(2028, 1, 15)
    assert aggiungi_mesi(date(2026, 11, 10), 3) == date(2027, 2, 10)


def test_serie_rate_mensili():
    s = serie_rate("mensile", date(2027, 1, 1), date(2027, 1, 31), date(2027, 1, 10), 3)
    assert s == [
        (date(2027, 1, 1), date(2027, 1, 31), date(2027, 1, 10)),
        (date(2027, 2, 1), date(2027, 2, 28), date(2027, 2, 10)),
        (date(2027, 3, 1), date(2027, 3, 31), date(2027, 3, 10)),
    ]


def test_stato_in_ritardo():
    oggi = date(2027, 1, 15)
    assert stato_riga("da_pagare", date(2027, 1, 14), oggi) == "in_ritardo"
    assert stato_riga("da_pagare", date(2027, 1, 15), oggi) == "da_pagare"
    assert stato_riga("pagato", date(2027, 1, 1), oggi) == "pagato"


def test_periodo_e_sovrapposizione():
    assert periodo_anno_sportivo("2026-2027") == (date(2026, 7, 1), date(2027, 6, 30))
    assert periodo_anno_sportivo(None) is None
    assert si_sovrappone(date(2027, 1, 1), date(2027, 1, 31), date(2027, 1, 20), None)
    assert not si_sovrappone(date(2027, 1, 1), date(2027, 1, 31), date(2027, 2, 1), date(2027, 2, 28))


def test_ordine():
    righe = [
        ("pagato", date(2027, 1, 1), date(2027, 1, 5), "B", "x"),
        ("in_ritardo", date(2027, 1, 2), None, "Z", "x"),
        ("da_pagare", date(2027, 2, 1), None, "A", "x"),
        ("annullato", date(2027, 1, 1), None, "A", "x"),
    ]
    assert [r[0] for r in sorted(righe, key=lambda r: chiave_ordine(*r))] == [
        "in_ritardo", "da_pagare", "pagato", "annullato"]


def _base(**kw):
    d = dict(socio_id=uuid4(), tipo="rata_corso", sport="volley", periodicita="mensile",
             periodo_inizio=date(2027, 1, 1), periodo_fine=date(2027, 1, 31), scadenza=date(2027, 1, 10),
             importo_eur="40.00")
    d.update(kw)
    return d


def test_validazioni_creazione():
    PagamentoCreate(**_base(rate=10))
    with pytest.raises(ValidationError):
        PagamentoCreate(**_base(sport="sostenitore"))           # rate dei corsi solo per gli sport
    with pytest.raises(ValidationError):
        PagamentoCreate(**_base(periodicita="unica", rate=2))
    with pytest.raises(ValidationError):
        PagamentoCreate(**_base(rate=2, pagato={"metodo": "contanti", "pagato_il": "2027-01-05"}))
    with pytest.raises(ValidationError):
        PagamentoCreate(**_base(periodo_fine=date(2026, 12, 31)))
    with pytest.raises(ValidationError):
        PagamentoCreate(**_base(importo_eur="0"))
    PagamentoCreate(**_base(tipo="quota_tessera", sport="sostenitore", periodicita="annuale",
                            pagato={"metodo": "pos", "pagato_il": "2027-01-05"}))
