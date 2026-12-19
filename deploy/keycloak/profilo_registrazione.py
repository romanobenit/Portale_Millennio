"""Aggiunge al profilo utente Keycloak (realm millennio-asd) i campi della registrazione.

Legge da stdin la configurazione attuale del profilo (GET users/profile) e scrive su stdout
quella nuova. Gli attributi già presenti NON vengono toccati: si aggiungono solo quelli che
mancano, dopo "lastName". Rilanciarlo non cambia nulla.
"""

import json
import sys

PERMESSI = {"view": ["admin", "user"], "edit": ["admin", "user"]}

NUOVI = [
    {
        "name": "telefono",
        "displayName": "Telefono (facoltativo)",
        "validations": {
            "length": {"max": 30},
            "pattern": {
                "pattern": r"^\+?[0-9 ()./-]{6,30}$",
                "error-message": "Inserisci un numero di telefono valido",
            },
        },
        "annotations": {"inputType": "html5-tel"},
        "permissions": PERMESSI,
        "multivalued": False,
    },
    {
        "name": "sport_interesse",
        "displayName": "Sport che vorresti praticare",
        "validations": {"options": {"options": ["pickleball", "badminton", "volley", "kung_fu"]}},
        "annotations": {
            "inputType": "multiselect-checkboxes",
            "inputOptionLabels": {
                "pickleball": "Pickleball",
                "badminton": "Badminton",
                "volley": "Pallavolo",
                "kung_fu": "Kung Fu / Wushu",
            },
        },
        "permissions": PERMESSI,
        "multivalued": True,
    },
]

profilo = json.load(sys.stdin)
attributi = profilo.setdefault("attributes", [])
presenti = {a.get("name") for a in attributi}
pos = next((i + 1 for i, a in enumerate(attributi) if a.get("name") == "lastName"), len(attributi))
aggiunti = []
for nuovo in NUOVI:
    if nuovo["name"] not in presenti:
        attributi.insert(pos, nuovo)
        pos += 1
        aggiunti.append(nuovo["name"])
print("aggiunti: " + (", ".join(aggiunti) or "nessuno (già presenti)"), file=sys.stderr)
json.dump(profilo, sys.stdout, ensure_ascii=False, indent=2)
