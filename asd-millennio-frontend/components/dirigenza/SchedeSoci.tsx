"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const PAGINE = [
  { href: "/dirigenza/soci", label: "Anagrafica per sport" },
  { href: "/dirigenza/soci/scadenze", label: "Scadenze" },
];

/** I due pulsanti in cima alla pagina Soci della dirigenza. */
export function SchedeSoci() {
  const pathname = usePathname();
  return (
    <nav aria-label="Pagine dei soci" className="inline-flex rounded-lg border border-gray-300 bg-white p-1">
      {PAGINE.map((p) => {
        const attiva = pathname === p.href;
        return (
          <Link
            key={p.href}
            href={p.href}
            aria-current={attiva ? "page" : undefined}
            className={clsx(
              "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors",
              attiva ? "bg-blue-700 text-white" : "text-gray-700 hover:bg-gray-100",
            )}
          >
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Pulsanti per scegliere lo sport (categoria di tessera), con il numero accanto. */
export function FiltroSport({
  valori,
  scelto,
  onScegli,
  conteggi,
  etichette,
  totale,
}: {
  valori: readonly string[];
  scelto: string | null;
  onScegli: (v: string | null) => void;
  conteggi: Record<string, number>;
  etichette: Record<string, string>;
  totale?: number;
}) {
  const pulsante = (v: string | null, label: string, n?: number) => (
    <button
      key={v ?? "tutti"}
      type="button"
      onClick={() => onScegli(v)}
      aria-pressed={scelto === v}
      className={clsx(
        "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
        scelto === v
          ? "border-blue-700 bg-blue-700 text-white"
          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
      )}
    >
      {label}
      {n !== undefined && <span className={clsx("ml-1.5 tabular-nums", scelto === v ? "text-blue-100" : "text-gray-400")}>{n}</span>}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtra per sport">
      {pulsante(null, "Tutti", totale)}
      {valori.map((v) => pulsante(v, etichette[v] ?? v, conteggi[v] ?? 0))}
    </div>
  );
}
