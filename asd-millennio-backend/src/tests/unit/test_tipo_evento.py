from datetime import date, time

import pytest
from pydantic import ValidationError

from schemas.eventi import EventoCreate, EventoUpdate

BASE = dict(sport=["pickleball"], data=date(2027, 1, 10), ora_inizio=time(10, 30), ora_fine=time(13, 30),
            prezzo_eur=10, posti_max=32)


def test_tipo_predefinito_partita():
    assert EventoCreate(**BASE).tipo == "partita"


def test_tipo_torneo():
    assert EventoCreate(**BASE, tipo="torneo").tipo == "torneo"
    assert EventoUpdate(tipo="torneo").model_dump(exclude_unset=True) == {"tipo": "torneo"}


def test_tipo_non_valido():
    with pytest.raises(ValidationError):
        EventoCreate(**BASE, tipo="lezione")


def test_aggiornamento_senza_tipo_non_lo_tocca():
    assert "tipo" not in EventoUpdate(titolo="x").model_dump(exclude_unset=True)


def test_risposta_pubblica_senza_presenze():
    from schemas.eventi import EventoDirigenzaResponse, EventoPubblicoResponse

    pubblici = set(EventoPubblicoResponse.model_fields)
    assert {"partecipanti", "posti_max", "in_lista_attesa"}.isdisjoint(pubblici)
    assert {"posti_liberi", "completo"} <= pubblici
    assert {"partecipanti", "posti_max", "in_lista_attesa"} <= set(EventoDirigenzaResponse.model_fields)
