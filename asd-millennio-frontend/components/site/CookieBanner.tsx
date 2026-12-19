"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  apriPreferenze,
  EVENTO_APRI_PREFERENZE,
  GA_ID,
  leggiScelta,
  salvaScelta,
  type SceltaCookie,
} from "@/lib/consent";

/**
 * Banner del consenso ai cookie analitici. «Accetta» e «Rifiuta» hanno lo stesso peso
 * (linee guida del Garante): chiudere senza scegliere non vale come consenso.
 * Si riapre dal link «Preferenze cookie» nel piè di pagina.
 */
export function CookieBanner() {
  const [aperto, setAperto] = useState(false);

  useEffect(() => {
    if (GA_ID && leggiScelta() === null) setAperto(true);
    const apri = () => setAperto(true);
    window.addEventListener(EVENTO_APRI_PREFERENZE, apri);
    return () => window.removeEventListener(EVENTO_APRI_PREFERENZE, apri);
  }, []);

  if (!aperto) return null;

  const scegli = (scelta: SceltaCookie) => {
    salvaScelta(scelta);
    setAperto(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-titolo"
      className="fixed inset-x-0 bottom-0 z-[60] p-4 sm:p-6"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <h2 id="cookie-banner-titolo" className="font-display text-lg font-bold text-slate-900">
          Cookie e statistiche di visita
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Usiamo cookie tecnici, necessari al funzionamento del sito. Con il tuo consenso usiamo anche
          Google Analytics per sapere, in forma aggregata, quante persone visitano le pagine pubbliche e
          come le usano. Niente pubblicità né profilazione. Puoi cambiare idea in qualsiasi momento da
          «Preferenze cookie» in fondo alla pagina.{" "}
          <Link href="/cookie-policy" className="font-medium text-brand-700 underline hover:text-brand-800">
            Cookie policy
          </Link>
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => scegli("rifiutato")}
            className="rounded-lg border-2 border-brand-600 bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
          >
            Rifiuta
          </button>
          <button
            type="button"
            onClick={() => scegli("accettato")}
            className="rounded-lg border-2 border-brand-600 bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Accetta
          </button>
        </div>
      </div>
    </div>
  );
}

/** Link del piè di pagina per riaprire il banner e cambiare la scelta. */
export function PreferenzeCookieLink({ className }: { className?: string }) {
  if (!GA_ID) return null;
  return (
    <button
      type="button"
      onClick={apriPreferenze}
      className={className}
    >
      Preferenze cookie
    </button>
  );
}
