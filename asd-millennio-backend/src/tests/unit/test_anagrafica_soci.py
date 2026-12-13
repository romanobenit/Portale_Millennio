from modules.soci.anagrafica_dirigenza import filtro_ricerca


def test_ricerca_una_condizione_per_parola():
    assert len(filtro_ricerca("  Fabio   Gambardella ")) == 2


def test_ricerca_ignora_caratteri_jolly():
    assert filtro_ricerca("% _") == []
    assert len(filtro_ricerca("50%")) == 1


def test_ricerca_al_massimo_cinque_parole():
    assert len(filtro_ricerca("a b c d e f g")) == 5
