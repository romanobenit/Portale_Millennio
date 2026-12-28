"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

export interface Scheda {
  href: string;
  label: string;
  /** Altri percorsi in cui la scheda risulta attiva (pagine figlie). */
  ancheSu?: string[];
}

/** Barra di schede di una sezione dell'area soci (Il mio profilo, Pickleball). */
export function Schede({ schede, etichetta, className }: { schede: Scheda[]; etichetta: string; className?: string }) {
  const pathname = usePathname();
  return (
    // Linea di base disegnata con un'ombra interna (non con un bordo + margine negativo): così le schede
    // non sporgono di un pixel e non compare la barra di scorrimento verticale.
    <nav
      aria-label={etichetta}
      className={clsx("flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_0_#e5e7eb]", className)}
    >
      {schede.map((s) => {
        const attiva = pathname === s.href || (s.ancheSu ?? []).some((p) => pathname.startsWith(p));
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
