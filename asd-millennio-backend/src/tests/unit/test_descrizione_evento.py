from datetime import date, time

import pytest
from pydantic import ValidationError

from schemas.eventi import DESCRIZIONE_MAX, EventoCreate, EventoUpdate

BASE = dict(sport=["pickleball"], data=date(2027, 1, 10), ora_inizio=time(18, 30), ora_fine=time(20, 30),
            prezzo_eur=5, posti_max=16)


def test_descrizione_facoltativa():
    assert EventoCreate(**BASE).descrizione is None


def test_descrizione_ripulita():
    ev = EventoCreate(**BASE, descrizione="  Torneo sociale  \r\n\r\n\r\n\r\nPremi ai primi tre   \n")
    assert ev.descrizione == "Torneo sociale\n\nPremi ai primi tre"


def test_descrizione_vuota_diventa_nessuna():
    assert EventoUpdate(descrizione="   \n  ").descrizione is None
    # l'aggiornamento distingue "non toccare" (campo assente) da "togli la descrizione" (stringa vuota)
    assert "descrizione" not in EventoUpdate().model_dump(exclude_unset=True)
    assert EventoUpdate(descrizione="").model_dump(exclude_unset=True) == {"descrizione": None}


def test_descrizione_troppo_lunga():
    with pytest.raises(ValidationError):
        EventoCreate(**BASE, descrizione="x" * (DESCRIZIONE_MAX + 1))
