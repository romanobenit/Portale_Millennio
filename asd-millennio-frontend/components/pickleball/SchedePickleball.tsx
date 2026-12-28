"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

/** Sezioni della pagina Pickleball dell'area soci. */
const SCHEDE = [
  { href: "/dashboard/prenotazioni", label: "Unisciti ad una partita" },
  { href: "/dashboard/pickleball", label: "Classifica e partite" },
];

/**
 * Schede della sezione Pickleball. «Unisciti ad una partita» resta su /dashboard/prenotazioni:
 * lì tornano i pagamenti Stripe e portano le email delle prenotazioni.
 */
export function SchedePickleball() {
  const pathname = usePathname();
  return (
    <nav aria-label="Sezioni pickleball" className="flex gap-1 overflow-x-auto border-b border-gray-200">
      {SCHEDE.map((s) => {
        const attiva = pathname === s.href;
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={attiva ? "page" : undefined}
            className={clsx(
              "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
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
