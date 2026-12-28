"use client";

import { useCallback, useEffect, useState } from "react";
import { clsx } from "clsx";
import { SchedePickleball } from "@/components/pickleball/SchedePickleball";
import {
  ETICHETTA_FASE,
  fetchArchivioPartite,
  formattaData,
  formattaPunteggi,
  type ArchivioPartite,
  type FiltriArchivio,
  type GiocatoreArchivio,
  type PartitaArchivio,
} from "@/lib/api/pickleball";

const PER_PAGINA = 20;
const select = "rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm";

function Squadra({ giocatori, vincente }: { giocatori: GiocatoreArchivio[]; vincente: boolean }) {
  if (giocatori.length === 0) return <span>—</span>;
  return (
    <span className={clsx(vincente && "font-semibold text-gray-900")}>
      {giocatori.map((g, i) => (
        <span key={i}>
          {i > 0 && " / "}
          <span className={clsx(g.tu && "rounded bg-blue-50 px-1 text-blue-800")}>{g.nome}</span>
          {g.ospite && <span className="ml-1 rounded bg-purple-50 px-1 text-[10px] text-purple-700">ospite</span>}
        </span>
      ))}
    </span>
  );
}

function RigaArchivio({ p }: { p: PartitaArchivio }) {
  const a = p.giocatori.filter((g) => g.squadra === "a");
  const b = p.giocatori.filter((g) => g.squadra === "b");
  return (
    <li className="py-3">
      <p className="text-sm text-gray-700">
        <Squadra giocatori={a} vincente={p.vincitore === "a"} />
        <span className="mx-1.5 text-gray-400">vs</span>
        <Squadra giocatori={b} vincente={p.vincitore === "b"} />
      </p>
      <p className="mt-0.5 text-xs text-gray-500">
        {formattaData(p.data)} · {p.formato} · {formattaPunteggi(p)}
        {p.torneo ? ` · ${p.torneo}` : " · amichevole"}
        {p.categoria && ` · ${p.categoria}`}
        {p.fase && p.fase !== "girone" && ` · ${ETICHETTA_FASE[p.fase] ?? p.fase}`}
      </p>
      {p.fuori_classifica && !p.walkover && (
        <p className="text-xs text-gray-400">Non conta per il punteggio (limite settimanale di amichevoli).</p>
      )}
    </li>
  );
}

export default function ArchivioPartitePage() {
  const [filtri, setFiltri] = useState<FiltriArchivio>({});
  const [dati, setDati] = useState<ArchivioPartite | null>(null);
  const [partite, setPartite] = useState<PartitaArchivio[]>([]);
  const [caricando, setCaricando] = useState(true);
  const [errore, setErrore] = useState<string | null>(null);

  const carica = useCallback(
    async (page: number) => {
      setCaricando(true);
      setErrore(null);
      try {
        const r = await fetchArchivioPartite(filtri, page, PER_PAGINA);
        setDati(r);
        setPartite((prima) => (page === 1 ? r.partite : [...prima, ...r.partite]));
      } catch (e: unknown) {
        setErrore(e instanceof Error ? e.message : "Impossibile caricare l'archivio");
      } finally {
        setCaricando(false);
      }
    },
    [filtri],
  );

  useEffect(() => {
    carica(1);
  }, [carica]);

  const cambia = (nuovi: Partial<FiltriArchivio>) => setFiltri((f) => ({ ...f, ...nuovi }));
  const altre = dati ? dati.totale - partite.length : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Pickleball</h1>
        <SchedePickleball />
        <p className="text-sm text-gray-500">
          Tutte le partite confermate del club, dalla più recente. Chi è minorenne o ha scelto di non comparire in
          classifica appare come «Giocatore».
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          className={select}
          aria-label="Formato"
          value={filtri.formato ?? ""}
          onChange={(e) => cambia({ formato: (e.target.value || undefined) as FiltriArchivio["formato"] })}
        >
          <option value="">Singolo e doppio</option>
          <option value="singolo">Singolo</option>
          <option value="doppio">Doppio</option>
        </select>
        <select
          className={select}
          aria-label="Tipo di partita"
          value={filtri.torneo_id ? "torneo" : (filtri.tipo ?? "")}
          onChange={(e) =>
            cambia({ tipo: (e.target.value || undefined) as FiltriArchivio["tipo"], torneo_id: undefined })
          }
        >
          <option value="">Tornei e amichevoli</option>
          <option value="torneo">Solo tornei</option>
          <option value="amichevole">Solo amichevoli</option>
        </select>
        {(dati?.tornei.length ?? 0) > 0 && filtri.tipo !== "amichevole" && (
          <select
            className={clsx(select, "max-w-[16rem]")}
            aria-label="Torneo"
            value={filtri.torneo_id ?? ""}
            onChange={(e) => cambia({ torneo_id: e.target.value || undefined })}
          >
            <option value="">Tutti i tornei</option>
            {dati?.tornei.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome} ({formattaData(t.data)})
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={!!filtri.solo_mie}
            onChange={(e) => cambia({ solo_mie: e.target.checked })}
          />
          Solo le mie
        </label>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        {errore ? (
          <p className="text-sm text-red-600">{errore}</p>
        ) : dati === null ? (
          <p className="text-sm text-gray-500">Caricamento…</p>
        ) : partite.length === 0 ? (
          <p className="text-sm text-gray-500">Nessuna partita con questi filtri.</p>
        ) : (
          <>
            <p className="text-xs text-gray-500">
              {dati.totale === 1 ? "1 partita" : `${dati.totale} partite`}
            </p>
            <ul className="mt-1 divide-y divide-gray-100">
              {partite.map((p) => (
                <RigaArchivio key={p.id} p={p} />
              ))}
            </ul>
            {altre > 0 && (
              <button
                type="button"
                onClick={() => carica(dati.page + 1)}
                disabled={caricando}
                className="mt-3 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
              >
                {caricando ? "Caricamento…" : `Mostra altre (${altre})`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
