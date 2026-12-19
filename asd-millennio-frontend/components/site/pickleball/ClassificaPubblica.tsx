"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { fetchClassificaPubblica, type Formato, type RigaClassificaPubblica } from "@/lib/api/pickleball";

const FORMATI: { valore: Formato; etichetta: string }[] = [
  { valore: "doppio", etichetta: "Doppio" },
  { valore: "singolo", etichetta: "Singolo" },
];

/** Hook condiviso: classifica pubblica di un formato, ricaricata quando cambia il formato. */
export function useClassificaPubblica(formato: Formato, limit: number) {
  const [righe, setRighe] = useState<RigaClassificaPubblica[] | null>(null);
  const [errore, setErrore] = useState(false);
  useEffect(() => {
    let attivo = true;
    setRighe(null);
    setErrore(false);
    fetchClassificaPubblica(formato, limit)
      .then((r) => attivo && setRighe(r))
      .catch(() => attivo && setErrore(true));
    return () => {
      attivo = false;
    };
  }, [formato, limit]);
  return { righe, errore };
}

export function SceltaFormato({ formato, onChange }: { formato: Formato; onChange: (f: Formato) => void }) {
  return (
    <div role="tablist" aria-label="Formato" className="inline-flex rounded-lg bg-slate-100 p-1">
      {FORMATI.map((f) => (
        <button
          key={f.valore}
          type="button"
          role="tab"
          aria-selected={formato === f.valore}
          onClick={() => onChange(f.valore)}
          className={clsx(
            "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors",
            formato === f.valore ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {f.etichetta}
        </button>
      ))}
    </div>
  );
}

/** Classifica completa per la pagina pubblica. */
export function ClassificaPubblica() {
  const [formato, setFormato] = useState<Formato>("doppio");
  const { righe, errore } = useClassificaPubblica(formato, 100);

  return (
    <div>
      <SceltaFormato formato={formato} onChange={setFormato} />

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        {righe === null && !errore && <div className="h-64 animate-pulse bg-slate-100" aria-label="Caricamento classifica" />}
        {(errore || (righe !== null && righe.length === 0)) && (
          <p className="p-8 text-center text-slate-600">
            {errore ? "Classifica non disponibile al momento." : "Nessun giocatore in classifica per ora."}
          </p>
        )}
        {righe && righe.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3 w-12">#</th>
                <th scope="col" className="px-4 py-3">Giocatore</th>
                <th scope="col" className="px-4 py-3 text-right">Punteggio</th>
                <th scope="col" className="hidden px-4 py-3 text-right sm:table-cell">Partite</th>
                <th scope="col" className="hidden px-4 py-3 text-right sm:table-cell">Vittorie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {righe.map((r) => (
                <tr key={r.posizione} className={r.posizione <= 3 ? "bg-accent-50/40" : undefined}>
                  <td className="px-4 py-3 font-semibold tabular-nums text-slate-500">{r.posizione}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                    {r.nome}
                    {r.ospite && (
                      <span className="ml-2 rounded bg-violet-50 px-1.5 py-0.5 text-xs font-normal text-violet-700" title="Giocatore non socio incontrato nei tornei">
                        ospite
                      </span>
                    )}
                    {r.provvisorio && (
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-normal text-slate-500" title="Meno di 10 partite giocate">
                        provvisorio
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-brand-700">{Math.round(r.rating)}</td>
                  <td className="hidden px-4 py-3 text-right tabular-nums text-slate-600 sm:table-cell">{r.partite}</td>
                  <td className="hidden px-4 py-3 text-right tabular-nums text-slate-600 sm:table-cell">{r.vittorie}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
