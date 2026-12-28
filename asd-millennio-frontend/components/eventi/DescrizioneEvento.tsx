"use client";

import { useState } from "react";
import { clsx } from "clsx";

/** Oltre questa lunghezza (o con più di 3 righe) il testo parte chiuso, con «Leggi tutto». */
const LUNGHEZZA_BREVE = 180;

/**
 * Descrizione pubblica di un evento: testo semplice, gli «a capo» scritti dalla dirigenza
 * restano. In elenco (`compatta`) i testi lunghi si aprono con «Leggi tutto».
 */
export function DescrizioneEvento({
  testo,
  compatta = false,
  className,
  classeLink = "text-brand-700 hover:underline",
}: {
  testo: string | null | undefined;
  compatta?: boolean;
  className?: string;
  classeLink?: string;
}) {
  const [aperta, setAperta] = useState(false);
  if (!testo) return null;
  const lunga = testo.length > LUNGHEZZA_BREVE || testo.split("\n").length > 3;
  const chiusa = compatta && lunga && !aperta;
  return (
    <div className={className}>
      <p className={clsx("whitespace-pre-line break-words", chiusa && "line-clamp-3")}>{testo}</p>
      {compatta && lunga && (
        <button
          type="button"
          onClick={() => setAperta((a) => !a)}
          aria-expanded={aperta}
          className={clsx("mt-1 text-sm font-medium", classeLink)}
        >
          {aperta ? "Mostra meno" : "Leggi tutto"}
        </button>
      )}
    </div>
  );
}
