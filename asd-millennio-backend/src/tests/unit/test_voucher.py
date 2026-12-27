from datetime import date, datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from pydantic import ValidationError

from modules.voucher.service import immagine_url, solo_ultimo_torneo, stato_effettivo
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


def _assegnato(giorno, ora=12, **kw):
    return _v(created_at=datetime(2026, 12, giorno, ora, tzinfo=timezone.utc), **kw)


def test_home_solo_ultimo_torneo():
    vecchio, nuovo = uuid4(), uuid4()
    date_tornei = {vecchio: date(2026, 12, 13), nuovo: date(2026, 12, 27)}
    a = _assegnato(20, torneo_id=vecchio)
    b = _assegnato(20, torneo_id=vecchio)
    c = _assegnato(27, torneo_id=nuovo)
    d = _assegnato(27, torneo_id=nuovo)
    assert solo_ultimo_torneo([a, b, c, d], date_tornei) == [c, d]
    # conta la data del torneo, non quella di assegnazione: un premio vecchio assegnato in ritardo non lo scavalca
    tardivo = _assegnato(28, torneo_id=vecchio)
    assert solo_ultimo_torneo([a, c, tardivo], date_tornei) == [c]
    # senza voucher del torneo più recente, restano quelli del precedente
    assert solo_ultimo_torneo([a, b], date_tornei) == [a, b]
    assert solo_ultimo_torneo([], date_tornei) == []


def test_home_voucher_senza_torneo():
    torneo = uuid4()
    date_tornei = {torneo: date(2026, 12, 13)}
    del_torneo = _assegnato(14, torneo_id=torneo)
    sciolto = _assegnato(27, torneo_id=None)
    assert solo_ultimo_torneo([del_torneo, sciolto], date_tornei) == [sciolto]
    assert solo_ultimo_torneo([del_torneo, _assegnato(10, torneo_id=None)], date_tornei) == [del_torneo]
