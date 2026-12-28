# CLAUDE.md — ASD Millennio MVP

> Questo file è letto da Claude Code all'avvio. Seguilo sempre integralmente.
> Aggiornalo se le decisioni architetturali cambiano.

---

## 1. Contesto del progetto

Stai lavorando all'MVP della piattaforma digitale dell'**ASD Millennio**, un'associazione
sportiva dilettantistica (volley, badminton, kung fu, pickleball) che gestisce l'impianto
**Palasirio**.

**Documento di riferimento principale:** PRD v1.1 (ASD Millennio — Piattaforma di Gestione
Integrata). Ogni decisione tecnica deve essere coerente con quel documento.

**Scope dell'MVP (Release 1 — mesi 1–6):**
- M01 — Tesseramento e gestione soci
- M02 — Calendario e prenotazione Palasirio
- M03 — Autenticazione e IAM
- M04-NFT — Raccolta fondi Palasirio (NFT ERC-721 con iCal + Stripe)

**Fuori scope per ora — NON implementare:**
- Sistema Flussocrazia Civica (Tornesi, NFT fondativi, fondo Bitcoin, socio-flussi)
- M04-STD Raccolta fondi standard (donazioni, crowdfunding, sponsor)
- M05 Archivio social media
- M06 Comunicazione automatizzata
- M07 Contabilità civica
- M08 AI Agent Framework
- M09 Quality Dashboard
- M10 Document Management

Se trovi riferimenti a questi moduli nel codice o nei task, ignorali e segnalalo.

**Decisioni di progetto fissate:**

| Parametro | Valore | Note |
|---|---|---|
| Dominio produzione | `millennioasd.com` | Attualmente su Hetzner; migrazione da Aruba completata |
| Dominio staging | `staging.millennioasd.com` | Sottodominio sullo stesso server Hetzner |
| Keycloak realm | `millennio-asd` | Usa questo nome ovunque — inclusi redirect URI |
| Anno sportivo corrente | `2026-2027` | Usato nei seed DB e nella logica tessere |
| Scadenza tessera | 30 giugno di ogni anno | Fine anno sportivo — non rolling |
| Obiettivo raccolta fondi | env var `FUNDRAISING_TARGET_EUR` | Valore default `300000` (€300.000) |
| NFT per acquisto | Un solo NFT con tutti gli slot scelti | Mai un NFT per singolo slot |
| Prezzo NFT | Pricing dinamico server-side | Tariffe base: Notte €15/h · Mattina €20/h · Pomeriggio €25/h — poi moltiplicatori dinamici |
| Deploy | Docker Compose su Hetzner | Vedi Sezione 3.2 |
| Email transazionali | Resend | Vedi Sezione 6 variabili d'ambiente |

---

## 2. Struttura repository

Il progetto usa **repo separate**. Quando lavori su un task, sei sempre dentro una di queste:

```
asd-millennio-frontend/     # React / Next.js
asd-millennio-backend/      # API server FastAPI — vedi Sezione 4
asd-millennio-contracts/    # Solidity / Hardhat
```

Non creare mai file di un'altra repo nella repo corrente.
Se un task richiede modifiche su più repo, completane una alla volta e segnala le dipendenze.

---

## 3. Stack tecnologico — MVP

### 3.1 Tabella stack

| Layer | Tecnologia | Note |
|---|---|---|
| Frontend | React + Next.js | SSR abilitato; componenti in `/components` |
| Styling | Tailwind CSS | Nessun CSS custom salvo casi eccezionali |
| Backend | FastAPI (Python ≥ 3.12) | Asincrono, tipizzato con Pydantic, OpenAPI auto-generata |
| Database | PostgreSQL | Migrazioni in `src/migrations/` (Alembic) con numerazione sequenziale |
| Cache / sessioni | Redis | Solo sessioni e cache breve, non dati permanenti |
| Autenticazione | Keycloak | SSO, MFA, ruoli; non reinventare auth da zero |
| Blockchain | Polygon (MATIC) | Testnet: Amoy; Mainnet: Polygon PoS |
| Smart contract | Solidity + OpenZeppelin ERC-721 | Hardhat per test e deploy |
| IPFS | Pinata | Per metadati NFT e file iCal |
| Pagamenti | Stripe Checkout + Webhooks | Mai gestire dati carta lato server |
| Cloud | Hetzner Cloud (Falkenstein / Norimberga / Helsinki) | Data residency UE obbligatoria — vedi Sezione 3.2 |
| CI/CD | GitHub Actions | Pipeline in `.github/workflows/` |
| Monitoraggio | Grafana + Prometheus + Sentry | Configurazione minima nell'MVP |

### 3.2 Infrastruttura Hetzner — configurazione MVP

Il progetto usa **Hetzner Cloud** come provider. Data center: preferibilmente
**Falkenstein (FSN1)** o **Norimberga (NBG1)** per latenza minima dall'Italia;
in alternativa **Helsinki (HEL1)**. Tutti e tre sono in territorio UE (GDPR compliant).

**Risorse Hetzner previste per l'MVP:**

| Risorsa | Tipo consigliato | Uso |
|---|---|---|
| App server | CX32 (4 vCPU, 8 GB RAM) | Backend API + Next.js |
| DB server | CX22 (2 vCPU, 4 GB RAM) | PostgreSQL — volume separato |
| Cache server | CX11 (2 vCPU, 2 GB RAM) | Redis |
| Volume persistente | ≥ 40 GB | Dati PostgreSQL + backup locali |
| Load balancer | Hetzner LB11 | HTTPS termination + routing |
| Firewall | Hetzner Cloud Firewall | Regole: solo 443/80 pubblici |

**Regole obbligatorie per Hetzner:**
- Tutti i server in **rete privata Hetzner (Private Network)** — nessun servizio
  esposto direttamente su IP pubblico tranne il load balancer
- PostgreSQL e Redis **mai raggiungibili dall'esterno** — solo dalla rete privata
- Backup automatici Hetzner abilitati su tutti i volumi (retention 7 snapshot)
- Firewall Hetzner: porta 22 (SSH) aperta solo a IP fissi del team di sviluppo
- Usa **Hetzner DNS** o Cloudflare per gestione DNS + protezione DDoS

**Nodo Polygon:**
- Per il nodo RPC Polygon non serve un server dedicato nell'MVP:
  usa un provider RPC esterno (Alchemy, QuickNode, o Infura) con endpoint HTTPS.
  Se in futuro si vuole un nodo Polygon proprio, aggiungere un server separato.

**CI/CD su Hetzner:**
- GitHub Actions deploya via SSH sul server app (usando secrets GitHub)
- Mai esporre la porta SSH su IP pubblici non autorizzati
- Deploy con Docker Compose: `docker compose pull && docker compose up -d --no-deps --build {service}`
- `docker-compose.yml` nella root del server, gestisce: `backend`, `frontend`, `postgres`, `redis`
- Zero-downtime: restart per servizio, non `down` + `up` dell'intera stack

**Monitoring:**
- Grafana + Prometheus installati sullo stesso app server nell'MVP (separare in R2)
- Hetzner Cloud Metrics come backup per CPU/RAM/disco
- Alert su Sentry per errori applicativi

### 3.3 Backend — FastAPI (Python ≥ 3.12) ✅ decisione confermata

Il backend usa **FastAPI** con Python 3.12+. La scelta è definitiva per l'MVP.

**Motivazioni:**
- Il team ha competenze Python consolidate — zero curva di apprendimento sul linguaggio
- FastAPI è asincrono nativamente (`async/await`) — fondamentale per webhook Stripe
  e chiamate blockchain (web3.py) che possono avere latenza variabile
- Tipizzazione forte con **Pydantic v2** — modelli di dati validati automaticamente
- Documentazione OpenAPI auto-generata su `/docs` — utile con frontend JS separato
- Ecosystem Python maturo per crypto: `web3.py`, `eth-account`, `cryptography`

**Librerie principali:**

| Libreria | Versione | Uso |
|---|---|---|
| `fastapi` | ≥ 0.111 | Framework principale |
| `uvicorn` | ≥ 0.29 | ASGI server (con `--workers` in prod) |
| `pydantic` | v2 | Validazione modelli e settings |
| `sqlalchemy` | ≥ 2.0 (async) | ORM con supporto async |
| `alembic` | ≥ 1.13 | Migrazioni DB |
| `asyncpg` | ≥ 0.29 | Driver PostgreSQL asincrono |
| `redis` | ≥ 5.0 (async) | Client Redis asincrono |
| `stripe` | ≥ 9.0 | SDK Stripe ufficiale Python |
| `web3` | ≥ 6.0 | Interazione smart contract Polygon |
| `eth-account` | ≥ 0.11 | Gestione wallet custodiali |
| `cryptography` | ≥ 42.0 | Cifratura AES-256 chiavi private |
| `python-jose` | ≥ 3.3 | Validazione JWT Keycloak |
| `httpx` | ≥ 0.27 | Client HTTP asincrono |
| `celery` | ≥ 5.3 | Task asincroni (email, alert scadenze tessere) |
| `pytest-asyncio` | ≥ 0.23 | Test asincroni |

