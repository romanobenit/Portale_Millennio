import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { Section } from "@/components/site/Section";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Condizioni di vendita",
  description:
    "Condizioni per quote di tesseramento, ingressi agli eventi, credito interno e contributi alla raccolta fondi della Polisportiva Millennio.",
  alternates: { canonical: "/condizioni" },
};

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-2xl font-bold text-slate-900">{children}</h2>;
}

export default function CondizioniPage() {
  const { legal } = siteConfig;
  const email = (
    <a href={`mailto:${siteConfig.contact.email}`} className="font-medium text-brand-700 underline">
      {siteConfig.contact.email}
    </a>
  );

  return (
    <>
      <PageHeader
        eyebrow="Informativa"
        title="Condizioni di vendita"
        subtitle={`Ultimo aggiornamento: ${legal.condizioniAggiornate}`}
      />

      <Section>
        <div className="mx-auto max-w-3xl leading-relaxed text-slate-700">
          <p>
            Queste condizioni regolano i pagamenti fatti sul sito {siteConfig.name}: quote di tesseramento e iscrizione,
            ingressi agli eventi del {siteConfig.venue}, credito interno e contributi alla raccolta fondi.
          </p>

          <H2>Chi vende</H2>
          <p className="mt-3">
            {siteConfig.legalName}, sede legale in {legal.sedeLegale}
            {legal.codiceFiscale && <>, codice fiscale {legal.codiceFiscale}</>}
            {legal.partitaIva && <>, partita IVA {legal.partitaIva}</>}. Contatti: {email}, telefono{" "}
            {siteConfig.contact.phone}.
          </p>

          <H2>Prezzi e pagamento</H2>
          <p className="mt-3">
            I prezzi sono indicati in euro prima del pagamento e sono quelli finali. I pagamenti online avvengono con
            carta tramite la pagina sicura di Stripe: i dati della carta non arrivano mai all&apos;associazione. Dopo il
            pagamento ricevi la conferma per email e la trovi nell&apos;area soci.
          </p>

          <H2>Quote di tesseramento e iscrizione community</H2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              La quota di tesseramento vale per l&apos;anno sportivo in corso e scade sempre il 30 giugno, qualunque sia
              la data di iscrizione. L&apos;iscrizione community si paga una volta sola e non scade; il diritto a usare i
              campi dura finché è valida la tessera dell&apos;altra associazione.
            </li>
            <li>
              Dopo il pagamento la tessera è subito attiva in via provvisoria. Lo staff verifica i dati e i documenti
              entro 30 giorni; senza risposta entro quel termine la tessera è confermata.
            </li>
            <li>
              Se la verifica ha esito negativo (per esempio dati o documenti non validi) la tessera decade e la quota
              non viene restituita: resta all&apos;associazione come erogazione liberale. Prima di pagare controlla di
              avere i dati e il documento d&apos;identità corretti.
            </li>
            <li>
              Le quote associative sono legate al rapporto associativo e non sono rimborsabili per ripensamento.
            </li>
          </ul>

          <H2>Ingressi agli eventi</H2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              L&apos;ingresso vale per tutta la durata dell&apos;evento indicato ed è riservato a chi è abilitato ai campi
              alla data dell&apos;evento (tessera attiva o iscrizione community valida).
            </li>
            <li>
              Puoi annullare la prenotazione dall&apos;area soci fino alla fine del giorno prima dell&apos;evento: se
              hai pagato online ricevi il rimborso sulla carta oppure, se preferisci, in credito interno; se hai pagato
              col credito, l&apos;importo torna nel credito. Dal giorno dell&apos;evento non è più possibile annullare.
            </li>
            <li>
              Se l&apos;associazione annulla l&apos;evento, tutti i pagamenti online sono rimborsati e ricevi
              un&apos;email.
            </li>
            <li>
              Chi sceglie di pagare in sede e non si presenta per due volte può prenotare solo pagando online, finché la
              dirigenza non azzera le assenze.
            </li>
          </ul>

          <H2>Credito interno</H2>
          <p className="mt-3">
            Il credito interno è un registro dei pagamenti anticipati e dei rimborsi: si usa solo per i servizi
            dell&apos;associazione (per ora gli ingressi agli eventi). Non è denaro elettronico, non si può trasferire ad
            altri soci né convertire in contanti.
          </p>

          <H2>Raccolta fondi con token (quando attiva)</H2>
          <p className="mt-3">
            Il contributo alla raccolta fondi del {siteConfig.venue} dà un diritto d&apos;uso dell&apos;impianto per le
            ore scelte, personale e non trasferibile, legato alla qualità di socio. Il token non è uno strumento
            finanziario ai sensi della Direttiva MiFID II e non garantisce rendimenti. Non è rimborsabile per scelta del
            socio; se l&apos;associazione annulla il diritto d&apos;uso, l&apos;importo viene rimborsato.
          </p>

          <H2>Diritto di recesso</H2>
          <p className="mt-3">
            Per gli ingressi agli eventi, che sono servizi del tempo libero con una data stabilita, il diritto di
            recesso di 14 giorni non si applica (art. 59, comma 1, lett. n del Codice del Consumo, D.Lgs. 206/2005):
            restano valide le regole di annullamento descritte sopra, più favorevoli.
          </p>

          <H2>Reclami</H2>
          <p className="mt-3">
            Per qualsiasi problema scrivi a {email}: rispondiamo entro 15 giorni. Se sei un consumatore resta ferma la
            competenza del giudice del luogo in cui risiedi.
          </p>

          <p className="mt-10 text-sm text-slate-500">
            Per il trattamento dei dati personali vedi l&apos;
            <Link href="/privacy" className="underline">informativa sulla privacy</Link>.
          </p>
        </div>
      </Section>
    </>
  );
}
