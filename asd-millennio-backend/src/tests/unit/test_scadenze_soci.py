from datetime import date
from types import SimpleNamespace
from uuid import uuid4

from modules.soci.scadenze_soci import chiave_ordine, riga, stato_data

OGGI = date(2026, 12, 28)


def _tessera(**kw):
    base = dict(id=uuid4(), sport="pickleball", stato="attiva", data_scadenza=date(2027, 6, 30),
                numero_tessera="PCK-2026-00001", anno_sportivo="2026-2027",
                certificato_medico_tipo="non_agonistico", certificato_medico_scadenza=date(2027, 9, 1))
    base.update(kw)
    return SimpleNamespace(**base)


def _socio(**kw):
    return SimpleNamespace(**{"id": uuid4(), "nome": "Mario", "cognome": "Rossi", "is_minor": False, **kw})


def test_stato_data():
    assert stato_data(None, OGGI) is None
    assert stato_data(date(2026, 12, 27), OGGI) == "scaduta"
    assert stato_data(date(2027, 1, 27), OGGI) == "in_scadenza"
    assert stato_data(date(2027, 1, 28), OGGI) == "ok"


def test_tessera_in_regola():
    r = riga(_tessera(), _socio(), None, OGGI)
    assert r.quota.stato == "ok" and r.certificato.stato == "ok" and r.certificato.dettaglio == "non agonistico"
    assert r.tessera_esterna.stato is None and not r.da_sistemare


def test_certificato_mancante_e_quota_da_pagare():
    r = riga(_tessera(stato="in_attesa_pagamento", certificato_medico_tipo=None), _socio(), None, OGGI)
    assert r.quota.stato == "da_pagare" and r.certificato.stato == "mancante" and r.da_sistemare


def test_sostenitore_senza_certificato():
    r = riga(_tessera(sport="sostenitore", certificato_medico_tipo=None), _socio(), None, OGGI)
    assert r.certificato.stato is None and not r.da_sistemare


def test_community_guarda_la_tessera_esterna():
    t = _tessera(sport="community", data_scadenza=None, certificato_medico_tipo=None)
    senza = riga(t, _socio(), None, OGGI)
    assert senza.quota.dettaglio == "non scade" and senza.tessera_esterna.stato == "mancante" and senza.da_sistemare
    esterna = SimpleNamespace(data_scadenza=date(2027, 1, 10), ente="FIPT")
    con = riga(t, _socio(), esterna, OGGI)
    assert con.tessera_esterna.stato == "in_scadenza" and con.tessera_esterna.dettaglio == "FIPT"


def test_ordine_prima_da_sistemare():
    ok = riga(_tessera(), _socio(cognome="Abate"), None, OGGI)
    scaduta = riga(_tessera(stato="scaduta", data_scadenza=date(2026, 6, 30)), _socio(cognome="Zeta"), None, OGGI)
    assert sorted([ok, scaduta], key=chiave_ordine)[0] is scaduta


def test_federazioni_ordinate_senza_doppioni():
    import pytest
    from pydantic import ValidationError

    from schemas.tesseramento import ModificaTesseraDati

    assert ModificaTesseraDati(federazioni=["asi", "fipav", "asi"]).federazioni == ["fipav", "asi"]
    assert ModificaTesseraDati(federazioni=[]).federazioni == []
    assert "federazioni" not in ModificaTesseraDati().model_dump(exclude_unset=True)
    with pytest.raises(ValidationError):
        ModificaTesseraDati(federazioni=["coni"])