**Convenzioni FastAPI obbligatorie:**
- Usa sempre `async def` per gli endpoint — mai `def` sincrono
- Dependency injection per DB session: `db: AsyncSession = Depends(get_db)`
- Dependency injection per utente corrente: `user = Depends(get_current_user)`
- Router separato per ogni modulo, incluso in `main.py` con prefisso `/api/v1/`
- Modelli Pydantic separati per input (Request) e output (Response) — mai esporre
  il modello ORM direttamente nella risposta
- Gestione eccezioni centralizzate con `@app.exception_handler`
- Mai usare `def` sincrono per operazioni I/O (DB, HTTP, blockchain, IPFS)

---

## 4. Moduli MVP — dettaglio operativo

### M03 — Autenticazione e IAM (prerequisito di tutto)

Implementa per primo. Tutto il resto dipende da questo.

**Ruoli Keycloak da configurare:**

| Ruolo | Permessi chiave |
|---|---|
| `socio` | Self-service: profilo, tessera, acquisto NFT (se tessera attiva) |
| `allenatore` | Presenze, calendario, comunicazioni atleti |
| `staff` | Tesseramento, registro NFT, verifica accessi Palasirio |
| `dirigenza` | Report, dashboard fundraising, pricing, rendiconto, approvazioni |
| `pubblico` | Solo lettura pagine pubbliche |

**Regole obbligatorie:**
- MFA obbligatorio per `staff` e `dirigenza`
- SSO con Google e Apple per `socio`
- Gestione minori: account associato al tutore legale, flag `is_minor: true`,
  nessuna operazione autonoma del minore senza consenso tutore
- Audit log immutabile su ogni accesso e modifica dati sensibili (ISO 27001)

---

### M01 — Tesseramento e gestione soci

**Entità principale: `Socio`**

```
id                UUID PRIMARY KEY
nome              VARCHAR NOT NULL
cognome           VARCHAR NOT NULL
data_nascita      DATE NOT NULL
codice_fiscale    VARCHAR(16) UNIQUE NOT NULL
indirizzo         TEXT
email             VARCHAR UNIQUE NOT NULL
telefono          VARCHAR
foto_url          TEXT
is_minor          BOOLEAN DEFAULT false
tutore_id         UUID REFERENCES socio(id)   -- obbligatorio se is_minor
sport             VARCHAR[]                    -- ['volley','badminton','kung_fu','pickleball']
created_at        TIMESTAMPTZ DEFAULT now()
updated_at        TIMESTAMPTZ DEFAULT now()
```

**Entità: `Tessera`**

```
id                            UUID PRIMARY KEY
socio_id                      UUID REFERENCES socio(id)
numero_tessera                VARCHAR UNIQUE NOT NULL      -- prefisso sport + progressivo
sport                         VARCHAR NOT NULL
stato                         ENUM('bozza','in_attesa_pagamento','attiva','scaduta','sospesa')
data_emissione                DATE
data_scadenza                 DATE
anno_sportivo                 VARCHAR                      -- es. '2026-2027'
pdf_url                       TEXT                         -- tessera digitale con QR
certificato_medico_tipo       ENUM('non_agonistico','agonistico')  -- NULL = non ancora caricato
certificato_medico_scadenza   DATE
created_at                    TIMESTAMPTZ DEFAULT now()
updated_at                    TIMESTAMPTZ DEFAULT now()
```

**Regole business:**
- Numero tessera: `{PREFISSO_SPORT}-{ANNO_INIZIO}-{PROGRESSIVO_5_CIFRE}`
  dove `ANNO_INIZIO` è il primo anno dell'anno sportivo (es. anno sportivo `2026-2027` → `2026`).
  Esempi: `VOL-2026-00042`, `BDM-2026-00007`, `KFU-2026-00001`, `PCK-2026-00003`
- **Categoria "sostenitore"**: `Tessera.sport = 'sostenitore'` (stessa colonna, nessuna migration), prefisso
  `SOS` (`SOS-2026-00001`). Non è un ruolo Keycloak, è una categoria di tessera. Il gate d'acquisto NFT
  resta "tessera attiva" (sport *o* sostenitore) — invariato. Si diventa sostenitore in due modi, **mai per
  donazione** (erogazioni liberali sono M04-STD, fuori scope): (a) automaticamente, alla conferma di un
  acquisto NFT — emessa/rinnovata sul **socio pagante** (mai sul minore, anche per acquisti
  `acquisto_per_minore`), idempotente per anno sportivo; (b) emissione manuale da staff per sostenitori
  senza tessera sportiva. Un socio può avere sport + sostenitore insieme. Prezzo NFT invariato.
- **Auto-tesseramento self-service (primo accesso)**: al primo login (Keycloak, registrazione aperta a
  tutti) se non esiste un profilo `Socio` (`/soci/me` → 404) il frontend porta al wizard onboarding.
  Flusso **ibrido paga→provvisoria→verifica**: anagrafica + upload **documento d'identità** + consenso
  (adulto: privacy+trattamento; minore: doppio consenso privacy/trattamento + foto_video, firmati dal
  tutore) + **pagamento quota** (Stripe) → tessera **`attiva` provvisoria** (`verifica_stato=in_verifica`,
  scadenza +30gg). Lo **staff** conferma entro 30gg (`GET/POST /soci/verifiche…`); se rifiuta, la tessera
  decade (`sospesa`) e la quota **non è rimborsata** ma marcata **erogazione liberale** (flag minimo su
  `pagamento_tessera`, non il modulo M04-STD). Nessuna azione a 30gg → **auto-conferma** (Celery beat, silenzio-assenso).
  Le **quote** sono gestite dalla dirigenza (`quote_tessera`, `GET/POST/PUT /dirigenza/quote-tessera`), variabili
  per categoria (sport/sostenitore) e adulto/minore. Documenti sensibili **cifrati AES-256** su volume privato
  (`documenti_data`), scaricabili solo da proprietario/tutore/staff. **Minori**: aggiunti dal tutore
  (`POST /soci/me/minori`), senza login proprio (email sintetica), gestiti dal tutore. CF validato col checksum.
- **Registrazione account** (Keycloak, configurata da `deploy/keycloak/registrazione.sh`, idempotente, con backup
  completo di Postgres prima di ogni modifica): l'**email è lo username** (`registrationEmailAsUsername`; gli account
  creati prima restano col loro username e accedono anche con l'email); campi facoltativi **telefono** e **sport
  d'interesse** (attributi `telefono`, `sport_interesse` del profilo utente, nel token via mapper del client
  `millennio-frontend`), usati solo per precompilare il wizard di tesseramento. Il backend lega i soci al `sub`
  di Keycloak, mai allo username. Pre-schermata «Accedi / Registrati» su `/accesso`.
- **Certificato medico** (`certificato_medico_tipo`/`certificato_medico_scadenza` su `Tessera`): tracciamento
  **informativo, non bloccante** — non impedisce l'attivazione della tessera, serve solo a distinguere in
  dashboard dirigenza chi non ha caricato nulla, chi ha il **non agonistico** e chi l'**agonistico**.
  Caricato **self-service dal socio** (o dal tutore per un minore) via
  `POST /soci/me/tessere/{tessera_id}/certificato-medico` (tipo + data di scadenza + file), stesso storage
  cifrato AES-256 dei documenti d'identità/tutela (`DocumentoSocio.tipo='certificato_medico'`). Alert email
  automatici 30/15/7 giorni prima della scadenza (Celery beat, `tasks/certificato_medico.py`); per i minori
  l'email va al **tutore** (l'email del minore è sintetica, non reale).
- **Iscrizione community** (`Tessera.sport = 'community'`, prefisso `COM`): per chi ha già la tessera di
  **un'altra ASD** (federazione o ente di promozione sportiva) e non vuole tesserarsi alla Millennio. Quota
  decisa dalla dirigenza (`quote_tessera`, categoria `community`), pagata **una volta sola**; l'iscrizione
  **non scade** (`data_scadenza` NULL). I dati della tessera esterna stanno in **`tessere_esterne`** (ente,
  ASD + codice affiliazione facoltativo, numero, disciplina, **scadenza**, scansione cifrata
  `DocumentoSocio.tipo='tessera_esterna'`, una riga per ogni aggiornamento). Ciò che scade è il **diritto a
  usare i campi**: vale fino alla scadenza della tessera esterna (vedi Eventi campi). Verifica staff ibrida
  come il tesseramento: la tessera esterna caricata con l'iscrizione segue l'esito dell'iscrizione; quelle
  caricate dopo (rinnovi, da «Le mie tessere») abilitano subito e vanno in coda come
  `rinnovo_tessera_esterna` (`POST /soci/verifiche/tessere-esterne/{id}/conferma|rifiuta`, nessun effetto
  sulla quota). Endpoint socio: `POST|GET /soci/me/tessere-esterne` (`socio_id` per i minori, iscritti dal
  tutore). Alert email 30/15/7 giorni prima della scadenza della tessera esterna (`tasks/tessera_esterna.py`,
  solo per la tessera più recente). **Non** vale come tesseramento Millennio: niente acquisto NFT.
