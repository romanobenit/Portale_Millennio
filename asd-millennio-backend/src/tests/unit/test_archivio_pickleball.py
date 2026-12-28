from datetime import date
from types import SimpleNamespace

from modules.pickleball.archivio import (
    NOME_RISERVATO,
    nome_in_archivio,
    ospite_riservato,
    socio_riservato,
)

OGGI = date(2026, 12, 28)


def socio(**kw):
    base = dict(nome="Mario", cognome="Rossi", is_minor=False)
    base.update(kw)
    return SimpleNamespace(**base)


def ospite(**kw):
    base = dict(nome="Luca", cognome="Serino", nascosto_in_classifica=False, anno_nascita=None)
    base.update(kw)
    return SimpleNamespace(**base)


def test_socio_visibile_nome_abbreviato():
    s = socio()
    assert not socio_riservato(s, None)
    assert not socio_riservato(s, True)
    assert nome_in_archivio(s, socio_riservato(s, None)) == "Mario R."


def test_socio_riservato():
    assert socio_riservato(socio(is_minor=True), True)            # minore
    assert socio_riservato(socio(nome="RIMOSSO", cognome="RIMOSSO"), None)  # cancellato (GDPR)
    assert socio_riservato(socio(), False)                          # ha tolto la visibilità
    assert nome_in_archivio(socio(is_minor=True), True) == NOME_RISERVATO


def test_ospite_riservato():
    assert not ospite_riservato(ospite(), OGGI)
    assert not ospite_riservato(ospite(anno_nascita=1990), OGGI)
    assert ospite_riservato(ospite(nascosto_in_classifica=True), OGGI)
    assert ospite_riservato(ospite(anno_nascita=2010), OGGI)
    assert ospite_riservato(ospite(anno_nascita=2008), OGGI)         # compie 18 anni quest'anno: prudenza
