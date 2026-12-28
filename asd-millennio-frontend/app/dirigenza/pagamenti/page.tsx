"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { clsx } from "clsx";
import {
  ETICHETTE_METODO,
  ETICHETTE_PERIODICITA,
  ETICHETTE_TIPO,
  fetchPagamenti,
  finePeriodo,
  modificaPagamento,
  registraPagamento,
  type FiltriPagamenti,
  type MetodoPagamento,
  type PagamentiPagina,
  type PagamentoRiga,
  type Periodicita,
  type StatoPagamento,
  type TipoPagamento,
} from "@/lib/api/pagamenti";
import {
  CATEGORIE_SOCI,
  ETICHETTE_CATEGORIA,
  fetchAnagraficaSoci,
  fetchAnagraficaSocio,
  type SocioAnagraficaDettaglio,
  type SocioAnagraficaRiga,
} from "@/lib/api/tesseramento";

const LIMIT = 50;
const SPORT_CORSI = ["volley", "badminton", "kung_fu", "pickleball"];
const METODI: MetodoPagamento[] = ["contanti", "bonifico", "pos", "assegno", "altro"];
const PERIODICITA = Object.keys(ETICHETTE_PERIODICITA) as Periodicita[];

const STATO: Record<StatoPagamento, { label: string; classi: string }> = {
  in_ritardo: { label: "In ritardo", classi: "bg-red-100 text-red-800" },
  da_pagare: { label: "Da pagare", classi: "bg-amber-100 text-amber-800" },
  pagato: { label: "Pagato", classi: "bg-emerald-100 text-emerald-800" },
  annullato: { label: "Annullato", classi: "bg-gray-200 text-gray-600" },
};

const input = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm";
const etichetta = "block text-xs font-medium text-gray-600";
const btnPrimario = "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50";
const btnSecondario = "rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50";

function oggiIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function data(iso: string | null) {
  if (!iso) return "—";
  const [a, m, g] = iso.split("-");
  return `${g}/${m}/${a}`;
}

function euro(v: string | number) {
  return `€${Number(v).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Inizio dell'anno sportivo in corso (1 luglio). */
function inizioAnnoSportivo(): string {
  const d = new Date();
  const anno = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${anno}-07-01`;
}

