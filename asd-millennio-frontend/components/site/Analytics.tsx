"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  EVENTO_CONSENSO,
  GA_ID,
  leggiScelta,
  paginaPubblica,
  type SceltaCookie,
} from "@/lib/consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

/**
 * Google Analytics 4, caricato solo:
 * - se è configurato l'ID (NEXT_PUBLIC_GA_ID);
 * - dopo il consenso del visitatore (banner cookie);
 * - sulle pagine pubbliche: nelle aree riservate gli invii sono sempre disattivati.
 * Segnali Google e personalizzazione degli annunci sono spenti.
 */
export function Analytics() {
  const pathname = usePathname();
  const [scelta, setScelta] = useState<SceltaCookie | null>(null);
  const [caricato, setCaricato] = useState(false);

  useEffect(() => {
    setScelta(leggiScelta());
    const aggiorna = (e: Event) => setScelta((e as CustomEvent<SceltaCookie>).detail);
    window.addEventListener(EVENTO_CONSENSO, aggiorna);
    return () => window.removeEventListener(EVENTO_CONSENSO, aggiorna);
  }, []);

  const pubblica = paginaPubblica(pathname);
  const attivo = Boolean(GA_ID) && scelta === "accettato" && pubblica;

  // Interruttore ufficiale di gtag: blocca ogni invio (anche le pagine viste
  // registrate in automatico al cambio di pagina) fuori dalle pagine pubbliche
  // o dopo una revoca del consenso. Impostato già durante il render, prima che
  // Next aggiorni l'indirizzo nella barra.
  if (typeof window !== "undefined" && GA_ID) {
    window[`ga-disable-${GA_ID}`] = !attivo;
  }

  useEffect(() => {
    if (!GA_ID || !window.gtag) return;
    window.gtag("consent", "update", { analytics_storage: scelta === "accettato" ? "granted" : "denied" });
  }, [scelta]);

  // Lo script si carica la prima volta che serve e poi resta (l'interruttore sopra decide gli invii).
  useEffect(() => {
    if (attivo) setCaricato(true);
  }, [attivo]);

  if (!GA_ID || !caricato) return null;

  return (
    <>
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', {
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  analytics_storage: 'granted'
});
gtag('js', new Date());
gtag('config', ${JSON.stringify(GA_ID)}, {
  allow_google_signals: false,
  allow_ad_personalization_signals: false
});`}
      </Script>
      <Script
        id="ga4-lib"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
      />
    </>
  );
}