- Alert automatici scadenza tessera: 30, 15, 7 giorni prima, via **email** (`tasks/tessera_scadenza.py`,
  Celery beat 07:20). Un'email per destinatario con tutte le sue tessere in scadenza (il tutore riceve anche
  quelle dei figli minori); nessun avviso per una categoria già rinnovata nell'anno sportivo successivo;
  `community` esclusa (non scade). La **notifica push** prevista dal PRD non è implementata (manca
  l'infrastruttura push). Il rinnovo anticipato è possibile solo dopo che `ANNO_SPORTIVO_CORRENTE` è passato
  al nuovo anno (prima `avvia_tesseramento` trova già la tessera dell'anno in corso).
- Un socio può avere tessere per sport diversi nello stesso anno
- Scadenza tessera: sempre il **30 giugno** dell'anno sportivo corrente, indipendentemente
  dalla data di emissione. Anno sportivo corrente: `2026-2027` → scadenza `2027-06-30`.
  Al rinnovo, emettere nuova tessera per anno `2027-2028` → scadenza `2028-06-30`.
- Workflow emissione: `bozza → in_attesa_pagamento → attiva`
- Solo soci con tessera `attiva` possono acquistare NFT Palasirio
- Tessera digitale PDF (PRD §RF-M01-002): generata automaticamente all'emissione,
  deve contenere un QR code che punta a `GET /api/v1/tessere/{id}/verifica` (endpoint pubblico).
  Il PDF viene salvato su storage e il link aggiornato in `pdf_url`. Il PDF contiene nome e cognome: si scarica
  solo con un **link firmato a scadenza** (HMAC, 24 h, `core/link_firmati.py`), che l'API restituisce in `pdf_url`.
- Pagine legali pubbliche: `/privacy` (informativa artt. 13–14 GDPR), `/cookie-policy`, `/condizioni` (condizioni di
  vendita). I dati del titolare stanno in `siteConfig.legal` (`lib/site.ts`); i campi a `null` non vengono mostrati.
  Se si aggiunge un trattamento nuovo (dati, finalità, fornitore), va aggiornata anche l'informativa.
- Importazione massiva da CSV/Excel per migrazione dati iniziali:
  endpoint `POST /api/v1/soci/import` (solo anagrafiche, nessuna tessera, nessuna UI). Per tesserare più
  persone insieme si usa l'**importazione tesserati da file** (vedi Tesseramento in sede, sezione Eventi campi).

**Consensi GDPR — entità `Consenso`:**

Regole critiche (PRD §RF-M01-003):
- Maggiorenni: un solo consenso con firma elettronica semplice
- Minorenni: doppio consenso obbligatorio —
  1. firma del tutore legale (tipo `privacy` + `trattamento_dati`)
  2. autorizzazione specifica per ogni attività (tipo `foto_video`, ecc.)
- Nessuna operazione su dati del minore senza entrambi i consensi attivi
- Il registro consensi deve tracciare: timestamp, versione del testo, revoche

```
id                UUID PRIMARY KEY
socio_id          UUID REFERENCES socio(id)
tipo              ENUM('privacy','trattamento_dati','foto_video','marketing')
testo_versione    VARCHAR                      -- hash o versione del testo
firmato_da        UUID REFERENCES socio(id)    -- tutore se minore
timestamp_firma   TIMESTAMPTZ
revocato_at       TIMESTAMPTZ                  -- null se attivo
```

---

### M02 — Calendario e Palasirio

**Periodo di vendita NFT Palasirio:** `2027-01-01` → `2042-12-31` (env: `CALENDARIO_INIZIO` / `CALENDARIO_FINE`)

**Fasce orarie disponibili per la vendita NFT:**
- Giorni: **Lunedì, Martedì, Mercoledì, Giovedì, Venerdì**
- Sabato e domenica: **non vendibili** — non presenti nel sistema
- Ore commercializzabili: **00:00 – 14:59** (15 ore per giorno)

| Fascia | Orario | Durata | Tariffa base |
|---|---|---|---|
| Notte | 00:00 – 07:59 | 8 ore | **€15/ora** |
| Mattina | 08:00 – 12:59 | 5 ore | **€20/ora** |
| Pomeriggio | 13:00 – 14:59 | 2 ore | **€25/ora** |

**Totale ore vendibili per settimana: 75** (15h × 5 giorni)

**Calcolo prezzo NFT — regola definitiva:**
Il prezzo è calcolato per **ora selezionata** con pricing dinamico server-side.
Il frontend non calcola mai i prezzi — riceve dal backend il `prezzo_ora_corrente`
per ogni fascia al momento della selezione.

Formula:
```
prezzo_ora_finale = tariffa_base × moltiplicatore_data × moltiplicatore_scarsità × (1 - sconto_promo)
```

Esempi con tariffe base:
- 3 ore di mattina (base) → 3 × €20 = **€60**
- 8 ore di notte (base) → 8 × €15 = **€120**
- 2 ore pomeriggio (base) → 2 × €25 = **€50**
- Mix: 2h mattina + 2h pomeriggio (base) → (2×€20) + (2×€25) = **€90**

Il calcolo avviene **sempre server-side** (FastAPI) prima di creare la Stripe Session.

**Motore di pricing dinamico — regole obbligatorie:**

**Leva 1 — Prossimità alla data** (applicata per prima):

| Giorni mancanti alla data | Moltiplicatore default |
|---|---|
| > 60 giorni | × 1.00 |
| 30 – 60 giorni | × 1.10 |
| 15 – 30 giorni | × 1.20 |
| 7 – 15 giorni | × 1.35 |
| < 7 giorni | × 1.50 |

**Leva 2 — Scarsità ore disponibili** (applicata sul risultato della leva 1):

| % ore ancora libere nella fascia | Moltiplicatore default |
|---|---|
| > 75% libere | × 1.00 |
| 50 – 75% libere | × 1.10 |
| 25 – 50% libere | × 1.25 |
| < 25% libere | × 1.40 |

**Sconto promozionale** (applicato per ultimo):
- Percentuale configurabile dalla dashboard dirigenza
- Attivabile/disattivabile con toggle (campo `attivo`)
- Può essere limitato a una fascia specifica, un giorno specifico o globale
- Ha una data di scadenza opzionale (`valido_fino_a`)
- Se più sconti attivi si sovrappongono, si applica il più alto

**Tutti i parametri di pricing** (tariffe base, soglie, moltiplicatori, sconti) sono
configurabili dalla dashboard dirigenza senza toccare il codice — vedi tabella `pricing_rules`.

**Entità: `SlotCalendario`**

```
id                UUID PRIMARY KEY
data              DATE NOT NULL
fascia            ENUM('notte','mattina','pomeriggio')
ora_inizio        TIME NOT NULL                -- ora esatta di inizio fascia (es. 08:00)
ora_fine          TIME NOT NULL                -- ora esatta di fine fascia (es. 12:59)
ore_totali        SMALLINT NOT NULL            -- ore totali della fascia (8, 5, o 2)
ore_vendute       INTEGER[]  DEFAULT '{}'      -- array ore vendute es. [8,9,10] = mattina parziale
stato             ENUM('libero','parziale','esaurito','bloccato')
nft_token_id      INTEGER                      -- ultimo token_id che ha acquistato ore in questo slot
bloccato_fino_a   TIMESTAMPTZ                  -- scadenza lock (30 min dal blocco)
created_at        TIMESTAMPTZ DEFAULT now()
updated_at        TIMESTAMPTZ DEFAULT now()
```

Stato calcolato:
- `libero` → `ore_vendute` è vuoto
- `parziale` → alcune ore vendute, altre libere
- `esaurito` → tutte le ore vendute
- `bloccato` → lock temporaneo durante flusso pagamento (max 30 min)

**Entità: `PricingRule`** (gestita dalla dirigenza)

```
id               UUID PRIMARY KEY
tipo             ENUM('tariffa_base','leva_data','leva_scarsita','sconto_promo')
fascia           ENUM('notte','mattina','pomeriggio') NULL  -- null = tutte le fasce
soglia_min       NUMERIC(8,2)    -- giorni mancanti OPPURE % disponibile OPPURE tariffa
soglia_max       NUMERIC(8,2)
valore           NUMERIC(8,4)    -- moltiplicatore o percentuale sconto
attivo           BOOLEAN DEFAULT true
nome             VARCHAR         -- etichetta leggibile (es. "Black Friday -20%")
valido_fino_a    DATE            -- null = nessuna scadenza (per sconti promo)
note             TEXT
created_at       TIMESTAMPTZ DEFAULT now()
updated_at       TIMESTAMPTZ DEFAULT now()
```

**Regole slot:**
- Lock ottimistico pre-pagamento: le ore selezionate vengono bloccate durante il flusso
  di pagamento per evitare doppia vendita (max 30 minuti)
- Se un'ora è già in `ore_vendute` di un altro acquisto, il backend rifiuta con HTTP 409
- Export iCal standard (`RFC 5545`) per Google Calendar / Outlook
- Verifica disponibilità sempre server-side prima di accettare la selezione dal frontend

**Colori UI calendario:**
- 🔵 Blu: ora libera — selezionabile
- 🟢 Verde: ora già venduta come NFT — NON selezionabile, tooltip "già prenotata"
- 🟠 Arancio: ora in lock da altro acquirente — NON selezionabile temporaneamente
- ⬜ Grigio: ora fuori dalle fasce vendibili (≥ 15:00) o fuori dai giorni (sab/dom)

**Filtri rapidi del selettore (calendario frontend):**
- Per giorno della settimana: Lunedì / Martedì / Mercoledì / Giovedì / Venerdì
- Per fascia oraria: Notte / Mattina / Pomeriggio
- Per periodo: tutto il periodo / settimana corrente / giorni pari / giorni dispari
- Click su fascia → seleziona tutte le ore libere di quella fascia
- Click su singola ora → seleziona/deseleziona quell'ora specifica
- Riepilogo live: ore selezionate per fascia, prezzo/ora corrente (da backend), totale

**Regola UI critica:** il frontend verifica la disponibilità di ogni ora via API prima di
permettere la selezione. Non fidarsi mai dello stato cached lato client per gli slot.

**Endpoint calendario:**
```
GET /api/v1/calendario                              → lista slot con stato e prezzo corrente
GET /api/v1/calendario/disponibilita                → ore libere con prezzo_ora per ogni fascia
POST /api/v1/calendario/lock                        → blocca ore selezionate (pre-pagamento)
GET /api/v1/calendario/riepilogo-selezione          → totale e dettaglio ore selezionate
```

---

### Eventi campi — prenotazione del Palasirio per evento

Distinto dal calendario NFT: è l'uso quotidiano del Palasirio (pickleball/badminton). **Non si prenota a ore**:
la dirigenza individua degli **eventi** (finestre di ~1h30–2h, `eventi_campo`) e chi partecipa paga
l'**ingresso per tutta la durata** (arrivo e permanenza flessibili). Ha sostituito il vecchio sistema a ore
(`slot_template_campo` / `prenotazioni_campo` / `campi_config`): il codice è stato rimosso, le tabelle restano
nel database solo per lo storico (nessun modello ORM le usa più).

**Regole:**
- **Chi può prenotare** (online e in sede): solo chi è **abilitato ai campi** alla **data dell'evento** —
  tessera Millennio attiva non scaduta, oppure iscrizione community con una tessera esterna non rifiutata e
  non scaduta (`fine_abilitazione` in `modules/eventi/service.py`). Chi ha solo l'account non prenota.
- **Online** (Stripe Checkout): il posto resta trattenuto 31 min (= scadenza della sessione Stripe, minimo
  30). Doppia verifica webhook + `Session.retrieve`; un pagamento arrivato dopo il rilascio del posto viene
  confermato solo se c'è ancora posto, altrimenti rimborsato.
- **Pago in sede**: stessi abilitati, purché con meno di **2 assenze**.
- **Annullamento** fino alla fine del giorno prima (Europe/Rome). Online → **rimborso Stripe automatico**,
  oppure, a scelta del socio, **in credito interno**; pagato col credito → torna sempre in credito.
- **Pagamento col credito interno** (`usa_credito=true`, solo online): prenotazione subito confermata,
  `prenotazioni_evento.pagato_con_credito=true`, addebito nel registro del credito (vedi Credito interno).
- **Assenze**: le segna la dirigenza ("non presentato", solo su prenotazioni in sede, solo da inizio evento).
  Dopo 2 → solo online, finché la dirigenza non le **azzera** (`soci.assenze_azzerate_at`).
- **Posti massimi** per evento; contatore = prenotazioni confermate + `presenze_manuali` (correzione della
  dirigenza per chi entra senza prenotare). Evento pieno → **lista d'attesa**; quando si libera un posto
  l'email va a **tutta** la lista e il posto va a chi conferma per primo.
- Annullamento di un evento da parte della dirigenza → rimborso di tutti gli online (Stripe, o in credito per
  chi ha pagato col credito) + email ai partecipanti.
- Home pubblica e pagina `/eventi`: un evento in evidenza (il primo con la locandina, cioè sponsorizzato;
  altrimenti il più vicino) + elenco degli altri. Ovunque il **titolo** (se c'è) viene prima della data.
- **Posti**: al pubblico e ai soci solo i **posti disponibili** («N posti disponibili» / «Posti esauriti»,
  componente `PostiDisponibili`): l'API pubblica non espone partecipanti, posti massimi né lunghezza della lista
  d'attesa. Il contatore completo (`ContatorePresenze`) e l'elenco dei partecipanti restano alla dirigenza.
- **Locandina** facoltativa per evento (dirigenza: `PUT|DELETE /dirigenza/eventi/{id}/locandina`): JPG/PNG/WebP
  fino a 8 MB, sempre ricompressa in JPEG (max 1600 px, senza EXIF) e salvata in `locandine_evento`. Servita
  pubblicamente da `GET /eventi/{id}/locandina?v=…` (URL versionato, cache lunga); compare in home e in
  `/dashboard/prenotazioni`.
  Cliccandola si apre a tutto schermo (componente `Locandina`): un clic la ingrandisce alla dimensione reale,
  Esc / X / clic fuori la chiudono. Senza locandina, home, `/eventi` e area soci mostrano l'**immagine
  predefinita** a tema pickleball (`public/images/evento-predefinito.svg`, decorativa, non ingrandibile); la
  dirigenza vede solo le locandine vere.
- **Tipo di evento** (`eventi_campo.tipo`: `partita`, predefinito, o `torneo`; vincolo in DB): lo sceglie la
  dirigenza nel modulo eventi. Nell'area soci («Unisciti ad una partita») i **tornei** compaiono **per primi**, a tutta
  larghezza e con l'etichetta «Torneo» (`ordinaPerPriorita` in `lib/api/eventi.ts`). Home e `/eventi` invariati.
- **Descrizione** facoltativa per evento (`eventi_campo.descrizione`, testo semplice fino a 2000 caratteri, gli a
  capo restano): **pubblica**, in home, `/eventi`, area soci e dirigenza (i testi lunghi si aprono con «Leggi
  tutto»). Le **note** restano interne alla dirigenza.

**Endpoint:** `GET /eventi` (pubblico), `GET /eventi/mie`, `POST /eventi/{id}/prenota`,
`POST /eventi/prenotazioni/{id}/annulla`, `POST|DELETE /eventi/{id}/lista-attesa`;
dirigenza/staff sotto `/dirigenza/eventi` (CRUD eventi, dettaglio partecipanti, presenze, presenze manuali,
aggiunta partecipante in sede, ricerca soci, azzeramento assenze).

**Tesseramento in sede** (`POST /soci/tesseramento-in-sede`, staff/dirigenza): socio nuovo o esistente
(solo maggiorenni) + tessera **attiva e già verificata** in un'unica transazione; consensi registrati come
`testo_versione='v1-cartaceo'`. Il pagamento della quota in sede non viene ancora registrato a sistema.

**Gestione tesseramenti (dirigenza)** (`modules/soci/gestione_tesseramenti.py`, `GET|PATCH|DELETE
/dirigenza/tesseramenti/{tessera_id}`; UI: «Modifica» nella tabella di Tesseramenti): correzione della tessera
(categoria → nuovo numero tessera, mai da/verso `community`; stato attiva/sospesa/scaduta; scadenza; certificato
medico tipo + scadenza insieme; **federazioni** `tessere.federazioni`, anche più di una fra FIBa, FIPAV, FITP e ASI,
vincolo in DB) e dell'anagrafica del socio (nome/cognome ripuliti dagli spazi doppi, CF col
checksum e unico, data di nascita solo per maggiorenni e senza renderli minorenni, telefono, indirizzo; **email no**,
è quella dell'accesso). **Eliminazione** solo di tessere senza pagamenti online registrati (pagato, rimborsato,
erogazione liberale): quelle si sospendono; i checkout mai completati spariscono con la tessera. Il socio resta in
anagrafica (per cancellarlo c'è la procedura GDPR). Nei log solo id e nomi dei campi.

**Soci (dirigenza)** — voce «Soci» del menu, due pagine con due pulsanti in cima: «Anagrafica per sport» e «Scadenze».
**Scadenze** (`modules/soci/scadenze_soci.py`, `GET /dirigenza/soci/scadenze?sport=&solo_da_sistemare=&q=`; UI
`/dirigenza/soci/scadenze`): per ogni socio e categoria l'ultima tessera (attiva, da pagare o scaduta) con quota
(validità della tessera / «quota da pagare»; la community non scade), certificato medico (non previsto per sostenitori e
community) e, per la community, tessera dell'altra ASD. «Da sistemare» = scaduto, entro 30 giorni, da pagare o
mancante; solo informativo, non cambia le tessere. Soci cancellati esclusi.
**Anagrafica** (`modules/soci/anagrafica_dirigenza.py`, `GET /dirigenza/soci?q=&sport=&page=&limit=`, `sport` anche
`nessuna` = senza tessera, conteggi per sport in `per_sport`;
`GET|PATCH /dirigenza/soci/{socio_id}`; UI `/dirigenza/soci`): elenco di **tutti** i soci, anche senza tessera
(registrati sul sito, abbinati ai risultati del pickleball), con ricerca per nome, cognome, email o CF. Correzione
dell'anagrafica con le **stesse regole** di «Modifica» (funzione comune `modifica_anagrafica`); pulsante per le
iniziali maiuscole. Per i minori l'email (sintetica) non si mostra e si vede il tutore. Le tessere si correggono da
Tesseramenti.

**Importazione tesserati da file** (`POST /soci/tesseramento-in-sede/import`, staff/dirigenza; UI in
Tesseramenti → «Importa da file»): CSV con una categoria per file (no `community`, che richiede la tessera
esterna). Parser in `modules/soci/import_tesserati.py`: accetta il CSV di Excel (`;` o `,`, UTF-8/BOM o
Windows-1252, date `gg/mm/aaaa` o ISO), intestazioni italiane con alias ("Data di nascita", "CF",
"E-mail"…), colonne obbligatorie cognome/nome/data di nascita/codice fiscale/email, colonne extra ignorate,
duplicati nel file segnalati, max 500 righe / 2 MB. Due passaggi: **anteprima** (`conferma=false`) ed
**importazione** (`conferma=true`, richiede `consensi_firmati=true`). Ogni riga riusa `tesseramento_in_sede`
in un **savepoint** (annullato in anteprima): socio esistente per CF → solo tessera, altrimenti nuovo socio;
stesse regole (CF col checksum, solo maggiorenni, una tessera per categoria e anno). Le righe con errore sono
saltate, il resto viene importato; reimportare lo stesso file non crea doppioni.

---

### Estensioni post-MVP già realizzate (Ottobre 2026)

Decise esplicitamente dal team dopo l'MVP. **Non** sono la "Flussocrazia Civica" né M04-STD: restano fuori
scope community social, moneta della community, trasferimenti fra soci e prelievi.

**Pickleball — classifica Elo del club** (`modules/pickleball/`, tabelle `partite_pickleball`,
`partite_pickleball_giocatori`, `rating_pickleball`, `profili_atleta`):
- Elo **interno** (non è DUPR, che è proprietario): parte da 1200, K=40 nelle prime 10 partite (punteggio
  "provvisorio") poi K=24; nel doppio conta la media della coppia e la variazione va a entrambi; conta solo
  vittoria/sconfitta. **Classifiche separate** singolo/doppio. Game validi: almeno 11 punti, 2 di scarto.
- Partite registrate dai soci **abilitati ai campi** (il socio è sempre nella squadra A): contano solo dopo
  la **conferma di un avversario**, che può anche **contestarle**; chi le ha inserite può ritirarle finché non
  sono confermate. La **dirigenza/staff** inserisce i risultati dei **tornei** (confermati subito), risolve le
  contestate e può annullare anche partite confermate.
- La classifica è **ricalcolata da zero** rigiocando in ordine (data, conferma) tutte le partite confermate
  del formato, sotto advisory lock: `rating_prima`/`rating_dopo` di ogni partita sono derivati.
- Classifica dei soci (autenticati): nomi abbreviati "Mario R.", **esclusi i minori** e chi ha tolto
  `visibile_in_classifica`. La dirigenza vede la classifica completa con i nomi per esteso.
- **Classifica pubblica** (`GET /pickleball/classifica-pubblica?formato=&limit=`, senza accesso; pagina
  `/classifica-pickleball` nel menu del sito al posto di "Corsi", top 5 in home): stessa classifica dei soci, solo
  posizione, nome abbreviato, flag ospite, punteggio, partite, vittorie e "provvisorio" — niente id, DUPR, filtri
  per sesso/età.
- Profilo atleta: obiettivi (punteggio singolo/doppio, partite al mese) e **DUPR dichiarato** dal socio
  (solo mostrato accanto all'Elo, mai calcolato). Dashboard socio `/dashboard/pickleball`, dirigenza
  `/dirigenza/pickleball`.
- **Tornei** (`tornei_pickleball`, livello sociale/open/federale, stagione = anno sportivo luglio→giugno): le
  partite di torneo pesano `peso_torneo` (default ×1,5) nell'Elo. Risultati importati da **CSV** (una riga per
  partita: categoria, fase, squadra A, squadra B con "/" per le coppie, punteggio dal lato A, vincitore solo per i
  walkover "WO"; righe annullate saltate; anteprima + conferma; reimportare non duplica). Parser in
  `modules/pickleball/import_risultati.py`; i nomi sono abbinati ai soci (poi agli ospiti), gli altri diventano
  ospiti. **Walkover**: registrati ma non muovono l'Elo (`fuori_classifica`).
- **Amichevoli**: oltre `amichevoli_max_settimana` (default 3) a settimana ISO contro lo stesso avversario non
  contano (`fuori_classifica='limite amichevoli'`). Inattivo dopo `giorni_inattivita` (90): fuori dalla classifica
  dei soci, il punteggio resta.
- **Circuito tornei**: piazzamenti per categoria (`piazzamenti_torneo`) ricavati dalle partite in
  `modules/pickleball/regole.py` (tabellone: vincitore/finalista/semifinalista/fase finale/partecipazione;
  girone unico: classifica per vittorie e differenza punti; chi ha solo dato forfait non prende punti). La
  dirigenza li corregge (`manuale`, anche "nessuno" = 0 punti): i ricalcoli non toccano le correzioni. Punti =
  punti piazzamento (100/70/45/25/10) × livello (1/1,5/2), migliori 6 risultati della stagione, solo tornei
  `concluso`. Tutti i parametri in `config_pickleball` (riga unica, dirigenza; salvare ricalcola l'Elo).
- **Ospiti** (`giocatori_ospiti`): non soci incontrati nei tornei, dati minimi (nome, club; email solo se il
  giocatore acconsente). Hanno un Elo (`rating_ospiti_pickleball`) e **compaiono in classifica** (soci e sito,
  decisione di Dicembre 2026) col nome abbreviato e l'etichetta «ospite»; esclusi gli inattivi, chi la dirigenza
  nasconde (`nascosto_in_classifica`, per chi chiede di non comparire) e, per prudenza, chi ha un anno di nascita
  da minorenne (anche chi compie 18 anni nell'anno). Con i filtri sesso/età compaiono solo se il dato c'è. Invito alla community via email (Resend); quando si iscrivono la
  dirigenza li **collega** al socio: partite e piazzamenti passano al socio e l'ospite viene eliminato.
  Una partita ha come giocatori soci **o** ospiti (`partite_pickleball_giocatori.socio_id`/`ospite_id`).
- Sesso e fascia d'età per i filtri della classifica sono **ricavati** da codice fiscale (giorno +40, omocodia)
  e data di nascita: nessun dato in più chiesto ai soci.
- **Archivio partite** (`GET /pickleball/archivio?formato=&tipo=torneo|amichevole&torneo_id=&solo_mie=&page=&limit=`,
  `modules/pickleball/archivio.py`; scheda «Archivio partite» in `/dashboard/pickleball/archivio`): tutte le partite
  **confermate** del club per i soci autenticati, dalla più recente. Nomi abbreviati; minori, soci cancellati, chi ha
  tolto `visibile_in_classifica` e gli ospiti nascosti o minorenni compaiono come «Giocatore». Chi guarda vede sempre il
  proprio nome. Niente id dei giocatori né note. Il menu dell'area soci ha **solo due voci**, «Il mio profilo» e «Pickleball»: le altre pagine sono schede
  dentro le due sezioni, con gli indirizzi di sempre (componente comune `components/ui/Schede.tsx`). «Il mio profilo»
  (`SchedeProfilo`, mostrate dal layout): Dati personali, Le mie tessere, I miei minori, **Saldo** (ex «Il mio
  credito», `/dashboard/credito`), I miei voucher, Il mio sostegno, Sostieni e scegli ore. La sezione Pickleball ha tre schede (`SchedePickleball`):
  «Unisciti ad una partita» (`/dashboard/prenotazioni`, dove apre la voce del menu), «Classifica e partite», «Archivio partite».
- Endpoint: `/pickleball/{classifica,circuito,archivio,me,me/profilo,giocatori,partite,partite/{id}/conferma|contesta}`;
  dirigenza sotto `/dirigenza/pickleball` (dashboard, classifica e circuito completi, partite, inserimento,
  conferma/annulla, `tornei` CRUD + `import` + `piazzamenti`, `ospiti` + `invita`/`collega`, `config`).
  UI dirigenza a schede: Panoramica, Tornei, Ospiti, Impostazioni.

**Voucher premio** (`modules/voucher/`, tabelle `voucher` e `immagini_voucher`; Dicembre 2026): premi dei tornei
(es. «1 ingresso o 1 lezione di pickleball», con data di validità). La dirigenza li assegna da `/dirigenza/voucher` a un
**socio o a un ospite** (uno solo dei due, vincolo in DB), carica la grafica (ricompressa come le locandine) e li segna
**usati** (ingresso/lezione), con ripristino e annullo; «scaduto» si ricava dalla data. Il socio li vede in
`/dashboard/voucher`. Quando un ospite viene collegato al socio i suoi voucher passano al socio; un ospite con voucher non
si può eliminare. In home (`GET /voucher/home`, sezione «I premiati del torneo») solo i premiati dell'**ultimo torneo** (data del torneo più recente fra i voucher validi con `visibile_in_home`; un voucher senza torneo conta come gruppo a sé, datato all'assegnazione):
grafica + nome abbreviato, mai minori, ospiti nascosti dalla classifica o soci cancellati (la procedura GDPR toglie grafica
e visibilità). Non è credito interno: niente valore in euro, niente trasferimenti.

**Pagamenti soci** (`modules/pagamenti_soci/`, tabella `pagamenti_soci`; Dicembre 2026; voce «Pagamenti soci» in
dirigenza, `/dirigenza/pagamenti`, solo `dirigenza`): **registro** delle quote della tessera (anche pagate in sede) e
delle **rate dei corsi** (solo sport), con periodicità (una tantum/mensile/trimestrale/semestrale/annuale), periodo,
scadenza, importo e **metodo** (contanti, bonifico, POS, assegno, altro). Stati `da_pagare`/`pagato`/`annullato`;
«in ritardo» = da pagare con scadenza passata (calcolato). Più rate in una volta (max 12, regole in `regole.py`).
Le quote pagate online con Stripe (`pagamento_tessera`) compaiono accanto in sola lettura. Non sposta denaro, non tocca
tessere né credito interno; non si cancella (si annulla). Filtri: periodo (sovrapposizione), tipo, sport, stato, socio;
riepilogo incassato / da incassare / in ritardo. Endpoint `GET|POST /dirigenza/pagamenti`, `PATCH /dirigenza/pagamenti/{id}`.

**Credito interno** (`modules/credito/`, tabella `movimenti_credito`): un **registro**, non una moneta.
- Si usa **solo per servizi dell'associazione** (per ora gli ingressi agli eventi). **Niente trasferimenti
  fra soci, niente prelievi, nessun circuito esterno**: non aggiungerli senza verifica normativa e decisione
  esplicita della dirigenza.
- Movimenti (importo con segno, `saldo_dopo_eur`): `ricarica_sede`, `accredito` e `storno` (dirigenza, con
  causale obbligatoria per accredito/storno), `ricarica_online` (Stripe), `pagamento_evento`,
  `rimborso_evento`. Il registro è **immutabile** (trigger su UPDATE/DELETE): si corregge con uno storno.
- Saldo mai negativo (advisory lock per socio); tetto `CREDITO_SALDO_MAX_EUR` sulle ricariche. Unica eccezione:
  il rimborso Stripe di una ricarica (webhook `charge.refunded`) storna comunque quanto rimborsato.
- **Ricarica online disattivata** per default (`CREDITO_RICARICA_ONLINE_ATTIVA=false`) in attesa della
  verifica del commercialista; quando attiva: Stripe Checkout `metadata.tipo=ricarica_credito`, movimento
  registrato **solo** al `checkout.session.completed` con doppia verifica e importo letto da Stripe,
  idempotente su `stripe_session_id`.
- Pagine: `/dashboard/credito` (saldo, movimenti, ricarica) e `/dirigenza/credito` (totale in circolo,
  ultimi 30 giorni, ricerca socio, ricariche in sede/accrediti/storni). Endpoint `/credito/{me,ricarica}` e
  `/dirigenza/credito/{riepilogo,soci,soci/{id},soci/{id}/movimenti}` (solo `dirigenza`).

**Tracker iscritti** (`modules/tracker/`, tabelle `contatti_tracker`, `contatti_tracker_stati`,
`membri_tracker`, `costi_istruttore`; brief di Ivano, Novembre 2026): quale sport e quale fonte portano iscritti paganti.
- Un **contatto** per persona (data, sport, fonte, nome, canale, recapito, stato, data prova, abbonamento, importo,
  responsabile e prossimo follow-up, note). Sport, fonte, canale, stato e abbonamento sono **tendine chiuse** (enum):
  gli sport del tracker (Wushu/Kung Fu, Pallavolo, Badminton, Pickleball, Tornei Pickleball, Turno basket serale,
  Calcio a 5) sono distinti dalle categorie di tessera.
- **Storico degli stati**: i conteggi usano le fasi raggiunte (un "pagato" resta fra lead e prove, un "perso" resta
  nelle fasi a cui era arrivato). Regole pure in `modules/tracker/regole.py`. Conversione = paganti ÷ lead;
  **incassato** (paganti) e **impegnato** (iscritti non ancora paganti) separati.
- **Costo istruttore** mensile per sport con variazioni nel tempo (dirigenza); nella vista per sport costo × mesi del
  periodo e margine. Nella vista per fonte (Meta Ads) il costo non compare.
- Ruoli: realm role Keycloak **`tracker`** (chi inserisce, es. Rita: solo `/dirigenza/tracker`, senza i poteri dello
  staff) e `dirigenza`. Responsabili del follow-up = chi ha già usato il tracker (`membri_tracker`, registrati al primo
  accesso). Riepiloghi, costi e cancellazione solo dirigenza.
- **Nessuna cancellazione** (si passa a "perso"), salvo **richiesta di rimozione** dell'interessato
  (`DELETE /tracker/contatti/{id}`, dirigenza): riga e storico spariscono davvero. Righe di prova con `is_test`, fuori
  dai conteggi reali. Niente dati di salute nelle note (avviso nell'interfaccia). **Pulizia manuale dei "perso"** (dirigenza,
  `POST /tracker/persi/cancella`: anteprima del numero, poi conferma): cancella i contatti passati a "perso" entro
  una data, con il loro storico; nessuna cancellazione automatica per ora.
- Endpoint `/tracker/{me,membri,contatti,contatti/doppioni,contatti/{id},follow-up,riepilogo,costi-istruttore}`.

---

### M04-NFT — Raccolta fondi Palasirio

Questo è il modulo più critico dell'MVP. Segui il flusso end-to-end con precisione.

#### 4.0 Pre-condizioni acquisto NFT (PRD §RF-M04NFT-001)

Il pulsante "Acquista come NFT" nel frontend deve essere:
- **Disabilitato** se il socio non è autenticato → mostrare "Accedi per acquistare"
- **Disabilitato** se il socio non ha tessera `attiva` → mostrare "Tessera non attiva"
- **Disabilitato** se nessuna ora è selezionata
- **Attivo** solo se: autenticato + tessera attiva + almeno un'ora selezionata

Il backend verifica nuovamente queste condizioni server-side al momento del mint
(non fidarsi solo del frontend).

#### 4.1 Flusso tecnico completo

```
1. Socio autentica (Keycloak) → verifica tessera attiva
2. Socio seleziona ore nel calendario interattivo (fascia intera o singole ore)
3. Frontend chiama backend → verifica disponibilità ore per ora
4. Sistema applica lock ottimistico sulle ore selezionate (max 30 min)
5. Backend calcola prezzo con motore dinamico (leva_data × leva_scarsità × sconto_promo)
6. Sistema genera file iCal (.ics) con VEVENT per ogni ora selezionata
7. Sistema carica metadati JSON su IPFS (Pinata) con iCal in base64
8. Smart contract ERC-721 minta NFT con URI → metadati IPFS
   (NFT in escrow fino a pagamento confermato)
9. Socio paga tramite Stripe Checkout (hosted page)
10. Webhook Stripe `checkout.session.completed` → backend conferma pagamento
11. Backend verifica pagamento anche con Stripe API retrieve (doppia verifica)
12. Smart contract trasferisce NFT al wallet del socio (custodial di default)
13. Ore aggiornate in `ore_vendute` dello SlotCalendario
14. Email al socio: iCal scaricabile + Token ID + link Polygonscan
```

Se il pagamento non arriva entro 30 minuti dal lock → rilascia il lock (ore tornano libere).

**Vincolo di performance (PRD §14.2):** l'intero flusso selezione → iCal → IPFS → mint
deve completarsi in **meno di 60 secondi** dal click su "Acquista".
Se supera i 60s, log dell'errore + notifica all'utente + rilascio del lock.

#### 4.2 File iCal — formato obbligatorio

Un VEVENT per ogni **ora** acquistata (non per fascia):

```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ASD Millennio//Palasirio//IT
BEGIN:VEVENT
UID:{uuid-univoco}@millennioasd.com
DTSTART:{YYYYMMDD}T{HH0000}
DTEND:{YYYYMMDD}T{HH+10000}
SUMMARY:Diritto d'uso Palasirio — {fascia} — ASD Millennio
DESCRIPTION:Token ID: {token_id} | Socio: {tessera_id} | Verifica: polygonscan.com/token/{contract}/{token_id}
STATUS:CONFIRMED
END:VEVENT
...un VEVENT per ogni ora acquistata...
END:VCALENDAR
```

Genera SHA-256 del file iCal completo → incluso nei metadati NFT per verifica integrità.

#### 4.3 Metadati NFT — formato ERC-721 (standard OpenSea/IPFS)

```json
{
  "name": "Diritto d'uso Palasirio — {N} ore — ASD Millennio",
  "description": "Questo token NON è uno strumento finanziario ai sensi della Direttiva MiFID II. Rappresenta esclusivamente il diritto d'uso del Palasirio per le ore specificate. Non garantisce rendimenti economici.",
  "attributes": [
    { "trait_type": "Ore totali", "value": "{N}" },
    { "trait_type": "Data primo slot", "value": "{YYYY-MM-DD}" },
    { "trait_type": "Fascia oraria", "value": "{notte|mattina|pomeriggio}" },
    { "trait_type": "Valore pagato (€)", "value": "{importo}" }
  ],
  "ical_content": "{base64_del_file_ics}",
  "ical_sha256": "{hash_sha256}",
  "asd_member_id": "{numero_tessera}",
  "legal_disclaimer": "Diritto d'uso personale e non trasferibile. Subordinato al mantenimento della qualità di socio attivo ASD Millennio."
}
```

#### 4.4 Smart contract — PalasirioNFT.sol

Usa OpenZeppelin come base. Requisiti obbligatori:

```solidity
// Estendi: ERC721, ERC721URIStorage, ERC721Enumerable, Ownable
// Rete: Polygon Amoy (testnet) → Polygon PoS (mainnet)

// Funzioni obbligatorie:
mintNFT(address to, string memory tokenURI) external onlyMinter
tokenURI(uint256 tokenId) public view override returns (string memory)
getTokensByOwner(address owner) external view returns (uint256[] memory)
isSlotBooked(string memory slotKey) external view returns (bool)

// Trasferibilità BLOCCATA (Soulbound-like):
// Override transferFrom, safeTransferFrom → revert sempre

// Evento obbligatorio:
event SlotBooked(uint256 indexed tokenId, address indexed member, string icalHash, string slotKey);
```

**Requisiti di qualità smart contract:**
- Test coverage ≥ 95% con Hardhat
- Deploy su testnet Amoy per almeno 30 giorni prima del mainnet
- Audit esterno obbligatorio prima del deploy in produzione
- Contratto verificato e pubblicato su Polygonscan (sorgente pubblico)

#### 4.5 Entità DB — `AcquistoNFT`

```
id                  UUID PRIMARY KEY
socio_id            UUID REFERENCES socio(id)
stripe_session_id   VARCHAR UNIQUE NOT NULL
stripe_payment_id   VARCHAR
token_id            INTEGER UNIQUE
contract_address    VARCHAR
ipfs_uri            VARCHAR
ical_sha256         VARCHAR
importo_eur         NUMERIC(10,2) NOT NULL
ore_acquistate      INTEGER[]               -- array ore acquistate es. [8,9,13,14]
stato               ENUM('in_attesa_pagamento','pagato','mintato','fallito','rimborsato')
acquisto_per_minore BOOLEAN DEFAULT false
minore_id           UUID REFERENCES socio(id)
wallet_address      VARCHAR
metadati_json       TEXT                    -- backup off-chain metadati IPFS
ical_content        TEXT                    -- backup off-chain file .ics
created_at          TIMESTAMPTZ DEFAULT now()
updated_at          TIMESTAMPTZ DEFAULT now()
```

Relazione: un `AcquistoNFT` è collegato a uno o più `SlotCalendario` tramite tabella
`acquisto_nft_slots (acquisto_nft_id, slot_calendario_id, ore_acquistate INTEGER[])`.

#### 4.6 Wallet custodiale

- Il backend genera un wallet Ethereum per ogni socio al momento del primo acquisto
- Chiave privata cifrata con AES-256, mai esposta in chiaro
- Conservata nel DB cifrato, isolata per socio
- Il socio interagisce solo con l'interfaccia ASD, mai con il wallet direttamente

#### 4.7 Integrazione Stripe

- Usa sempre **Stripe Checkout hosted page** (mai form custom lato ASD)
- Il prezzo viene calcolato **server-side** prima di creare la Session
- Webhook endpoint: `POST /api/v1/webhooks/stripe`
  - Verifica firma webhook con `STRIPE_WEBHOOK_SECRET`
  - Gestisci: `checkout.session.completed`, `payment_intent.payment_failed`, `charge.refunded`
  - Idempotency: registra ogni `webhook_id` processato per evitare doppi mint

**Politica rimborsi:** il token è non rimborsabile per scelta del socio.
Eccezione: se l'ASD cancella il diritto d'uso → stato `rimborsato`, ore → libere, email al socio.

**Contenuto obbligatorio ricevuta email:**
- Riepilogo ore acquistate (date, fasce, ore totali, prezzo pagato per ora)
- Token ID assegnato on-chain
- Link download file iCal
- Link verifica NFT su Polygonscan
- Dichiarazione legale MiFID II

#### 4.8 Dashboard fundraising — dirigenza (`/dirigenza`)

Infografica in tempo reale (aggiornamento < 5 secondi dopo ogni pagamento):

**Sezione 1 — Riepilogo raccolta:**
- Progress bar verso obiettivo `FUNDRAISING_TARGET_EUR` (default €300.000)
- Totale raccolto (€) e percentuale completamento
- Numero NFT emessi totali
- Ore vendute / ore disponibili per fascia (Notte / Mattina / Pomeriggio)
- % di riempimento per fascia con indicatore visivo

**Sezione 2 — Andamento vendite:**
- Grafico a barre: incassi degli ultimi 30 giorni
- Top 5 fasce più vendute (data + fascia + importo)
- Mappa calendario occupazione Palasirio (slot NFT in verde, liberi in blu)

**Sezione 3 — Export:**
- CSV/PDF storico completo: socio (pseudonimizzato), ore, importo, data, Token ID

#### 4.9 Dashboard pricing — dirigenza (`/dirigenza/pricing`)

Gestione completa del motore di pricing senza toccare il codice:

- **Tabella tariffe base**: modifica tariffa oraria per fascia (notte/mattina/pomeriggio)
- **Leva data**: modifica soglie in giorni e moltiplicatori
- **Leva scarsità**: modifica soglie in % e moltiplicatori
- **Sconti promozionali**: crea/attiva/disattiva sconti con nome, %, fascia target, data scadenza
- **Simulatore prezzi**: inserisci data + % disponibilità → vedi prezzo ora risultante per fascia
- **Storico modifiche**: timestamp + utente per ogni modifica alle regole

Endpoint backend:
```
GET    /api/v1/dirigenza/pricing-rules         → lista regole attive [RequireDirigenza]
POST   /api/v1/dirigenza/pricing-rules         → crea regola
PUT    /api/v1/dirigenza/pricing-rules/{id}    → modifica regola
DELETE /api/v1/dirigenza/pricing-rules/{id}    → disattiva regola
GET    /api/v1/dirigenza/pricing-simulate      → simula prezzo dato data + disponibilità
```

#### 4.10 Rendiconto annuale — dirigenza (`/dirigenza/rendiconto`)

- Selezione anno sportivo
- Ore 00:00–14:59 vendute nell'anno, per fascia
- Ricavi lordi totali
- Export PDF certificato (con logo ASD Millennio, data stampa, anno di riferimento)
- Entro il 30 giugno di ogni anno

Endpoint backend:
```
GET  /api/v1/dirigenza/rendiconto?anno=2026   → dati rendiconto annuale [RequireDirigenza]
GET  /api/v1/dirigenza/rendiconto/pdf?anno=2026 → PDF scaricabile
```

#### 4.11 Verifica accesso al Palasirio (staff)

**Entità DB — `AccessoLog`** (audit ISO 27001):
```
id              UUID PRIMARY KEY
token_id        INTEGER NOT NULL
socio_id        UUID REFERENCES socio(id)
slot_key        VARCHAR NOT NULL
verificato_da   UUID REFERENCES socio(id)
esito           ENUM('valido','non_valido','slot_errato','tessera_scaduta')
checked_at      TIMESTAMPTZ DEFAULT now()
note            TEXT
```

App staff per verifica QR:
- `GET /api/v1/nft/verify?token_id={id}&slot_key={data_fascia_ora}`
- Risponde: `{ valid: bool, socio: string, slot: object, checked_at: timestamp }`
- Risposta in < 2 secondi
- Ogni accesso verificato registrato (audit ISO 27001)

---

## 5. Sicurezza — regole non derogabili

### 5.1 Dati personali e GDPR

- **Mai** esporre dati personali in URL
- **Mai** loggare dati personali (CF, email, data nascita) nei log applicativi
- **Mai** scrivere dati personali on-chain: solo hash pseudonimizzati
- Il collegamento `Token ID ↔ Socio` esiste solo nel DB interno (cifrato, cancellabile)
- Minori: accesso ai dati solo da tutore legale, istruttore assegnato, staff autorizzato
- Consensi GDPR: verificati prima di qualsiasi operazione su dati personali

### 5.2 Autenticazione e accessi

- Principio del minimo privilegio: ogni ruolo vede solo i dati necessari
- MFA obbligatorio per `staff` e `dirigenza` — non bypassabile
- Token JWT con scadenza breve (access: 15min, refresh: 7gg)
- Audit log immutabile per tutti gli accessi a dati sensibili

### 5.3 Pagamenti e blockchain

- **Mai** gestire dati carta lato server ASD — sempre Stripe hosted
- Il prezzo viene sempre calcolato server-side, mai accettato dal client
- Doppia verifica pagamento: webhook Stripe + Stripe API retrieve
- Nessun mint avviene prima della conferma di pagamento
- Chiavi private wallet: AES-256, mai in chiaro, mai nei log
- Chiave minter: in HSM o KMS in produzione. In dev/staging: `.env` con `MINTER_PRIVATE_KEY`

### 5.4 Cifratura

- Dati at-rest: AES-256 per tutti i dati personali
- Dati in-transit: TLS 1.3 su tutti i canali
- Backup giornaliero cifrato, retention 90 giorni

### 5.5 Audit e compliance periodica

- Vulnerability assessment semestrale (OWASP Top 10)
- Penetration test annuale
- Incident response: data breach notificato entro 72h (GDPR Art. 33)
- DPIA obbligatoria per M01 e M04-NFT prima del go-live

---

## 6. Variabili d'ambiente

Non hardcodare mai questi valori nel codice. Usa sempre le variabili d'ambiente.
Crea sempre un file `.env.example` con i nomi (senza valori reali).

```bash
# Database
DATABASE_URL=

# Redis
REDIS_URL=

# Keycloak
KEYCLOAK_URL=
KEYCLOAK_REALM=millennio-asd
KEYCLOAK_CLIENT_ID=
KEYCLOAK_CLIENT_SECRET=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PUBLISHABLE_KEY=

# Blockchain
POLYGON_RPC_URL=
POLYGON_CHAIN_ID=                  # 80002 testnet Amoy, 137 mainnet
CONTRACT_ADDRESS_PALASIRIO_NFT=
MINTER_PRIVATE_KEY=                # mai committare questo valore

# IPFS / Pinata
PINATA_API_KEY=
PINATA_SECRET_KEY=
PINATA_GATEWAY_URL=

# Crypto wallet custodiale
WALLET_ENCRYPTION_KEY=             # AES-256 key per cifrare chiavi private soci

# Email — Resend
RESEND_API_KEY=
EMAIL_FROM=noreply@millennioasd.com

# App
NODE_ENV=
APP_URL=https://millennioasd.com
JWT_SECRET=
HETZNER_API_TOKEN=

# Business logic
FUNDRAISING_TARGET_EUR=300000             # obiettivo raccolta fondi (€300.000)
ANNO_SPORTIVO_CORRENTE=2026-2027
TESSERA_SCADENZA_MESE=6
TESSERA_SCADENZA_GIORNO=30

# Periodo vendita slot Palasirio (inclusivo)
CALENDARIO_INIZIO=2027-01-01
CALENDARIO_FINE=2042-12-31

# Credito interno (ricarica online spenta finché non la verifica il commercialista)
CREDITO_RICARICA_ONLINE_ATTIVA=false
CREDITO_RICARICA_MIN_EUR=10
CREDITO_RICARICA_MAX_EUR=200
CREDITO_SALDO_MAX_EUR=500

# Pricing — tariffe base (override del seed DB, usate solo al primo avvio)
TARIFFA_BASE_NOTTE=15
TARIFFA_BASE_MATTINA=20
TARIFFA_BASE_POMERIGGIO=25
```

---

## 7. Convenzioni di codice

### Generali
- Lingua del codice: **inglese** (variabili, funzioni, commenti tecnici)
- Lingua dei messaggi utente e log leggibili: **italiano**
- Backend Python: segui **PEP 8** — usa `black` per formatting, `ruff` per linting
- Frontend JS/TS: usa **ESLint + Prettier** con config progetto
- Nessun `print()` o `console.log` in produzione — usa il logger configurato
- Nessun `TODO` o `FIXME` committato senza issue tracker associata
- Nessuna dipendenza aggiunta senza motivazione esplicita nel commit

### Naming
- Database: `snake_case` per tabelle e colonne
- API: `kebab-case` per URL, `snake_case` per JSON body
- Python — variabili/funzioni: `snake_case`; classi: `PascalCase`; costanti: `UPPER_SNAKE_CASE`
- JavaScript/TypeScript — variabili/funzioni: `camelCase`; componenti React: `PascalCase`

### API REST
- Prefisso: `/api/v1/`
- Autenticazione: Bearer token JWT (da Keycloak)
- Risposta errore standard:
  ```json
  { "error": "CODICE_ERRORE", "message": "Messaggio leggibile", "details": {} }
  ```
- Sempre restituire HTTP status code semanticamente corretto
- Paginazione su tutte le liste: `?page=1&limit=20`

### Database
- Ogni migrazione in un file separato: `{timestamp}_{descrizione}.py` (Alembic)
- Nessuna migrazione distruttiva senza backup verificato
- Indici su tutte le foreign key e sui campi usati in WHERE frequenti
- `updated_at` aggiornato automaticamente con trigger su ogni tabella

### Test
- Backend: test unitari + integration test per ogni endpoint
- Smart contract: test Hardhat, coverage ≥ 95%
- Frontend: test componenti critici (flusso acquisto NFT, calendario)
- Nessun codice in produzione senza almeno un test sull'happy path
- Definition of Done: ogni modulo richiede UAT superato con almeno 3 utenti reali per profilo

---

## 8. Struttura directory attesa

### asd-millennio-backend/
```
src/
  main.py
  core/
    config.py
    security.py
    database.py
    redis.py
  modules/
    auth/
    soci/
    calendario/
      pricing.py       # motore pricing dinamico
    nft/
    dirigenza/         # dashboard, pricing rules, rendiconto
    webhooks/
  models/
  schemas/
  migrations/
  tests/
    unit/
    integration/
requirements.txt
requirements-dev.txt
.env.example
Dockerfile
```

### asd-millennio-frontend/
```
app/
  dashboard/           # area soci autenticati
    nft/               # acquisto NFT con nuovo CalendarioSelector
  staff/               # verifica accessi
  dirigenza/           # dashboard fundraising
    pricing/           # gestione regole pricing
    rendiconto/        # report annuale
components/
  calendario/          # CalendarioSelector (ora + fascia, pricing live)
  nft/
  soci/
  ui/
lib/
  api/
  auth/
  stripe/
.env.example
```

### asd-millennio-contracts/
```
contracts/
  PalasirioNFT.sol
  interfaces/
    IPalasirioNFT.sol
test/
  PalasirioNFT.test.js
scripts/
  deploy.js
  verify.js
hardhat.config.js
.env.example
```

---

## 9. Flussi critici — non improvvisare

1. **Acquisto NFT Palasirio** → Sezione 4.1 (flusso end-to-end, max 60 secondi)
2. **Verifica pagamento Stripe** → doppia verifica webhook + API retrieve (Sezione 4.7)
3. **Lock ore calendario** → lock ottimistico pre-pagamento, rilascio a 30min (Sezione 4.1)
4. **Pricing dinamico** → sempre calcolato server-side, mai accettato dal client (Sezione M02)
5. **Gestione minori** → flag `is_minor`, tutore obbligatorio, acquisto NFT solo dal tutore
6. **Wallet custodiale** → chiave cifrata AES-256, mai in chiaro (Sezione 4.6)
7. **Consensi GDPR minori** → doppio consenso obbligatorio prima di qualsiasi operazione
8. **Anti double-sell** → verifica `ore_vendute` server-side prima di ogni lock (HTTP 409 se ora già venduta)

---

## 10. Cosa fare quando non sai come procedere

1. **Decisione architetturale non coperta qui** → chiedi prima di scrivere codice
2. **Conflitto tra due approcci** → descrivi entrambi e chiedi
3. **Scopri un rischio di sicurezza** → segnalalo immediatamente prima di proseguire
4. **Task fuori scope MVP** → segnala che è fuori scope e chiedi conferma
5. **Smart contract: qualsiasi modifica non banale** → mostra il diff e chiedi approvazione

---

## 11. Riferimenti

| Documento | Descrizione |
|---|---|
| PRD v1.1 | Product Requirements Document completo ASD Millennio |
| ERC-721 standard | https://eips.ethereum.org/EIPS/eip-721 |
| OpenZeppelin ERC-721 | https://docs.openzeppelin.com/contracts/4.x/erc721 |
| Stripe Checkout docs | https://stripe.com/docs/payments/checkout |
| Polygon Amoy testnet | https://amoy.polygonscan.com |
| RFC 5545 iCalendar | https://www.rfc-editor.org/rfc/rfc5545 |
| Hetzner Cloud docs | https://docs.hetzner.com/cloud |
| Resend docs | https://resend.com/docs |
| GDPR Art. 35 (DPIA) | Valutazione d'impatto — obbligatoria prima del lancio |

---

*Ultima modifica: Novembre 2026 — ASD Millennio Team Dev — v2.8 (tracker iscritti)*
