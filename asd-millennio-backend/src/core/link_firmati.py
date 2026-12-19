"""
Link firmati a scadenza per file con dati personali (es. PDF della tessera).

Il link contiene la scadenza e una firma HMAC-SHA256 (chiave derivata da JWT_SECRET): chi non ha ricevuto
il link dall'area riservata non può scaricare il file, e un link copiato smette di funzionare dopo la scadenza.
"""
import hashlib
import hmac
import time

from core.config import get_settings

DURATA_DEFAULT_S = 24 * 3600


def _chiave(scopo: str) -> bytes:
    return hmac.new(get_settings().jwt_secret.encode(), f"link-firmato:{scopo}".encode(), hashlib.sha256).digest()


def firma(scopo: str, risorsa: str, scadenza: int) -> str:
    return hmac.new(_chiave(scopo), f"{risorsa}:{scadenza}".encode(), hashlib.sha256).hexdigest()


def parametri_firmati(scopo: str, risorsa: str, durata_s: int = DURATA_DEFAULT_S) -> str:
    """Query string `exp=…&sig=…` da aggiungere al link."""
    scadenza = int(time.time()) + durata_s
    return f"exp={scadenza}&sig={firma(scopo, risorsa, scadenza)}"


def verifica(scopo: str, risorsa: str, scadenza: int | None, sig: str | None) -> bool:
    if not scadenza or not sig or scadenza < int(time.time()):
        return False
    return hmac.compare_digest(firma(scopo, risorsa, scadenza), sig)
