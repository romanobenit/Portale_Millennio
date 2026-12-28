"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchVerifiche, confermaVerifica, rifiutaVerifica, scaricaDocumento,
  fetchTesserati, esitoTesseraEsterna,
  TesseramentoDaVerificare, Tesserato,
} from "@/lib/api/tesseramento";
import { TesseramentoInSede } from "@/components/soci/TesseramentoInSede";
import { ImportaTesserati } from "@/components/soci/ImportaTesserati";
import { GestioneTessera } from "@/components/soci/GestioneTessera";
import toast from "react-hot-toast";

const CAT_LABEL: Record<string, string> = {
  volley: "Pallavolo", badminton: "Badminton", kung_fu: "Kung Fu", pickleball: "Pickleball", sostenitore: "Sostenitore",
  community: "Community",
};
const SPORT_FILTRO = ["volley", "badminton", "kung_fu", "pickleball"];

const DOC_LABEL: Record<string, string> = {
  identita: "Documento identità",
  tutela: "Prova tutela",
  certificato_medico: "Certificato medico",
  tessera_esterna: "Tessera altra ASD",
};

function formattaData(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("it-IT");
}

const STATO_TESSERA_LABEL: Record<string, { label: string; classes: string }> = {
  attiva: { label: "Attiva", classes: "bg-green-100 text-green-800" },
  bozza: { label: "Bozza", classes: "bg-gray-100 text-gray-600" },
  in_attesa_pagamento: { label: "In attesa pagamento", classes: "bg-yellow-100 text-yellow-800" },
  scaduta: { label: "Scaduta", classes: "bg-red-100 text-red-700" },
  sospesa: { label: "Sospesa", classes: "bg-orange-100 text-orange-800" },
};

type StatoCertificato = "mancante" | "non_agonistico" | "agonistico" | "scaduto";

function statoCertificato(t: Tesserato): StatoCertificato {
  if (!t.certificato_medico_tipo) return "mancante";
  const oggiISO = new Date().toISOString().slice(0, 10);
  if (t.certificato_medico_scadenza && t.certificato_medico_scadenza < oggiISO) return "scaduto";
  return t.certificato_medico_tipo;
}

const CERTIFICATO_BADGE: Record<StatoCertificato, { label: string; classes: string }> = {
  mancante: { label: "Mancante", classes: "bg-gray-100 text-gray-600" },
  non_agonistico: { label: "Non agonistico", classes: "bg-blue-100 text-blue-800" },
  agonistico: { label: "Agonistico", classes: "bg-purple-100 text-purple-800" },
  scaduto: { label: "Scaduto", classes: "bg-red-100 text-red-700" },
};

