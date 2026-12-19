"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { clsx } from "clsx";
import { ImmagineVoucher } from "@/components/voucher/ImmagineVoucher";
import { cercaSoci, type SocioRicerca } from "@/lib/api/eventi";
import { fetchOspiti, fetchTornei, type Ospite, type Torneo } from "@/lib/api/pickleball";
import {
  annullaVoucher,
  caricaImmagineVoucher,
  creaVoucher,
  ETICHETTA_STATO,
  fetchVoucherDirigenza,
  formattaScadenza,
  modificaVoucher,
  PREMIO_PREDEFINITO,
  rimuoviImmagineVoucher,
  ripristinaVoucher,
  usaVoucher,
  type StatoVoucher,
  type VoucherDirigenza,
} from "@/lib/api/voucher";

const card = "rounded-xl border border-gray-200 bg-white p-4 sm:p-5";
const input = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm";
const btnPrimario =
  "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors";
const btnSecondario =
  "rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";

const COLORE_STATO: Record<StatoVoucher, string> = {
  attivo: "bg-green-100 text-green-800",
  usato: "bg-gray-200 text-gray-700",
  annullato: "bg-red-100 text-red-700",
  scaduto: "bg-amber-100 text-amber-800",
};

function errore(e: unknown) {
  toast.error(e instanceof Error ? e.message : "Operazione non riuscita");
}

type Destinatario = { tipo: "socio" | "ospite"; id: string; nome: string };

/** Scelta del destinatario: socio (ricerca per nome/CF) oppure ospite dei tornei. */
function SceltaDestinatario({ valore, onChange }: { valore: Destinatario | null; onChange: (d: Destinatario | null) => void }) {
  const [tipo, setTipo] = useState<"socio" | "ospite">("socio");
  const [q, setQ] = useState("");
  const [soci, setSoci] = useState<SocioRicerca[]>([]);
  const [ospiti, setOspiti] = useState<Ospite[] | null>(null);

  useEffect(() => {
    if (tipo !== "socio" || q.trim().length < 2) {
      setSoci([]);
      return;
    }
    const t = setTimeout(() => cercaSoci(q.trim()).then(setSoci).catch(() => setSoci([])), 300);
    return () => clearTimeout(t);
  }, [q, tipo]);

  useEffect(() => {
    if (tipo === "ospite" && ospiti === null) fetchOspiti().then(setOspiti).catch(() => setOspiti([]));
  }, [tipo, ospiti]);

  if (valore) {
    return (
      <div className="mt-1 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm">
        <span className="font-medium text-blue-900">
          {valore.nome} {valore.tipo === "ospite" && <span className="text-xs font-normal text-violet-700">ospite</span>}
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-xs font-medium text-blue-700 hover:underline">
          Cambia
        </button>
      </div>
    );
  }

  const filtro = q.trim().toLowerCase();
  const ospitiFiltrati = (ospiti ?? []).filter((o) => `${o.nome} ${o.cognome}`.toLowerCase().includes(filtro)).slice(0, 8);

  return (
    <div className="mt-1 space-y-2">
      <div className="flex gap-2 text-xs">
        {(["socio", "ospite"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTipo(t); setQ(""); }}
            className={clsx("rounded-full px-3 py-1 font-medium", tipo === t ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-700")}
          >
            {t === "socio" ? "Socio" : "Ospite dei tornei"}
          </button>
        ))}
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={tipo === "socio" ? "Cerca per nome, cognome o codice fiscale" : "Filtra per nome"}
        className={input}
      />
      <ul className="max-h-48 divide-y divide-gray-100 overflow-auto rounded-lg border border-gray-100">
        {tipo === "socio"
          ? soci.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => onChange({ tipo: "socio", id: s.id, nome: `${s.nome} ${s.cognome}` })}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50">
                  {s.nome} {s.cognome}
                </button>
              </li>
            ))
          : ospitiFiltrati.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => onChange({ tipo: "ospite", id: o.id, nome: `${o.nome} ${o.cognome}` })}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50">
                  {o.nome} {o.cognome}{o.club ? <span className="text-xs text-gray-500"> · {o.club}</span> : null}
                </button>
              </li>
            ))}
      </ul>
    </div>
  );
}

