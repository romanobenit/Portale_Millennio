"""Classifica pubblica: nessun identificativo; ospiti marcati, minorenni esclusi per prudenza."""

from datetime import date
from types import SimpleNamespace

from modules.pickleball.service import nome_breve, ospite_minorenne
from schemas.pickleball import RigaClassificaPubblica


def test_campi_classifica_pubblica():
    assert set(RigaClassificaPubblica.model_fields) == {
        "posizione", "nome", "ospite", "rating", "partite", "vittorie", "provvisorio",
    }


def test_nome_breve_senza_spazi_in_piu():
    assert nome_breve(SimpleNamespace(nome="Michele ", cognome="Vaccaro")) == "Michele V."
    assert nome_breve(SimpleNamespace(nome="Maria  Gabriella", cognome=" Del Prato")) == "Maria Gabriella D."


def test_ospite_minorenne():
    oggi = date(2026, 12, 19)
    assert ospite_minorenne(SimpleNamespace(anno_nascita=2010), oggi)
    assert ospite_minorenne(SimpleNamespace(anno_nascita=2008), oggi)  # compie 18 anni quest'anno
    assert not ospite_minorenne(SimpleNamespace(anno_nascita=2007), oggi)
    assert not ospite_minorenne(SimpleNamespace(anno_nascita=None), oggi)
