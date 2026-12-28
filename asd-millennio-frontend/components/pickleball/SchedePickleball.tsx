"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

/** Sezioni della pagina Pickleball dell'area soci. */
const SCHEDE = [
  { href: "/dashboard/prenotazioni", label: "Unisciti ad una partita" },
  { href: "/dashboard/pickleball", label: "Classifica e partite" },
  { href: "/dashboard/pickleball/archivio", label: "Archivio partite" },
];

/**
 * Schede della sezione Pickleball. «Unisciti ad una partita» resta su /dashboard/prenotazioni:
 * lì tornano i pagamenti Stripe e portano le email delle prenotazioni.
 */
export function SchedePickleball() {
  const pathname = usePathname();
  return (
    // Linea di base disegnata con un'ombra interna (non con un bordo + margine negativo): così le schede
    // non sporgono di un pixel e non compare la barra di scorrimento verticale.
    <nav
      aria-label="Sezioni pickleball"
      className="flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_0_#e5e7eb]"
    >
      {SCHEDE.map((s) => {
        const attiva = pathname === s.href;
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={attiva ? "page" : undefined}
            className={clsx(
              "whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              attiva
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900",
            )}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