export default function PagamentiSociPage() {
  const [filtri, setFiltri] = useState<FiltriPagamenti>({ tipo: "", sport: "", stato: "", dal: "", al: "" });
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [dati, setDati] = useState<PagamentiPagina | null>(null);
  const [loading, setLoading] = useState(true);
  const [nuovo, setNuovo] = useState(false);
  const [inModifica, setInModifica] = useState<{ riga: PagamentoRiga; incasso: boolean } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setFiltri((f) => ({ ...f, q }));
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const carica = useCallback(() => {
    setLoading(true);
    fetchPagamenti({ ...filtri, page, limit: LIMIT })
      .then(setDati)
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Impossibile caricare i pagamenti"))
      .finally(() => setLoading(false));
  }, [filtri, page]);

  useEffect(carica, [carica]);

  const imposta = (k: keyof FiltriPagamenti, v: string) => {
    setFiltri((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const pagine = dati ? Math.max(1, Math.ceil(dati.total / LIMIT)) : 1;
  const r = dati?.riepilogo;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pagamenti soci</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Quote della tessera e rate dei corsi: periodo, scadenza e metodo di pagamento. Le quote pagate online
            compaiono da sole. È un registro: non sposta denaro e non cambia le tessere.
          </p>
        </div>
        <button type="button" onClick={() => setNuovo((v) => !v)} className={btnPrimario}>
          {nuovo ? "Chiudi" : "+ Registra pagamento"}
        </button>
      </div>

      {nuovo && (
        <NuovoPagamentoForm
          onFatto={() => {
            setNuovo(false);
            carica();
          }}
        />
      )}

      {r && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Riquadro titolo="Incassato" valore={euro(r.incassato_eur)} sotto={`${r.pagati} pagamenti`} tono="verde" />
          <Riquadro titolo="Da incassare" valore={euro(r.da_incassare_eur)} sotto={`${r.da_pagare} da pagare`} tono="ambra" />
          <Riquadro titolo="In ritardo" valore={euro(r.in_ritardo_eur)} sotto={`${r.in_ritardo} scaduti`} tono="rosso" />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <label className={etichetta}>
          Periodo dal
          <input type="date" value={filtri.dal} onChange={(e) => imposta("dal", e.target.value)} className={input} />
        </label>
        <label className={etichetta}>
          al
          <input type="date" value={filtri.al} onChange={(e) => imposta("al", e.target.value)} className={input} />
        </label>
        <button
          type="button"
          onClick={() => {
            const dal = inizioAnnoSportivo();
            setFiltri((f) => ({ ...f, dal, al: `${Number(dal.slice(0, 4)) + 1}-06-30` }));
            setPage(1);
          }}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          Anno sportivo in corso
        </button>
        <label className={etichetta}>
          Tipo
          <select value={filtri.tipo} onChange={(e) => imposta("tipo", e.target.value)} className={input}>
            <option value="">Tutti</option>
            {(Object.keys(ETICHETTE_TIPO) as TipoPagamento[]).map((t) => (
              <option key={t} value={t}>{ETICHETTE_TIPO[t]}</option>
            ))}
          </select>
        </label>
        <label className={etichetta}>
          Sport
          <select value={filtri.sport} onChange={(e) => imposta("sport", e.target.value)} className={input}>
            <option value="">Tutti</option>
            {CATEGORIE_SOCI.map((c) => <option key={c} value={c}>{ETICHETTE_CATEGORIA[c]}</option>)}
          </select>
        </label>
        <label className={etichetta}>
          Stato
          <select value={filtri.stato} onChange={(e) => imposta("stato", e.target.value)} className={input}>
            <option value="">Tutti</option>
            {(Object.keys(STATO) as StatoPagamento[]).map((s) => <option key={s} value={s}>{STATO[s].label}</option>)}
          </select>
        </label>
        <label className={clsx(etichetta, "min-w-[14rem] flex-1")}>
          Socio
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, cognome, email o CF"
            className={input} />
        </label>
        {(filtri.dal || filtri.al) && (
          <button type="button" onClick={() => { setFiltri((f) => ({ ...f, dal: "", al: "" })); setPage(1); }}
            className="text-sm text-gray-500 hover:underline">
            Togli il periodo
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Socio</th>
              <th className="px-4 py-3">Cosa</th>
              <th className="px-4 py-3">Periodo</th>
              <th className="px-4 py-3">Scadenza</th>
              <th className="px-4 py-3 text-right">Importo</th>
              <th className="px-4 py-3">Stato e metodo</th>
              <th className="px-4 py-3"><span className="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && !dati ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Caricamento…</td></tr>
            ) : !dati || dati.items.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Nessun pagamento.</td></tr>
            ) : (
              dati.items.map((p) => (
                <tr key={`${p.origine}-${p.id}`} className={clsx("align-top", p.stato === "annullato" && "opacity-60")}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                    {p.cognome} {p.nome}
                    {p.is_minor && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">minore</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="text-gray-900">{ETICHETTE_TIPO[p.tipo]} · {ETICHETTE_CATEGORIA[p.sport] ?? p.sport}</p>
                    <p className="text-xs text-gray-500">
                      {ETICHETTE_PERIODICITA[p.periodicita] ?? p.periodicita}
                      {p.numero_tessera && <span className="font-mono"> · {p.numero_tessera}</span>}
                    </p>
                    {p.note && <p className="mt-1 max-w-xs whitespace-normal text-xs text-gray-500">{p.note}</p>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-700">
                    {data(p.periodo_inizio)} – {data(p.periodo_fine)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-700">{data(p.scadenza)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-gray-900">
                    {euro(p.importo_eur)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={clsx("inline-block rounded-full px-2 py-0.5 text-xs font-medium", STATO[p.stato].classi)}>
                      {STATO[p.stato].label}
                    </span>
                    {p.metodo && (
                      <p className="mt-1 text-xs text-gray-500">
                        {ETICHETTE_METODO[p.metodo] ?? p.metodo}{p.pagato_il && ` · ${data(p.pagato_il)}`}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {p.origine === "online" ? (
                      <span className="text-xs text-gray-400">pagato online</span>
                    ) : (
                      <div className="flex justify-end gap-3">
                        {(p.stato === "da_pagare" || p.stato === "in_ritardo") && (
                          <button type="button" onClick={() => setInModifica({ riga: p, incasso: true })}
                            className="text-sm font-medium text-emerald-700 hover:underline">
                            Segna pagato
                          </button>
                        )}
                        <button type="button" onClick={() => setInModifica({ riga: p, incasso: false })}
                          className="text-sm font-medium text-blue-700 hover:underline">
                          Modifica
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagine > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((x) => x - 1)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Precedenti</button>
          <span className="text-gray-500">Pagina {page} di {pagine}</span>
          <button type="button" disabled={page >= pagine} onClick={() => setPage((x) => x + 1)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Successivi</button>
        </div>
      )}

      {inModifica && (
        <ModificaPagamentoModale
          riga={inModifica.riga}
          incasso={inModifica.incasso}
          onChiudi={() => setInModifica(null)}
          onFatto={() => {
            setInModifica(null);
            carica();
          }}
        />
      )}
    </div>
  );
}

function Riquadro({ titolo, valore, sotto, tono }: { titolo: string; valore: string; sotto: string; tono: "verde" | "ambra" | "rosso" }) {
  const colori = { verde: "text-emerald-700", ambra: "text-amber-700", rosso: "text-red-700" };
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{titolo}</p>
      <p className={clsx("mt-1 text-2xl font-bold tabular-nums", colori[tono])}>{valore}</p>
      <p className="text-xs text-gray-500">{sotto}</p>
    </div>
  );
}

// ─── Nuovo pagamento ─────────────────────────────────────────────────────────

function NuovoPagamentoForm({ onFatto }: { onFatto: () => void }) {
  const [cerca, setCerca] = useState("");
  const [trovati, setTrovati] = useState<SocioAnagraficaRiga[]>([]);
  const [socio, setSocio] = useState<SocioAnagraficaDettaglio | null>(null);
  const [tipo, setTipo] = useState<TipoPagamento>("rata_corso");
  const [sport, setSport] = useState("volley");
  const [tesseraId, setTesseraId] = useState("");
  const [periodicita, setPeriodicita] = useState<Periodicita>("mensile");
  const oggi = oggiIso();
  const [inizio, setInizio] = useState(`${oggi.slice(0, 8)}01`);
  const [fine, setFine] = useState(finePeriodo(`${oggi.slice(0, 8)}01`, "mensile"));
  const [scadenza, setScadenza] = useState(`${oggi.slice(0, 8)}10`);
  const [importo, setImporto] = useState("");
  const [rate, setRate] = useState(1);
  const [giaPagato, setGiaPagato] = useState(false);
  const [metodo, setMetodo] = useState<MetodoPagamento>("contanti");
  const [pagatoIl, setPagatoIl] = useState(oggi);
  const [note, setNote] = useState("");
  const [invio, setInvio] = useState(false);

  useEffect(() => {
    if (socio || cerca.trim().length < 2) {
      setTrovati([]);
      return;
    }
    const t = setTimeout(() => {
      fetchAnagraficaSoci(cerca, 1, 8).then((p) => setTrovati(p.items)).catch(() => setTrovati([]));
    }, 300);
    return () => clearTimeout(t);
  }, [cerca, socio]);

  const scegliSocio = (id: string) => {
    fetchAnagraficaSocio(id)
      .then((d) => {
        setSocio(d);
        setTrovati([]);
      })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Socio non trovato"));
  };

  const cambiaTipo = (t: TipoPagamento) => {
    setTipo(t);
    setTesseraId("");
    if (t === "quota_tessera") {
      const dal = inizioAnnoSportivo();
      setPeriodicita("annuale");
      setInizio(dal);
      setFine(`${Number(dal.slice(0, 4)) + 1}-06-30`);
      setScadenza(oggi);
      setRate(1);
    } else {
      if (!SPORT_CORSI.includes(sport)) setSport("volley");
      setPeriodicita("mensile");
      setInizio(`${oggi.slice(0, 8)}01`);
      setFine(finePeriodo(`${oggi.slice(0, 8)}01`, "mensile"));
      setScadenza(`${oggi.slice(0, 8)}10`);
    }
  };

  const cambiaInizio = (v: string, p: Periodicita = periodicita) => {
    setInizio(v);
    if (v) setFine(finePeriodo(v, p));
  };

  const tessereSport = (socio?.tessere ?? []).filter((t) => t.categoria === sport);
  const sportScelte = tipo === "rata_corso" ? SPORT_CORSI : [...CATEGORIE_SOCI];
  const piuRate = periodicita !== "unica" && rate > 1;

  const salva = async () => {
    if (!socio) return toast.error("Scegli il socio");
    if (!(Number(importo.replace(",", ".")) > 0)) return toast.error("Indica l'importo");
    setInvio(true);
    try {
      const ids = await registraPagamento({
        socio_id: socio.socio_id,
        tipo,
        sport,
        tessera_id: tesseraId || null,
        periodicita,
        periodo_inizio: inizio,
        periodo_fine: fine,
        scadenza,
        importo_eur: Number(importo.replace(",", ".")).toFixed(2),
        note: note.trim() || null,
        rate: piuRate ? rate : 1,
        pagato: giaPagato && !piuRate ? { metodo, pagato_il: pagatoIl } : null,
      });
      toast.success(ids.length === 1 ? "Pagamento registrato" : `${ids.length} rate registrate`);
      onFatto();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Registrazione non riuscita");
    } finally {
      setInvio(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-5">
      <h2 className="text-lg font-semibold text-gray-900">Registra un pagamento</h2>

      {socio ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm">
          <span className="font-medium text-gray-900">{socio.cognome} {socio.nome}</span>
          <span className="font-mono text-xs text-gray-500">{socio.codice_fiscale}</span>
          <button type="button" onClick={() => { setSocio(null); setCerca(""); setTesseraId(""); }}
            className="text-sm text-blue-700 hover:underline">
            Cambia
          </button>
        </div>
      ) : (
        <div className="relative max-w-md">
          <label className={etichetta}>
            Socio
            <input type="search" value={cerca} onChange={(e) => setCerca(e.target.value)}
              placeholder="Cerca per nome, cognome, email o CF" className={input} />
          </label>
          {trovati.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
              {trovati.map((s) => (
                <li key={s.socio_id}>
                  <button type="button" onClick={() => scegliSocio(s.socio_id)}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50">
                    {s.cognome} {s.nome} <span className="font-mono text-xs text-gray-500">{s.codice_fiscale}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={etichetta}>
          Tipo
          <select value={tipo} onChange={(e) => cambiaTipo(e.target.value as TipoPagamento)} className={input}>
            {(Object.keys(ETICHETTE_TIPO) as TipoPagamento[]).map((t) => <option key={t} value={t}>{ETICHETTE_TIPO[t]}</option>)}
          </select>
        </label>
        <label className={etichetta}>
          Sport
          <select value={sport} onChange={(e) => { setSport(e.target.value); setTesseraId(""); }} className={input}>
            {sportScelte.map((c) => <option key={c} value={c}>{ETICHETTE_CATEGORIA[c]}</option>)}
          </select>
        </label>
        {tipo === "quota_tessera" && (
          <label className={etichetta}>
            Tessera (facoltativa)
            <select value={tesseraId} onChange={(e) => setTesseraId(e.target.value)} className={input} disabled={!socio}>
              <option value="">—</option>
              {tessereSport.map((t) => (
                <option key={t.tessera_id} value={t.tessera_id}>{t.numero_tessera} · {t.anno_sportivo ?? ""}</option>
              ))}
            </select>
          </label>
        )}
        <label className={etichetta}>
          Periodicità
          <select value={periodicita}
            onChange={(e) => { const p = e.target.value as Periodicita; setPeriodicita(p); cambiaInizio(inizio, p); }}
            className={input}>
            {PERIODICITA.map((p) => <option key={p} value={p}>{ETICHETTE_PERIODICITA[p]}</option>)}
          </select>
        </label>
        <label className={etichetta}>
          Periodo dal
          <input type="date" value={inizio} onChange={(e) => cambiaInizio(e.target.value)} className={input} />
        </label>
        <label className={etichetta}>
          al
          <input type="date" value={fine} onChange={(e) => setFine(e.target.value)} className={input} />
        </label>
        <label className={etichetta}>
          Scadenza
          <input type="date" value={scadenza} onChange={(e) => setScadenza(e.target.value)} className={input} />
        </label>
        <label className={etichetta}>
          Importo (€)
          <input inputMode="decimal" value={importo} onChange={(e) => setImporto(e.target.value)} placeholder="es. 40" className={input} />
        </label>
        {periodicita !== "unica" && (
          <label className={etichetta}>
            Numero di rate
            <input type="number" min={1} max={12} value={rate}
              onChange={(e) => setRate(Math.min(12, Math.max(1, Number(e.target.value) || 1)))} className={input} />
          </label>
        )}
      </div>
      {piuRate && (
        <p className="text-xs text-gray-600">
          Verranno create {rate} rate {ETICHETTE_PERIODICITA[periodicita].toLowerCase()}, ognuna con periodo e scadenza
          spostati di un periodo. I pagamenti si segnano poi uno alla volta.
        </p>
      )}

      {!piuRate && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-gray-800">
            <input type="checkbox" checked={giaPagato} onChange={(e) => setGiaPagato(e.target.checked)} />
            Già pagato
          </label>
          {giaPagato && (
            <>
              <label className={etichetta}>
                Metodo
                <select value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPagamento)} className={input}>
                  {METODI.map((m) => <option key={m} value={m}>{ETICHETTE_METODO[m]}</option>)}
                </select>
              </label>
              <label className={etichetta}>
                Pagato il
                <input type="date" value={pagatoIl} onChange={(e) => setPagatoIl(e.target.value)} className={input} />
              </label>
            </>
          )}
        </div>
      )}

      <label className={etichetta}>
        Note (facoltative)
        <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)}
          placeholder="es. numero della ricevuta. Niente dati sulla salute." className={input} />
      </label>

      <button type="button" onClick={salva} disabled={invio || !socio} className={btnPrimario}>
        {invio ? "Registrazione…" : piuRate ? `Registra ${rate} rate` : "Registra"}
      </button>
    </div>
  );
}

// ─── Modifica / incasso ──────────────────────────────────────────────────────

function ModificaPagamentoModale({
  riga, incasso, onChiudi, onFatto,
}: { riga: PagamentoRiga; incasso: boolean; onChiudi: () => void; onFatto: () => void }) {
  const statoIniziale = riga.stato === "in_ritardo" ? "da_pagare" : riga.stato;
  const [stato, setStato] = useState<"da_pagare" | "pagato" | "annullato">(incasso ? "pagato" : statoIniziale);
  const [metodo, setMetodo] = useState<MetodoPagamento>((riga.metodo as MetodoPagamento) || "contanti");
  const [pagatoIl, setPagatoIl] = useState(riga.pagato_il ?? oggiIso());
  const [importo, setImporto] = useState(String(Number(riga.importo_eur)));
  const [inizio, setInizio] = useState(riga.periodo_inizio);
  const [fine, setFine] = useState(riga.periodo_fine);
  const [scadenza, setScadenza] = useState(riga.scadenza);
  const [note, setNote] = useState(riga.note ?? "");
  const [invio, setInvio] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onChiudi();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onChiudi]);

  const salva = async () => {
    const valore = Number(importo.replace(",", "."));
    if (!(valore > 0)) return toast.error("Indica l'importo");
    setInvio(true);
    try {
      await modificaPagamento(riga.id, {
        stato,
        ...(stato === "pagato" ? { metodo, pagato_il: pagatoIl } : {}),
        ...(incasso
          ? {}
          : { importo_eur: valore.toFixed(2), periodo_inizio: inizio, periodo_fine: fine, scadenza, note: note.trim() || null }),
      });
      toast.success(stato === "pagato" ? "Pagamento segnato" : "Pagamento aggiornato");
      onFatto();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Salvataggio non riuscito");
    } finally {
      setInvio(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onChiudi}>
      <div role="dialog" aria-modal="true" aria-labelledby="titolo-pagamento"
        className="w-full max-w-lg space-y-4 rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div>
          <h2 id="titolo-pagamento" className="text-lg font-semibold text-gray-900">
            {incasso ? "Segna come pagato" : "Modifica pagamento"}
          </h2>
          <p className="text-sm text-gray-500">
            {riga.cognome} {riga.nome} · {ETICHETTE_TIPO[riga.tipo]} {ETICHETTE_CATEGORIA[riga.sport] ?? riga.sport} ·{" "}
            {data(riga.periodo_inizio)} – {data(riga.periodo_fine)} · {euro(riga.importo_eur)}
          </p>
        </div>

        {!incasso && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etichetta}>
              Stato
              <select value={stato} onChange={(e) => setStato(e.target.value as typeof stato)} className={input}>
                <option value="da_pagare">Da pagare</option>
                <option value="pagato">Pagato</option>
                <option value="annullato">Annullato</option>
              </select>
            </label>
            <label className={etichetta}>
              Importo (€)
              <input inputMode="decimal" value={importo} onChange={(e) => setImporto(e.target.value)} className={input} />
            </label>
            <label className={etichetta}>
              Periodo dal
              <input type="date" value={inizio} onChange={(e) => setInizio(e.target.value)} className={input} />
            </label>
            <label className={etichetta}>
              al
              <input type="date" value={fine} onChange={(e) => setFine(e.target.value)} className={input} />
            </label>
            <label className={etichetta}>
              Scadenza
              <input type="date" value={scadenza} onChange={(e) => setScadenza(e.target.value)} className={input} />
            </label>
          </div>
        )}

        {stato === "pagato" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etichetta}>
              Metodo di pagamento
              <select value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPagamento)} className={input}>
                {METODI.map((m) => <option key={m} value={m}>{ETICHETTE_METODO[m]}</option>)}
              </select>
            </label>
            <label className={etichetta}>
              Pagato il
              <input type="date" value={pagatoIl} onChange={(e) => setPagatoIl(e.target.value)} className={input} />
            </label>
          </div>
        )}

        {!incasso && (
          <label className={etichetta}>
            Note
            <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={input} />
          </label>
        )}
        {!incasso && stato === "annullato" && (
          <p className="text-xs text-gray-500">Annullato resta nel registro e si può rimettere «da pagare».</p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onChiudi} className={btnSecondario}>Chiudi</button>
          <button type="button" onClick={salva} disabled={invio} className={btnPrimario}>
            {invio ? "Salvataggio…" : "Salva"}
          </button>
        </div>
      </div>
    </div>
  );
}
