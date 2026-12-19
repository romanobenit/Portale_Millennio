import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { Section } from "@/components/site/Section";
import { PreferenzeCookieLink } from "@/components/site/CookieBanner";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "Quali cookie usa il sito della Polisportiva Millennio, a cosa servono e come gestire il consenso.",
  alternates: { canonical: "/cookie-policy" },
};

const AGGIORNATA = "19 dicembre 2026";

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-2xl font-bold text-slate-900">{children}</h2>;
}

export default function CookiePolicyPage() {
  const { contact } = siteConfig;
  return (
    <>
      <PageHeader eyebrow="Informativa" title="Cookie policy" subtitle={`Ultimo aggiornamento: ${AGGIORNATA}`} />

      <Section>
        <div className="mx-auto max-w-3xl leading-relaxed text-slate-700">
          <p>
            Questa pagina spiega quali cookie e strumenti simili usa il sito {siteConfig.name}, a cosa servono
            e come puoi dare o revocare il consenso a quelli che lo richiedono.
          </p>

          <H2>Titolare del trattamento</H2>
          <p className="mt-3">
            {siteConfig.legalName}, {contact.address}. Per qualsiasi richiesta sui tuoi dati scrivi a{" "}
            <a href={`mailto:${contact.email}`} className="font-medium text-brand-700 underline">{contact.email}</a>.
          </p>

          <H2>Cookie tecnici (sempre attivi)</H2>
          <p className="mt-3">
            Servono al funzionamento del sito e non richiedono il consenso:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              <strong>Accesso all&apos;area soci</strong>: quando accedi, il sistema di autenticazione imposta i
              cookie di sessione necessari a riconoscerti finché resti collegato.
            </li>
            <li>
              <strong>La tua scelta sui cookie</strong>: viene salvata nel tuo browser (memoria locale) per non
              riproporti il banner a ogni visita.
            </li>
          </ul>

          <H2>Cookie analitici (solo con il tuo consenso)</H2>
          <p className="mt-3">
            Se accetti, usiamo <strong>Google Analytics 4</strong> (fornito da Google Ireland Limited) per sapere, in
            forma aggregata, quante persone visitano le <strong>pagine pubbliche</strong> del sito, da quali pagine
            arrivano e quali consultano. Le aree riservate (area soci, dirigenza, staff) non vengono mai misurate.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              <strong>Cookie impostati</strong>: <code>_ga</code> e <code>_ga_&lt;ID&gt;</code>, che distinguono i
              visitatori e le visite; durata massima 2 anni.
            </li>
            <li>
              <strong>Dati raccolti</strong>: pagine viste, durata della visita, tipo di dispositivo e browser, area
              geografica approssimativa. Google Analytics 4 non memorizza l&apos;indirizzo IP.
            </li>
            <li>
              <strong>Niente pubblicità né profilazione</strong>: i segnali Google e la personalizzazione degli
              annunci sono disattivati e i dati non vengono incrociati con altri servizi.
            </li>
            <li>
              <strong>Trasferimento dei dati</strong>: Google può trattare i dati anche negli Stati Uniti; Google
              LLC aderisce all&apos;EU-U.S. Data Privacy Framework.
            </li>
            <li>
              <strong>Base giuridica</strong>: il tuo consenso (art. 6.1.a GDPR e art. 122 del Codice privacy). Senza
              consenso Google Analytics non viene caricato.
            </li>
          </ul>
          <p className="mt-3">
            Maggiori informazioni:{" "}
            <a href="https://policies.google.com/privacy?hl=it" target="_blank" rel="noopener noreferrer"
              className="font-medium text-brand-700 underline">informativa privacy di Google</a>.
          </p>

          <H2>Contenuti e servizi di terze parti</H2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              <strong>Facebook</strong>: i contenuti della nostra pagina Facebook si caricano solo se clicchi
              «Mostra i contenuti»; da quel momento Facebook può impostare i propri cookie.
            </li>
            <li>
              <strong>Pagamenti</strong>: quando paghi online vieni portato sulla pagina sicura di Stripe, che
              applica la propria informativa sui cookie.
            </li>
          </ul>

          <H2>Come gestire il consenso</H2>
          <p className="mt-3">
            Puoi cambiare la tua scelta in qualsiasi momento con il link «Preferenze cookie» in fondo a ogni pagina.
            Se revochi il consenso, Google Analytics smette subito di raccogliere dati e i suoi cookie vengono
            cancellati. Puoi anche bloccare o cancellare i cookie dalle impostazioni del tuo browser.
          </p>
          <PreferenzeCookieLink className="mt-4 rounded-lg border-2 border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50" />

          <H2>I tuoi diritti</H2>
          <p className="mt-3">
            Puoi chiedere accesso, rettifica, cancellazione o limitazione dei tuoi dati e opporti al trattamento
            scrivendo a <a href={`mailto:${contact.email}`} className="font-medium text-brand-700 underline">{contact.email}</a>.
            Hai anche diritto di presentare reclamo al Garante per la protezione dei dati personali
            (<a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer"
              className="font-medium text-brand-700 underline">garanteprivacy.it</a>).
          </p>
        </div>
      </Section>
    </>
  );
}
