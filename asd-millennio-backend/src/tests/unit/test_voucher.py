from datetime import date, datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from pydantic import ValidationError

from modules.voucher.service import immagine_url, stato_effettivo
from schemas.voucher import VoucherCreate


def _v(**kw):
    base = dict(id=uuid4(), stato="attivo", valido_fino_a=date(2027, 2, 28), immagine_at=None)
    base.update(kw)
    return SimpleNamespace(**base)


def test_scaduto_si_ricava_dalla_data():
    assert stato_effettivo(_v(), date(2027, 2, 28)) == "attivo"
    assert stato_effettivo(_v(), date(2027, 3, 1)) == "scaduto"
    assert stato_effettivo(_v(stato="usato"), date(2027, 3, 1)) == "usato"
    assert stato_effettivo(_v(stato="annullato"), date(2027, 3, 1)) == "annullato"


def test_url_immagine_versionato():
    assert immagine_url(_v()) is None
    v = _v(immagine_at=datetime(2026, 12, 20, tzinfo=timezone.utc))
    assert immagine_url(v) == f"/voucher/{v.id}/immagine?v={int(v.immagine_at.timestamp())}"


def test_un_solo_destinatario():
    fine = date(2027, 2, 28)
    with pytest.raises(ValidationError):
        VoucherCreate(titolo="Premio", valido_fino_a=fine)
    with pytest.raises(ValidationError):
        VoucherCreate(titolo="Premio", valido_fino_a=fine, socio_id=uuid4(), ospite_id=uuid4())
    v = VoucherCreate(titolo="  Vincitore   torneo ", valido_fino_a=fine, ospite_id=uuid4())
    assert v.titolo == "Vincitore torneo"
    assert v.premio == "1 ingresso o 1 lezione di pickleball"