export default function VerificheTesseramentiPage() {
  const [items, setItems] = useState<TesseramentoDaVerificare[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [tesserati, setTesserati] = useState<Tesserato[]>([]);
  const [loadingTesserati, setLoadingTesserati] = useState(true);
  const [filtroStatoTessera, setFiltroStatoTessera] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroCertificato, setFiltroCertificato] = useState<"" | StatoCertificato>("");
  const [mostraInSede, setMostraInSede] = useState(false);
  const [mostraImport, setMostraImport] = useState(false);
  const [gestita, setGestita] = useState<string | null>(null);   // tessera aperta in modifica
  const chiudiGestione = useCallback(() => setGestita(null), []);

  const carica = async () => {
    try { setItems(await fetchVerifiche()); }
    catch { toast.error("Impossibile caricare la coda verifiche."); }
    finally { setLoading(false); }
  };

  const caricaTesserati = async () => {
    setLoadingTesserati(true);
    try {
      setTesserati(await fetchTesserati({
        stato: filtroStatoTessera || undefined,
        categoria: filtroCategoria || undefined,
      }));
    } catch {
      toast.error("Impossibile caricare l'elenco tesserati.");
    } finally {
      setLoadingTesserati(false);
    }
  };

  useEffect(() => { carica(); }, []);
  useEffect(() => { caricaTesserati(); }, [filtroStatoTessera, filtroCategoria]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filtro certificato: applicato lato client (nessun endpoint dedicato — il
  // roster non è mai abbastanza grande da giustificarlo lato server).
  const tesseratiFiltrati = useMemo(() => {
    if (!filtroCertificato) return tesserati;
    return tesserati.filter((t) => statoCertificato(t) === filtroCertificato);
  }, [tesserati, filtroCertificato]);

  const azione = async (it: TesseramentoDaVerificare, tipo: "conferma" | "rifiuta") => {
    const rinnovo = it.tipo === "rinnovo_tessera_esterna";
    const avviso = rinnovo
      ? "Rifiutare la tessera esterna? La persona non potrà prenotare gli eventi finché non ne carica una valida."
      : "Rifiutare il tesseramento? La quota diventerà erogazione liberale (non rimborsata).";
    if (tipo === "rifiuta" && !confirm(avviso)) return;
    const id = rinnovo ? it.tessera_esterna!.id : it.tessera_id;
    setBusy(id);
    try {
      if (rinnovo) await esitoTesseraEsterna(id, tipo);
      else if (tipo === "conferma") await confermaVerifica(id);
      else await rifiutaVerifica(id);
      toast.success(tipo === "conferma" ? "Confermato." : "Rifiutato.");
      await Promise.all([carica(), caricaTesserati()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Errore");
    } finally { setBusy(null); }
  };

  if (loading) return <div className="text-sm text-gray-500 py-8">Caricamento…</div>;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="text-xl font-bold text-gray-900">Tesseramenti</h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMostraImport((v) => !v)}
            className="whitespace-nowrap rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            {mostraImport ? "Chiudi importazione" : "Importa da file"}
          </button>
          <button
            onClick={() => setMostraInSede((v) => !v)}
            className="whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            {mostraInSede ? "Chiudi" : "+ Tessera in sede"}
          </button>
        </div>
      </div>
      {mostraImport && (
        <div className="mb-8">
          <ImportaTesserati onFatto={caricaTesserati} />
        </div>
      )}
      {mostraInSede && (
        <div className="mb-8">
          <TesseramentoInSede onFatto={caricaTesserati} />
        </div>
      )}

      <h2 className="text-lg font-bold text-gray-900 mb-1">Verifiche tesseramenti online</h2>
      <p className="text-gray-500 text-sm mb-6">
        Tesseramenti attivi in via provvisoria da confermare. Verifica che il codice fiscale
        corrisponda al documento d&apos;identità (e la tutela, per i minori). Non confermati entro 30 giorni →
        conferma automatica.
      </p>

      {items.length === 0 ? (
        <p className="text-gray-500 text-sm">Nessun tesseramento in attesa di verifica.</p>
      ) : (
        <div className="space-y-4">
          {items.map((it) => {
            const idAzione = it.tipo === "rinnovo_tessera_esterna" ? it.tessera_esterna!.id : it.tessera_id;
            return (
            <div key={`${it.tipo}-${idAzione}`} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-sm font-semibold text-gray-800">{it.numero_tessera}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{CAT_LABEL[it.categoria] ?? it.categoria}</span>
                    {it.socio.is_minor && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Minore</span>}
                    {it.tipo === "rinnovo_tessera_esterna" && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">Tessera esterna aggiornata</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-900 font-medium">{it.socio.nome} {it.socio.cognome}</p>
                  <p className="text-xs text-gray-500 font-mono">CF {it.socio.codice_fiscale}</p>
                  {it.tutore && <p className="text-xs text-gray-500">Tutore: {it.tutore.nome} {it.tutore.cognome}</p>}
                  {it.importo_eur != null && <p className="text-xs text-gray-500 mt-1">Quota versata: € {it.importo_eur.toFixed(2)}</p>}
                  {it.tessera_esterna && (
                    <div className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700">
                      <p className="font-medium text-gray-900">Tessera di un&apos;altra ASD</p>
                      <p>{it.tessera_esterna.ente}</p>
                      <p>
                        {it.tessera_esterna.asd_nome}
                        {it.tessera_esterna.asd_codice && ` (cod. ${it.tessera_esterna.asd_codice})`}
                      </p>
                      <p>
                        N. {it.tessera_esterna.numero_tessera} · {it.tessera_esterna.disciplina} · scade il{" "}
                        {formattaData(it.tessera_esterna.data_scadenza)}
                      </p>
                    </div>
                  )}
                </div>
                <div className="text-right">
                  {it.verifica_scadenza && (
                    <p className="text-xs text-gray-400 mb-2">Scade il {new Date(it.verifica_scadenza).toLocaleDateString("it-IT")}</p>
                  )}
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => azione(it, "rifiuta")} disabled={busy === idAzione}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">Rifiuta</button>
                    <button onClick={() => azione(it, "conferma")} disabled={busy === idAzione}
                      className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">Conferma</button>
                  </div>
                </div>
              </div>
              <div className="mt-3 border-t border-gray-100 pt-3 flex flex-wrap gap-3">
                {it.documenti.length === 0 && <span className="text-xs text-red-500">Nessun documento caricato</span>}
                {it.documenti.map((d) => (
                  <button key={d.id} onClick={() => scaricaDocumento(d.id)}
                    className="text-xs text-blue-700 hover:underline inline-flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                    {DOC_LABEL[d.tipo] ?? d.tipo}
                  </button>
                ))}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* ── Tutti i tesserati ─────────────────────────────────────────────── */}
      <div className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Tutti i tesserati</h2>
            <p className="text-gray-500 text-sm mt-1">Elenco completo delle tessere, di ogni stato e anno.</p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Stato tessera</label>
              <select
                value={filtroStatoTessera}
                onChange={(e) => setFiltroStatoTessera(e.target.value)}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
              >
                <option value="">Tutti</option>
                <option value="attiva">Attiva</option>
                <option value="in_attesa_pagamento">In attesa pagamento</option>
                <option value="scaduta">Scaduta</option>
                <option value="sospesa">Sospesa</option>
                <option value="bozza">Bozza</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Sport</label>
              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
              >
                <option value="">Tutte</option>
                {/* Solo gli sport: community e sostenitore restano nell'elenco con la loro etichetta */}
                {SPORT_FILTRO.map((v) => (
                  <option key={v} value={v}>{CAT_LABEL[v]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Certificato medico</label>
              <select
                value={filtroCertificato}
                onChange={(e) => setFiltroCertificato(e.target.value as "" | StatoCertificato)}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
              >
                <option value="">Tutti</option>
                <option value="mancante">Mancante</option>
                <option value="non_agonistico">Non agonistico</option>
                <option value="agonistico">Agonistico</option>
                <option value="scaduto">Scaduto</option>
              </select>
            </div>
          </div>
        </div>

        {loadingTesserati ? (
          <div className="flex items-center gap-2 text-gray-500 text-sm py-8">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            Caricamento…
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3">Tessera</th>
                  <th className="px-4 py-3">Socio</th>
                  <th className="px-4 py-3">Sport</th>
                  <th className="px-4 py-3">Anno sportivo</th>
                  <th className="px-4 py-3">Scadenza</th>
                  <th className="px-4 py-3">Stato</th>
                  <th className="px-4 py-3">Certificato medico</th>
                  <th className="px-4 py-3"><span className="sr-only">Azioni</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tesseratiFiltrati.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                      Nessun tesserato trovato
                    </td>
                  </tr>
                )}
                {tesseratiFiltrati.map((t) => {
                  const badge = STATO_TESSERA_LABEL[t.stato] ?? { label: t.stato, classes: "bg-gray-100 text-gray-700" };
                  const certBadge = CERTIFICATO_BADGE[statoCertificato(t)];
                  return (
                    <tr key={t.tessera_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-800">{t.numero_tessera}</td>
                      <td className="px-4 py-3">
                        <span className="text-gray-900 font-medium">{t.socio.nome} {t.socio.cognome}</span>
                        {t.socio.is_minor && (
                          <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">Minore</span>
                        )}
                        {t.tutore && (
                          <p className="text-xs text-gray-500">Tutore: {t.tutore.nome} {t.tutore.cognome}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{CAT_LABEL[t.categoria] ?? t.categoria}</td>
                      <td className="px-4 py-3 text-gray-600">{t.anno_sportivo ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {t.categoria === "community"
                          ? t.tessera_esterna_scadenza
                            ? `campi fino al ${formattaData(t.tessera_esterna_scadenza)}`
                            : "—"
                          : t.data_scadenza ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badge.classes}`}>
                          {badge.label}
                        </span>
                        {t.verifica_stato === "in_verifica" && (
                          <span className="ml-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-800">
                            In verifica
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${certBadge.classes}`}>
                          {certBadge.label}
                        </span>
                        {t.certificato_medico_scadenza && (
                          <p className="text-xs text-gray-500 mt-0.5">{t.certificato_medico_scadenza}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setGestita(t.tessera_id)}
                          className="text-sm font-medium text-blue-700 hover:underline">
                          Modifica
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {gestita && <GestioneTessera tesseraId={gestita} onChiudi={chiudiGestione} onCambiato={caricaTesserati} />}
    </div>
  );
}
