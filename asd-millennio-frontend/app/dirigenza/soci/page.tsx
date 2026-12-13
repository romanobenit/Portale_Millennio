"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { fetchAnagraficaSoci, type SocioAnagraficaPagina } from "@/lib/api/tesseramento";
import { AnagraficaSocio } from "@/components/soci/AnagraficaSocio";

const CAT_LABEL: Record<string, string> = {
  volley: "Pallavolo", badminton: "Badminton", kung_fu: "Kung Fu", pickleball: "Pickleball",
  sostenitore: "Sostenitore", community: "Community",
};
const LIMIT = 25;

export default function AnagraficaSociPage() {
  const [q, setQ] = useState("");
  const [cerca, setCerca] = useState("");
  const [page, setPage] = useState(1);
  const [dati, setDati] = useState<SocioAnagraficaPagina | null>(null);
  const [loading, setLoading] = useState(true);
  const [aperto, setAperto] = useState<string | null>(null);

  // La ricerca parte quando si smette di scrivere.
  useEffect(() => {
    const t = setTimeout(() => {
      setCerca(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const carica = useCallback(() => {
    setLoading(true);
    fetchAnagraficaSoci(cerca, page, LIMIT)
      .then(setDati)
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Impossibile caricare i soci"))
      .finally(() => setLoading(false));
  }, [cerca, page]);

  useEffect(carica, [carica]);

  const chiudi = useCallback(() => setAperto(null), []);
  const pagine = dati ? Math.max(1, Math.ceil(dati.total / LIMIT)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Anagrafica soci</h1>
        <p className="mt-1 text-sm text-gray-500">
          Tutti i soci registrati, anche senza tessera. Correggi nome, cognome, codice fiscale e recapiti.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca per nome, cognome, email o codice fiscale"
          aria-label="Cerca soci"
          className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        {dati && <span className="text-sm text-gray-500">{dati.total} {dati.total === 1 ? "socio" : "soci"}</span>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Socio</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Codice fiscale</th>
              <th className="px-4 py-3">Tessere attive</th>
              <th className="px-4 py-3"><span className="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && !dati ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Caricamento…</td></tr>
            ) : !dati || dati.items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Nessun socio trovato.</td></tr>
            ) : (
              dati.items.map((s) => (
                <tr key={s.socio_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {s.cognome} {s.nome}
                    {s.is_minor && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">minore</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{s.email ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">{s.codice_fiscale}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {s.tessere_attive.length
                      ? s.tessere_attive.map((c) => CAT_LABEL[c] ?? c).join(", ")
                      : <span className="text-gray-400">{s.tessere ? "nessuna attiva" : "nessuna tessera"}</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setAperto(s.socio_id)}
                      className="text-sm font-medium text-blue-700 hover:underline">
                      Modifica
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

      {aperto && <AnagraficaSocio socioId={aperto} onChiudi={chiudi} onCambiato={carica} />}
    </div>
  );
}
