"use client";

import { Schede, type Scheda } from "@/components/ui/Schede";

/**
 * Sezioni di «Il mio profilo» nell'area soci: le ex voci del menu, ciascuna alla sua pagina di sempre
 * (gli indirizzi non cambiano: li usano anche le email e i ritorni da Stripe).
 */
export const SCHEDE_PROFILO: Scheda[] = [
  { href: "/dashboard", label: "Dati personali" },
  { href: "/dashboard/tessere", label: "Le mie tessere" },
  { href: "/dashboard/minori", label: "I miei minori" },
  { href: "/dashboard/credito", label: "Saldo" },
  { href: "/dashboard/voucher", label: "I miei voucher" },
  { href: "/dashboard/miei-nft", label: "Il mio sostegno" },
  // Pagina pubblica del calendario; l'acquisto prosegue in /dashboard/nft
  { href: "/raccolta-fondi", label: "Sostieni e scegli ore", ancheSu: ["/dashboard/nft"] },
];

export function SchedeProfilo() {
  return <Schede schede={SCHEDE_PROFILO} etichetta="Sezioni del profilo" className="mb-6" />;
}
