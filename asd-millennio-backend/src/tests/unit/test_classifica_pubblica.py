"""La classifica pubblica non espone identificativi né dati oltre al nome abbreviato."""

from schemas.pickleball import RigaClassificaPubblica


def test_campi_classifica_pubblica():
    assert set(RigaClassificaPubblica.model_fields) == {
        "posizione", "nome", "rating", "partite", "vittorie", "provvisorio",
    }
