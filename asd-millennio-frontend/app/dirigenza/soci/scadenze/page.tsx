"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { clsx } from "clsx";
import {
  CATEGORIE_SOCI,
  ETICHETTE_CATEGORIA as CAT_LABEL,
  fetchScadenzeSoci,
  type ScadenzaVoce,
  type ScadenzeSociPagina,
  type StatoScadenza,
} from "@/lib/api/tesseramento";
import { AnagraficaSocio } from "@/components/soci/AnagraficaSocio";
import { FiltroSport, SchedeSoci } from "@/components/dirigenza/SchedeSoci";

const LIMIT = 50;

const BADGE: Record<StatoScadenza, { label: string; classi: string }> = {
  scaduta: { label: "Scaduta", classi: "bg-red-100 text-red-800" },
  in_scadenza: { label: "Entro 30 giorni", classi: "bg-amber-100 text-amber-800" },
  mancante: { label: "Non caricato", classi: "bg-gray-200 text-gray-700" },
  da_pagare: { label: "Quota da pagare", classi: "bg-orange-100 text-orange-800" },
  ok: { label: "In regola", classi: "bg-emerald-100 text-emerald-800" },
};

const STATO_TESSERA: Record<string, string> = {
  attiva: "attiva",
  in_attesa_pagamento: "in attesa di pagamento",
  scaduta: "scaduta",
};

function formattaData(iso: string) {
  const [a, m, g] = iso.split("-");
  return `${g}/${m}/${a}`;
}

function Voce({ voce, mancante = "Non caricato" }: { voce: ScadenzaVoce; mancante?: string }) {
  if (!voce.stato) return <span className="text-gray-300">—</span>;
  const badge = BADGE[voce.stato];
  return (
    <div className="space-y-1">
      {voce.data && <p className="font-medium tabular-nums text-gray-900">{formattaData(voce.data)}</p>}
      {voce.dettaglio && <p className="text-xs text-gray-500">{voce.dettaglio}</p>}
      {voce.stato !== "ok" || !voce.data ? (
        <span className={clsx("inline-block rounded-full px-2 py-0.5 text-xs font-medium", badge.classi)}>
          {voce.stato === "mancante" ? mancante : voce.stato === "ok" ? "In regola" : badge.label}
        </span>
      ) : null}
    </div>
  );
}

export default function ScadenzeSociPage() {
  const [q, setQ] = useState("");
  const [cerca, setCerca] = useState("");
  const [sport, setSport] = useState<string | null>(null);
  const [soloDaSistemare, setSoloDaSistemare] = useState(false);
  const [page, setPage] = useState(1);
  const [dati, setDati] = useState<ScadenzeSociPagina | null>(null);
  const [loading, setLoading] = useState(true);
  const [aperto, setAperto] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCerca(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const carica = useCallback(() => {
    setLoading(true);
    fetchScadenzeSoci({ q: cerca, sport, soloDaSistemare, page, limit: LIMIT })
      .then(setDati)
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Impossibile caricare le scadenze"))
      .finally(() => setLoading(false));
  }, [cerca, sport, soloDaSistemare, page]);

  useEffect(carica, [carica]);

  const chiudi = useCallback(() => setAperto(null), []);
  const pagine = dati ? Math.max(1, Math.ceil(dati.total / LIMIT)) : 1;
  const conteggi = dati ? (soloDaSistemare ? dati.da_sistemare_per_sport : dati.tessere_per_sport) : {};
  const totale = Object.values(conteggi).reduce((a, b) => a + b, 0);
  // La colonna della tessera esterna serve solo se in elenco c'è la community
  const conCommunity = sport === "community" || (!sport && (dati?.tessere_per_sport.community ?? 0) > 0);
  const colonne = conCommunity ? 6 : 5;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Soci</h1>
        <p className="mt-1 text-sm text-gray-500">
          Scadenze per sport: quota della tessera (vale fino al 30 giugno), certificato medico e, per la community,
          tessera dell&apos;altra ASD. In cima chi è da sistemare: scaduto, in scadenza entro 30 giorni, da pagare o
          senza certificato.
        </p>
      </div>

      <SchedeSoci />

      <FiltroSport
        valori={CATEGORIE_SOCI}
        scelto={sport}
        onScegli={(v) => {
          setSport(v);
          setPage(1);
        }}
        conteggi={conteggi}
        etichette={CAT_LABEL}
        totale={totale}
      />

      <div className="flex flex-wrap items-center gap-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca per nome, cognome, email o codice fiscale"
          aria-label="Cerca soci"
          className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <label className="inline-flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={soloDaSistemare}
            onChange={(e) => {
              setSoloDaSistemare(e.target.checked);
              setPage(1);
            }}
          />
          Solo da sistemare
        </label>
        {dati && <span className="text-sm text-gray-500">{dati.total} {dati.total === 1 ? "tessera" : "tessere"}</span>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Socio</th>
              <th className="px-4 py-3">Tessera</th>
              <th className="px-4 py-3">Quota / pagamento</th>
              <th className="px-4 py-3">Certificato medico</th>
              {conCommunity && <th className="px-4 py-3">Tessera altra ASD</th>}
              <th className="px-4 py-3"><span className="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && !dati ? (
              <tr><td colSpan={colonne} className="px-4 py-8 text-center text-gray-400">Caricamento…</td></tr>
            ) : !dati || dati.items.length === 0 ? (
              <tr>
                <td colSpan={colonne} className="px-4 py-8 text-center text-gray-400">
                  {soloDaSistemare ? "Nessuna scadenza da sistemare." : "Nessuna tessera."}
                </td>
              </tr>
            ) : (
              dati.items.map((r) => (
                <tr key={r.tessera_id} className={clsx("align-top", r.da_sistemare ? "bg-amber-50/40" : "")}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                    {r.cognome} {r.nome}
                    {r.is_minor && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">minore</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="text-gray-900">{CAT_LABEL[r.categoria] ?? r.categoria}</p>
                    <p className="font-mono text-xs text-gray-500">{r.numero_tessera}</p>
                    <p className="text-xs text-gray-500">
                      {r.anno_sportivo ?? ""} · {STATO_TESSERA[r.stato_tessera] ?? r.stato_tessera}
                    </p>
                  </td>
                  <td className="px-4 py-3"><Voce voce={r.quota} /></td>
                  <td className="px-4 py-3"><Voce voce={r.certificato} /></td>
                  {conCommunity && (
                    <td className="px-4 py-3"><Voce voce={r.tessera_esterna} mancante="Non caricata" /></td>
                  )}
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setAperto(r.socio_id)}
                      className="text-sm font-medium text-blue-700 hover:underline">
                      Apri
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagine > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Precedenti</button>
          <span className="text-gray-500">Pagina {page} di {pagine}</span>
          <button type="button" disabled={page >= pagine} onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Successivi</button>
        </div>
      )}

      <p className="text-xs text-gray-500">
        Il certificato medico e le date si correggono da Tesseramenti → «Modifica»; il socio lo carica da «Le mie
        tessere».
      </p>

      {aperto && <AnagraficaSocio socioId={aperto} onChiudi={chiudi} onCambiato={carica} />}
    </div>
  );
}
