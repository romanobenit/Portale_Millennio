#!/bin/sh
# Registrazione area soci: email come username, telefono facoltativo, sport d'interesse.
#
# Da lanciare sul server dalla cartella del progetto (/opt/millennio):
#   sh deploy/keycloak/registrazione.sh
# Idempotente (si può rilanciare). Non cancella, non rinomina e non modifica gli utenti esistenti:
# cambia solo le impostazioni del realm. Prima di tutto fa un backup completo di Postgres
# (database dell'app + database di Keycloak) e della configurazione del profilo utente.
#
# Variabili (facoltative): DC (comando docker compose), KC_SERVER (URL interno di Keycloak).
set -eu

DC="${DC:-docker compose -f docker-compose.yml -f docker-compose.prod.yml}"
KC_SERVER="${KC_SERVER:-http://localhost:8080/auth}"
REALM=millennio-asd
CLIENT=millennio-frontend
QUI=$(dirname "$0")
STAMP=$(date +%Y%m%d-%H%M%S)
BK="backups/registrazione-$STAMP"
mkdir -p "$BK"

kc() { $DC exec -T keycloak /opt/keycloak/bin/kcadm.sh "$@"; }

echo "== 1/5 Backup completo di Postgres in $BK"
$DC exec -T postgres sh -c 'pg_dumpall -U "$POSTGRES_USER"' | gzip > "$BK/postgres-completo.sql.gz"
gzip -t "$BK/postgres-completo.sql.gz"
DIM=$(wc -c < "$BK/postgres-completo.sql.gz")
[ "$DIM" -gt 10000 ] || { echo "Backup troppo piccolo ($DIM byte): mi fermo senza cambiare nulla."; exit 1; }
echo "   ok ($DIM byte)"

echo "== 2/5 Accesso amministratore a Keycloak"
$DC exec -T keycloak sh -c '/opt/keycloak/bin/kcadm.sh config credentials --server "$1" --realm master --user "$KEYCLOAK_ADMIN" --password "$KEYCLOAK_ADMIN_PASSWORD"' sh "$KC_SERVER"
UTENTI_PRIMA=$(kc get users/count -r "$REALM")
kc get "realms/$REALM" > "$BK/realm-prima.json"
kc get "realms/$REALM/users/profile" > "$BK/profilo-utente-prima.json"
echo "   utenti nel realm: $UTENTI_PRIMA"

echo "== 3/5 Email come username (gli utenti esistenti restano come sono)"
kc update "realms/$REALM" -s registrationEmailAsUsername=true -s loginWithEmailAllowed=true -s duplicateEmailsAllowed=false

echo "== 4/5 Campi telefono (facoltativo) e sport d'interesse"
$DC exec -T backend python -c "$(cat "$QUI/profilo_registrazione.py")" < "$BK/profilo-utente-prima.json" > "$BK/profilo-utente-dopo.json"
kc update "realms/$REALM/users/profile" -f - < "$BK/profilo-utente-dopo.json"

echo "== 5/5 Telefono e sport nel token (per precompilare il tesseramento)"
CID=$(kc get clients -r "$REALM" -q clientId="$CLIENT" --fields id --format csv --noquotes)
ESISTENTI=$(kc get "clients/$CID/protocol-mappers/models" -r "$REALM" --fields name --format csv --noquotes)
for coppia in "telefono:false" "sport_interesse:true"; do
  ATTR=${coppia%%:*}; MULTI=${coppia##*:}
  if echo "$ESISTENTI" | grep -qx "$ATTR"; then
    echo "   mapper $ATTR già presente"
  else
    kc create "clients/$CID/protocol-mappers/models" -r "$REALM" \
      -s name="$ATTR" -s protocol=openid-connect -s protocolMapper=oidc-usermodel-attribute-mapper \
      -s "config.\"user.attribute\"=$ATTR" -s "config.\"claim.name\"=$ATTR" \
      -s 'config."jsonType.label"=String' -s "config.multivalued=$MULTI" \
      -s 'config."id.token.claim"=true' -s 'config."access.token.claim"=true' -s 'config."userinfo.token.claim"=true'
    echo "   mapper $ATTR creato"
  fi
done

UTENTI_DOPO=$(kc get users/count -r "$REALM")
echo "== Fatto. Utenti prima: $UTENTI_PRIMA, dopo: $UTENTI_DOPO. Backup in $BK"
[ "$UTENTI_PRIMA" = "$UTENTI_DOPO" ] || echo "ATTENZIONE: il numero di utenti è cambiato, controlla."
