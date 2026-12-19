"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  fetchAnagraficaSocio,
  modificaAnagraficaSocio,
  type ModificaAnagrafica,
  type SocioAnagraficaDettaglio,
} from "@/lib/api/tesseramento";

const CAT_LABEL: Record<string, string> = {
  volley: "Pallavolo", badminton: "Badminton", kung_fu: "Kung Fu", pickleball: "Pickleball",
  sostenitore: "Sostenitore", community: "Community",
};

const input = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-500";
const label = "block text-xs font-medium text-gray-600";

interface Form {
  nome: string;
  cognome: string;
  codice_fiscale: string;
  data_nascita: string;
  telefono: string;
  indirizzo: string;
}

function formDa(d: SocioAnagraficaDettaglio): Form {
  return {
    nome: d.nome,
    cognome: d.cognome,
    codice_fiscale: d.codice_fiscale,
    data_nascita: d.data_nascita,
    telefono: d.telefono ?? "",
    indirizzo: d.indirizzo ?? "",
  };
}

/** "fabio  de luca" → "Fabio De Luca", "d'angelo" → "D'Angelo". */
export function inizialiMaiuscole(testo: string): string {
  return testo
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, lettera: string) => sep + lettera.toUpperCase());
}

/** Solo i campi cambiati, così il server tocca solo quelli. */
function modifiche(d: SocioAnagraficaDettaglio, f: Form): ModificaAnagrafica {
  const prima = formDa(d);
  // Confronto col valore salvato così com'è: anche togliere solo spazi in più è una modifica
  // (nomi: spazi doppi e ai lati, come li ripulisce il server).
  const pulito = (k: keyof Form) => (k === "nome" || k === "cognome" ? f[k].trim().replace(/\s+/g, " ") : f[k].trim());
  const cambiato = (k: keyof Form) => pulito(k) !== prima[k];
  const m: ModificaAnagrafica = {};
  if (cambiato("nome")) m.nome = f.nome;
  if (cambiato("cognome")) m.cognome = f.cognome;
  if (cambiato("codice_fiscale")) m.codice_fiscale = f.codice_fiscale.trim().toUpperCase();
  if (cambiato("data_nascita")) m.data_nascita = f.data_nascita;
  if (cambiato("telefono")) m.telefono = f.telefono.trim() || null;
  if (cambiato("indirizzo")) m.indirizzo = f.indirizzo.trim() || null;
  return m;
}

/** Finestra della dirigenza per correggere l'anagrafica di un socio, anche senza tessere. */
export function AnagraficaSocio({
  socioId, onChiudi, onCambiato,
}: { socioId: string; onChiudi: () => void; onCambiato: () => void }) {
  const [d, setD] = useState<SocioAnagraficaDettaglio | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [invio, setInvio] = useState(false);

  useEffect(() => {
    fetchAnagraficaSocio(socioId)
      .then((det) => {
        setD(det);
        setF(formDa(det));
      })
      .catch((e: unknown) => {
        toast.error(e instanceof Error ? e.message : "Socio non trovato");
        onChiudi();
      });
  }, [socioId, onChiudi]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onChiudi();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onChiudi]);

  const set = (k: keyof Form, v: string) => setF((prev) => (prev ? { ...prev, [k]: v } : prev));

  const diff = d && f ? modifiche(d, f) : {};
  const nienteDaSalvare = Object.keys(diff).length === 0;
  const nomeDaSistemare = f !== null &&
    (inizialiMaiuscole(f.nome) !== f.nome || inizialiMaiuscole(f.cognome) !== f.cognome);

  const salva = async () => {
    if (!d || nienteDaSalvare) return;
    setInvio(true);
    try {
      const res = await modificaAnagraficaSocio(d.socio_id, diff);
      setD(res);
      setF(formDa(res));
      toast.success("Anagrafica aggiornata");
      onCambiato();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Salvataggio non riuscito");
    } finally {
      setInvio(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8"
      role="dialog" aria-modal="true" aria-labelledby="titolo-anagrafica-socio" onClick={onChiudi}>
      <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        {!d || !f ? (
          <p className="text-sm text-gray-500">Caricamento…</p>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="titolo-anagrafica-socio" className="text-lg font-semibold text-gray-900">
                  {d.nome} {d.cognome}
                </h2>
                <p className="text-sm text-gray-500">
                  {d.is_minor
                    ? `Minore${d.tutore ? ` · tutore: ${d.tutore}` : ""}`
                    : `${d.email ?? "—"}${d.account ? "" : " · senza accesso al sito"}`}
                  {" · in anagrafica dal "}{new Date(d.created_at).toLocaleDateString("it-IT")}
                </p>
              </div>
              <button type="button" onClick={onChiudi} className="text-sm text-gray-500 hover:text-gray-800">Chiudi</button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className={label}>Nome<input value={f.nome} onChange={(e) => set("nome", e.target.value)} className={input} /></label>
              <label className={label}>Cognome<input value={f.cognome} onChange={(e) => set("cognome", e.target.value)} className={input} /></label>
              <label className={label}>
                Codice fiscale
                <input value={f.codice_fiscale} maxLength={16}
                  onChange={(e) => set("codice_fiscale", e.target.value.toUpperCase())} className={`${input} font-mono`} />
              </label>
              <label className={label}>
                Data di nascita
                <input type="date" value={f.data_nascita} disabled={d.is_minor}
                  onChange={(e) => set("data_nascita", e.target.value)} className={input} />
              </label>
              <label className={label}>Telefono<input value={f.telefono} onChange={(e) => set("telefono", e.target.value)} className={input} /></label>
              <label className={label}>Indirizzo<input value={f.indirizzo} onChange={(e) => set("indirizzo", e.target.value)} className={input} /></label>
            </div>
            {nomeDaSistemare && (
              <button type="button"
                onClick={() => setF((prev) => prev && ({
                  ...prev, nome: inizialiMaiuscole(prev.nome), cognome: inizialiMaiuscole(prev.cognome),
                }))}
                className="mt-2 text-xs font-medium text-blue-700 hover:underline">
                Metti le iniziali maiuscole a nome e cognome
              </button>
            )}
            <p className="mt-1 text-xs text-gray-500">
              L&apos;email non si cambia da qui: è quella con cui il socio accede.
              {d.is_minor && " La data di nascita di un minore la corregge il tutore."}
            </p>

            <div className="mt-5 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <p className="font-medium text-gray-900">Tessere</p>
              {d.tessere.length === 0 ? (
                <p className="mt-1 text-gray-500">Nessuna tessera.</p>
              ) : (
                <ul className="mt-1 space-y-0.5">
                  {d.tessere.map((t) => (
                    <li key={t.tessera_id}>
                      <span className="font-mono text-xs">{t.numero_tessera}</span> · {CAT_LABEL[t.categoria] ?? t.categoria} ·{" "}
                      {t.anno_sportivo ?? "—"} · {t.stato.replaceAll("_", " ")}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1 text-xs text-gray-500">Le tessere si correggono da Tesseramenti → Modifica.</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" onClick={salva} disabled={invio || nienteDaSalvare}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
                {invio ? "Salvataggio…" : "Salva modifiche"}
              </button>
              <button type="button" onClick={onChiudi}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                Annulla
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
