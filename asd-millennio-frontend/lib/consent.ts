/**
 * Consenso ai cookie analitici del sito pubblico (Google Analytics 4).
 *
 * La scelta resta nel browser del visitatore (localStorage) insieme alla versione
 * dell'informativa: se l'informativa cambia in modo sostanziale, si alza VERSIONE e il
 * banner ricompare. Senza scelta salvata, Analytics non si carica.
 */

export type SceltaCookie = "accettato" | "rifiutato";

const CHIAVE = "millennio-consenso-cookie";
export const VERSIONE = 1;
/** Evento lanciato quando la scelta cambia (o va riaperto il banner). */
export const EVENTO_CONSENSO = "millennio:consenso-cookie";
export const EVENTO_APRI_PREFERENZE = "millennio:apri-preferenze-cookie";

/** ID di Google Analytics 4 (es. G-XXXXXXX); vuoto = Analytics disattivato. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";

/**
 * Pagine pubbliche in cui si può misurare. Area soci, dirigenza, staff e accesso
 * restano sempre fuori (dati personali e di minori).
 */
const PAGINE_PUBBLICHE = [
  "/chi-siamo", "/attivita", "/corsi", "/eventi", "/millennio-digitale",
  "/contatti", "/raccolta-fondi", "/cookie-policy", "/classifica-pickleball",
];

export function paginaPubblica(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/") return true;
  return PAGINE_PUBBLICHE.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function leggiScelta(): SceltaCookie | null {
  try {
    const raw = window.localStorage.getItem(CHIAVE);
    if (!raw) return null;
    const v = JSON.parse(raw) as { scelta?: string; versione?: number };
    if (v.versione !== VERSIONE) return null;
    return v.scelta === "accettato" || v.scelta === "rifiutato" ? v.scelta : null;
  } catch {
    return null;
  }
}

export function salvaScelta(scelta: SceltaCookie): void {
  try {
    window.localStorage.setItem(
      CHIAVE,
      JSON.stringify({ scelta, versione: VERSIONE, data: new Date().toISOString() }),
    );
  } catch {
    // Storage non disponibile (navigazione privata, blocchi): la scelta vale solo per questa pagina.
  }
  if (scelta === "rifiutato") cancellaCookieAnalytics();
  window.dispatchEvent(new CustomEvent<SceltaCookie>(EVENTO_CONSENSO, { detail: scelta }));
}

export function apriPreferenze(): void {
  window.dispatchEvent(new Event(EVENTO_APRI_PREFERENZE));
}

/** Rimuove i cookie _ga / _ga_* già impostati (dopo una revoca del consenso). */
function cancellaCookieAnalytics(): void {
  const nomi = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
  const host = window.location.hostname;
  const parti = host.split(".");
  // GA imposta i cookie sul dominio più ampio possibile: proviamo tutti i livelli.
  const domini = ["", ...parti.map((_, i) => parti.slice(i).join(".")).filter((d) => d.includes("."))];
  for (const nome of nomi) {
    for (const d of domini) {
      document.cookie = `${nome}=; Max-Age=0; path=/${d ? `; domain=.${d}` : ""}`;
    }
  }
}