function FormNuovoVoucher({ tornei, onCreato }: { tornei: Torneo[]; onCreato: () => void }) {
  const [titolo, setTitolo] = useState("Vincitore torneo a squadre");
  const [premio, setPremio] = useState(PREMIO_PREDEFINITO);
  const [torneoId, setTorneoId] = useState("");
  const [dest, setDest] = useState<Destinatario | null>(null);
  const [scadenza, setScadenza] = useState("");
  const [home, setHome] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  // Cambia a ogni voucher creato: rimonta il campo file, che altrimenti mostrerebbe ancora il file precedente.
  const [chiaveFile, setChiaveFile] = useState(0);
  const [invio, setInvio] = useState(false);

  const valido = titolo.trim().length >= 2 && premio.trim().length >= 2 && dest !== null && scadenza !== "";

  const salva = async () => {
    if (!dest) return;
    setInvio(true);
    try {
      const v = await creaVoucher({
        titolo: titolo.trim(),
        premio: premio.trim(),
        torneo_id: torneoId || null,
        socio_id: dest.tipo === "socio" ? dest.id : null,
        ospite_id: dest.tipo === "ospite" ? dest.id : null,
        valido_fino_a: scadenza,
        visibile_in_home: home,
        note: null,
      });
      if (file) {
        try {
          await caricaImmagineVoucher(v.id, file);
        } catch (e) {
          errore(e);
          toast("Voucher creato senza immagine: caricala dalla lista.");
        }
      }
      toast.success("Voucher assegnato");
      setDest(null);
      setFile(null);
      setChiaveFile((k) => k + 1);
      onCreato();
    } catch (e) {
      errore(e);
    } finally {
      setInvio(false);
    }
  };

  return (
    <div className={card}>
      <h2 className="text-base font-semibold text-gray-900">Assegna un voucher</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-gray-600">
          Titolo
          <input value={titolo} onChange={(e) => setTitolo(e.target.value)} maxLength={120} className={input} />
        </label>
        <label className="block text-xs font-medium text-gray-600">
          Premio
          <input value={premio} onChange={(e) => setPremio(e.target.value)} maxLength={200} className={input} />
        </label>
        <div className="block text-xs font-medium text-gray-600">
          Destinatario
          <SceltaDestinatario valore={dest} onChange={setDest} />
        </div>
        <div className="space-y-4">
          <label className="block text-xs font-medium text-gray-600">
            Torneo (facoltativo)
            <select value={torneoId} onChange={(e) => setTorneoId(e.target.value)} className={input}>
              <option value="">—</option>
              {tornei.map((t) => (
                <option key={t.id} value={t.id}>{t.nome} · {new Date(`${t.data}T00:00:00`).toLocaleDateString("it-IT")}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-gray-600">
            Valido fino al
            <input type="date" value={scadenza} onChange={(e) => setScadenza(e.target.value)} className={input} />
          </label>
          <label className="block text-xs font-medium text-gray-600">
            Grafica (facoltativa, JPG/PNG/WebP fino a 8 MB)
            <input key={chiaveFile} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={home} onChange={(e) => setHome(e.target.checked)} />
            Mostra nella home del sito finché è valido
          </label>
        </div>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        In home compaiono la grafica e il nome abbreviato (es. «Fabio G.»); mai i minorenni. Ai soci il voucher compare
        in «I miei voucher»; per gli ospiti passa nella loro area quando si iscrivono e li colleghi al socio.
      </p>
      <button type="button" onClick={salva} disabled={!valido || invio} className={clsx(btnPrimario, "mt-4")}>
        {invio ? "Salvataggio…" : "Assegna voucher"}
      </button>
    </div>
  );
}

function SchedaVoucher({ v, tornei, onAggiornato }: { v: VoucherDirigenza; tornei: Torneo[]; onAggiornato: (n: VoucherDirigenza) => void }) {
  const [modifica, setModifica] = useState(false);
  const [busy, setBusy] = useState(false);
  const [titolo, setTitolo] = useState(v.titolo);
  const [premio, setPremio] = useState(v.premio);
  const [scadenza, setScadenza] = useState(v.valido_fino_a);
  const [torneoId, setTorneoId] = useState(v.torneo_id ?? "");

  const esegui = async (fn: () => Promise<VoucherDirigenza>, ok: string) => {
    setBusy(true);
    try {
      onAggiornato(await fn());
      toast.success(ok);
    } catch (e) {
      errore(e);
    } finally {
      setBusy(false);
    }
  };

  const salvaModifica = () =>
    esegui(
      () =>
        modificaVoucher(v.id, {
          titolo: titolo.trim(),
          premio: premio.trim(),
          valido_fino_a: scadenza,
          ...(torneoId ? { torneo_id: torneoId } : { togli_torneo: true }),
        }),
      "Voucher aggiornato",
    ).then(() => setModifica(false));

  return (
    <div className={clsx(card, "flex flex-col gap-3 sm:flex-row")}>
      <div className="w-full shrink-0 sm:w-40">
        {v.immagine_url ? (
          <ImmagineVoucher url={v.immagine_url} alt={`Voucher: ${v.titolo}`} className="rounded-lg" />
        ) : (
          <div className="flex h-28 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">Nessuna grafica</div>
        )}
        <label className="mt-2 block cursor-pointer text-center text-xs font-medium text-blue-700 hover:underline">
          {v.immagine_url ? "Sostituisci grafica" : "Carica grafica"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) esegui(() => caricaImmagineVoucher(v.id, f), "Grafica caricata");
              e.target.value = "";
            }} />
        </label>
        {v.immagine_url && (
          <button type="button" disabled={busy} onClick={() => esegui(() => rimuoviImmagineVoucher(v.id), "Grafica rimossa")}
            className="mt-1 block w-full text-center text-xs text-gray-500 hover:underline">
            Rimuovi grafica
          </button>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={clsx("rounded-full px-2 py-0.5 text-xs font-semibold", COLORE_STATO[v.stato])}>
            {ETICHETTA_STATO[v.stato]}{v.stato === "usato" && v.usato_per ? ` · ${v.usato_per}` : ""}
          </span>
          {v.visibile_in_home && (v.stato === "attivo" || v.stato === "usato") && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">in home</span>
          )}
        </div>

        {modifica ? (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input value={titolo} onChange={(e) => setTitolo(e.target.value)} className={input} aria-label="Titolo" />
            <input value={premio} onChange={(e) => setPremio(e.target.value)} className={input} aria-label="Premio" />
            <input type="date" value={scadenza} onChange={(e) => setScadenza(e.target.value)} className={input} aria-label="Valido fino al" />
            <select value={torneoId} onChange={(e) => setTorneoId(e.target.value)} className={input} aria-label="Torneo">
              <option value="">Nessun torneo</option>
              {tornei.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
            <div className="flex gap-2 sm:col-span-2">
              <button type="button" disabled={busy || !titolo.trim() || !premio.trim() || !scadenza} onClick={salvaModifica} className={btnPrimario}>
                Salva
              </button>
              <button type="button" onClick={() => setModifica(false)} className={btnSecondario}>Annulla modifica</button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 font-semibold text-gray-900">{v.titolo}</p>
            <p className="text-sm text-gray-700">{v.destinatario}</p>
            <p className="mt-1 text-xs text-gray-500">
              {v.premio}{v.torneo_nome ? ` · ${v.torneo_nome}` : ""} · valido fino al {formattaScadenza(v.valido_fino_a)}
            </p>
            {v.usato_at && (
              <p className="text-xs text-gray-500">Usato il {new Date(v.usato_at).toLocaleDateString("it-IT")}</p>
            )}
          </>
        )}

        {!modifica && (
          <div className="mt-3 flex flex-wrap gap-2">
            {v.stato === "attivo" && (
              <>
                <button type="button" disabled={busy} onClick={() => esegui(() => usaVoucher(v.id, "ingresso"), "Segnato: usato per un ingresso")}
                  className={clsx(btnSecondario, "border-green-300 text-green-800")}>Usato: ingresso</button>
                <button type="button" disabled={busy} onClick={() => esegui(() => usaVoucher(v.id, "lezione"), "Segnato: usato per una lezione")}
                  className={clsx(btnSecondario, "border-green-300 text-green-800")}>Usato: lezione</button>
              </>
            )}
            {(v.stato === "usato" || v.stato === "annullato") && (
              <button type="button" disabled={busy} onClick={() => esegui(() => ripristinaVoucher(v.id), "Voucher di nuovo attivo")} className={btnSecondario}>
                Ripristina
              </button>
            )}
            <button type="button" disabled={busy}
              onClick={() => {
                setTitolo(v.titolo); setPremio(v.premio); setScadenza(v.valido_fino_a); setTorneoId(v.torneo_id ?? "");
                setModifica(true);
              }}
              className={btnSecondario}>Modifica</button>
            <button type="button" disabled={busy}
              onClick={() => esegui(() => modificaVoucher(v.id, { visibile_in_home: !v.visibile_in_home }),
                v.visibile_in_home ? "Tolto dalla home" : "Mostrato in home")}
              className={btnSecondario}>
              {v.visibile_in_home ? "Togli dalla home" : "Mostra in home"}
            </button>
            {(v.stato === "attivo" || v.stato === "scaduto") && (
              <button type="button" disabled={busy} onClick={() => esegui(() => annullaVoucher(v.id), "Voucher annullato")}
                className={clsx(btnSecondario, "text-red-700")}>Annulla voucher</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function VoucherDirigenzaPage() {
  const [voucher, setVoucher] = useState<VoucherDirigenza[] | null>(null);
  const [tornei, setTornei] = useState<Torneo[]>([]);
  const [filtro, setFiltro] = useState<"tutti" | StatoVoucher>("attivo");

  const carica = useCallback(() => {
    fetchVoucherDirigenza().then(setVoucher).catch((e) => { errore(e); setVoucher([]); });
  }, []);

  useEffect(() => {
    carica();
    fetchTornei().then(setTornei).catch(() => setTornei([]));
  }, [carica]);

  const visibili = useMemo(
    () => (voucher ?? []).filter((v) => filtro === "tutti" || v.stato === filtro),
    [voucher, filtro],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Voucher premio</h1>
        <p className="text-sm text-gray-600">
          Premi dei tornei (1 ingresso o 1 lezione): il socio li vede nella sua area, la home li mostra finché sono validi.
          Quando il premiato li usa, segnalo qui.
        </p>
      </div>

      <FormNuovoVoucher tornei={tornei} onCreato={carica} />

      <div className="flex flex-wrap gap-2 text-xs">
        {(["attivo", "scaduto", "usato", "annullato", "tutti"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFiltro(f)}
            className={clsx("rounded-full px-3 py-1 font-medium", filtro === f ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-700")}>
            {f === "tutti" ? "Tutti" : ETICHETTA_STATO[f]}
            {voucher && ` (${f === "tutti" ? voucher.length : voucher.filter((v) => v.stato === f).length})`}
          </button>
        ))}
      </div>

      {voucher === null ? (
        <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
      ) : visibili.length === 0 ? (
        <p className="text-sm text-gray-500">Nessun voucher in questa vista.</p>
      ) : (
        <div className="space-y-3">
          {visibili.map((v) => (
            <SchedaVoucher key={v.id} v={v} tornei={tornei}
              onAggiornato={(n) => setVoucher((lista) => (lista ?? []).map((x) => (x.id === n.id ? n : x)))} />
          ))}
        </div>
      )}
    </div>
  );
}
