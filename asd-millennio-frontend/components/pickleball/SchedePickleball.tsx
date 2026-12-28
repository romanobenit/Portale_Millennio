"use client";

import { Schede, type Scheda } from "@/components/ui/Schede";

/** Sezioni della pagina Pickleball dell'area soci. */
export const SCHEDE_PICKLEBALL: Scheda[] = [
  { href: "/dashboard/prenotazioni", label: "Unisciti ad una partita" },
  { href: "/dashboard/pickleball", label: "Classifica e partite" },
  { href: "/dashboard/pickleball/archivio", label: "Archivio partite" },
];

/**
 * Schede della sezione Pickleball. «Unisciti ad una partita» resta su /dashboard/prenotazioni:
 * lì tornano i pagamenti Stripe e portano le email delle prenotazioni.
 */
export function SchedePickleball() {
  return <Schede schede={SCHEDE_PICKLEBALL} etichetta="Sezioni pickleball" />;
}
