"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { getKeycloak, initKeycloakOnce } from "@/lib/auth/keycloak";

/** Dove tornare dopo accesso/registrazione: solo pagine interne del portale (niente redirect aperti). */
function destinazione(next: string | null): string {
  const ok = next && /^\/(dashboard|dirigenza|staff)(\/[\w\-/]*)?$/.test(next);
  return `${window.location.origin}${ok ? next : "/dashboard"}`;
}

/**
 * Pre-schermata dell'area soci: due scelte chiare, «Accedi» per chi ha già un account e
 * «Registrati» per chi è nuovo. Entrambe portano alla pagina sicura di Keycloak (accesso o
 * creazione account); dopo la registrazione il portale guida nel tesseramento.
 */
export function SceltaAccesso() {
  const params = useSearchParams();
  const [pronto, setPronto] = useState(false);
  const [errore, setErrore] = useState(false);
  const [inCorso, setInCorso] = useState<"accedi" | "registrati" | null>(null);

  useEffect(() => {
    initKeycloakOnce({ pkceMethod: "S256", checkLoginIframe: false })
      .then(() => setPronto(true))
      .catch(() => setErrore(true));
  }, []);

  const vai = (azione: "accedi" | "registrati") => {
    setInCorso(azione);
    const redirectUri = destinazione(params.get("next"));
    const kc = getKeycloak();
    const p = azione === "accedi" ? kc.login({ redirectUri }) : kc.register({ redirectUri });
    p.catch(() => {
      setInCorso(null);
      setErrore(true);
    });
  };

  const disabilitato = !pronto || inCorso !== null;

  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-brand-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mx-auto mb-8 flex w-fit" aria-label="Torna al sito della Polisportiva Millennio">
          <Logo />
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <h1 className="text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">Area soci</h1>
          <p className="mt-2 text-center text-sm text-slate-600">
            Prenota gli eventi, gestisci la tessera e segui la classifica.
          </p>

          <div className="mt-8 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => vai("accedi")}
                disabled={disabilitato}
                className="w-full rounded-xl bg-brand-600 px-5 py-4 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
              >
                {inCorso === "accedi" ? "Apertura…" : "Accedi"}
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                Hai già un account. Password dimenticata? La recuperi dalla pagina di accesso.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-slate-400" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200" />
              oppure
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <div>
              <button
                type="button"
                onClick={() => vai("registrati")}
                disabled={disabilitato}
                className="w-full rounded-xl border-2 border-accent-500 bg-white px-5 py-4 text-lg font-semibold text-accent-600 transition-colors hover:bg-accent-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:opacity-60"
              >
                {inCorso === "registrati" ? "Apertura…" : "Non sei iscritto? Registrati"}
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                Crei l&apos;account con la tua email in un minuto, poi ti guidiamo passo passo nel tesseramento.
              </p>
              <p className="mt-2 text-center text-xs text-slate-500">
                Registrandoti dichiari di aver letto l&apos;
                <Link href="/privacy" target="_blank" className="underline hover:text-slate-800">
                  informativa sulla privacy
                </Link>
                .
              </p>
            </div>
          </div>

          {errore && (
            <p role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-center text-sm text-red-700">
              Il servizio di accesso non risponde. Riprova tra poco.
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-sm">
          <Link href="/" className="font-medium text-slate-600 hover:text-slate-900">
            ← Torna al sito
          </Link>
        </p>
      </div>
    </main>
  );
}
