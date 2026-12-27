import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { Section } from "@/components/site/Section";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Informativa privacy",
  description:
    "Come la Polisportiva Millennio tratta i dati personali di soci, tesserati, ospiti dei tornei e visitatori del sito (artt. 13 e 14 GDPR).",
  alternates: { canonical: "/privacy" },
};

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-2xl font-bold text-slate-900">{children}</h2>;
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-6 font-semibold text-slate-900">{children}</h3>;
}

/** Una finalità: cosa, perché (base giuridica), per quanto. */
function Trattamento({
  titolo,
  dati,
  base,
  conservazione,
  children,
}: {
  titolo: string;
  dati: string;
  base: string;
  conservazione: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h3 className="font-semibold text-slate-900">{titolo}</h3>
      {children && <div className="mt-2 text-sm">{children}</div>}
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
        <dt className="font-medium text-slate-500">Dati</dt>
        <dd>{dati}</dd>
        <dt className="font-medium text-slate-500">Base giuridica</dt>
        <dd>{base}</dd>
        <dt className="font-medium text-slate-500">Conservazione</dt>
        <dd>{conservazione}</dd>
      </dl>
    </div>
  );
}

export default function PrivacyPage() {
  const { legal, contact } = siteConfig;
  const email = (
    <a href={`mailto:${legal.emailPrivacy}`} className="font-medium text-brand-700 underline">
      {legal.emailPrivacy}
    </a>
  );

  return (
    <>
      <PageHeader eyebrow="Informativa" title="Privacy" subtitle={`Ultimo aggiornamento: ${legal.privacyAggiornata}`} />

      <Section>
        <div className="mx-auto max-w-3xl leading-relaxed text-slate-700">
          <p>
            Questa informativa spiega, ai sensi degli articoli 13 e 14 del Regolamento (UE) 2016/679 (GDPR) e del
            D.Lgs. 196/2003, quali dati personali tratta {siteConfig.name} quando visiti il sito, ti registri all&apos;area
            soci, ti tesseri, prenoti un evento o partecipi ai nostri tornei, perché li tratta e quali diritti hai.
          </p>

          <H2>Titolare del trattamento</H2>
          <p className="mt-3">
            {siteConfig.legalName}, sede legale in {legal.sedeLegale}
            {legal.codiceFiscale && <>, codice fiscale {legal.codiceFiscale}</>}
            {legal.partitaIva && <>, partita IVA {legal.partitaIva}</>}. Per qualsiasi richiesta sui tuoi dati scrivi
            a {email}
            {contact.phone && <> o chiama il {contact.phone}</>}.
          </p>
          {legal.dpo && (
            <p className="mt-3">Responsabile della protezione dei dati (DPO): {legal.dpo}.</p>
          )}

          <H2>Quali dati trattiamo e perché</H2>

          <Trattamento
            titolo="Account dell'area soci"
            dati="email (usata anche come nome utente), nome, cognome, password (conservata solo in forma cifrata), telefono e sport d'interesse se li indichi."
            base="esecuzione di misure precontrattuali e del rapporto associativo richiesti da te (art. 6.1.b GDPR)."
            conservazione="finché l'account è attivo; alla chiusura dell'account i dati vengono cancellati o resi anonimi, salvo quelli da conservare per legge."
          />

          <Trattamento
            titolo="Tesseramento e vita associativa"
            dati="dati anagrafici, codice fiscale, data di nascita, indirizzo, telefono, copia del documento d'identità, tessere (anche di altre ASD), quote versate, consensi firmati; per i minori anche i dati del genitore o tutore."
            base="rapporto associativo e tesseramento sportivo (art. 6.1.b) e adempimento di obblighi di legge, fiscali e verso enti e federazioni sportive (art. 6.1.c)."
            conservazione="per tutta la durata del rapporto associativo e, dopo la cessazione, per il tempo previsto dagli obblighi di legge (di norma 10 anni per la documentazione contabile e fiscale). I documenti d'identità sono conservati cifrati e accessibili solo all'interessato, al tutore e allo staff incaricato."
          />

          <Trattamento
            titolo="Certificato medico sportivo"
            dati="tipo di certificato (agonistico o non agonistico), data di scadenza e copia del certificato che carichi."
            base="è un dato relativo alla salute: lo trattiamo per gli obblighi in materia di tutela sanitaria delle attività sportive (art. 9.2.b e 9.2.g GDPR e normativa sportiva)."
            conservazione="fino alla scadenza del certificato e per il periodo successivo necessario a dimostrare il rispetto degli obblighi; la copia è conservata cifrata."
          />

          <Trattamento
            titolo="Prenotazioni degli eventi, presenze e pagamenti"
            dati="prenotazioni, presenze e assenze, lista d'attesa, pagamenti e rimborsi, movimenti del credito interno."
            base="esecuzione del servizio richiesto (art. 6.1.b) e obblighi fiscali (art. 6.1.c)."
            conservazione="per la durata del rapporto e per il tempo previsto dagli obblighi fiscali (di norma 10 anni)."
          >
            I pagamenti online avvengono sulla pagina sicura di Stripe: i dati della carta li tratta Stripe e non
            arrivano mai all&apos;associazione.
          </Trattamento>

          <Trattamento
            titolo="Classifica di pickleball e premi"
            dati="nome e iniziale del cognome, punteggio, partite giocate e vinte, piazzamenti nei tornei, premi vinti (anche la grafica del premio, che riporta il nome di battesimo)."
            base="legittimo interesse dell'associazione a promuovere l'attività sportiva e i risultati del club (art. 6.1.f)."
            conservazione="finché la classifica e i premi sono pubblicati; i premi spariscono dalla home alla scadenza."
          >
            La classifica è pubblica sul sito. I minorenni non compaiono mai. Puoi chiedere in qualsiasi momento di
            non comparire: i soci possono farlo da soli dal profilo pickleball dell&apos;area soci, gli altri scrivendo a{" "}
            {email}.
          </Trattamento>

          <Trattamento
            titolo="Ospiti dei tornei (giocatori non soci)"
            dati="nome, cognome, club di appartenenza, risultati e punteggio; sesso e anno di nascita solo se noti; email solo se hai acconsentito a essere contattato."
            base="legittimo interesse a gestire i tornei e la classifica (art. 6.1.f); per l'email, il tuo consenso (art. 6.1.a)."
            conservazione="finché partecipi alla classifica; se ti iscrivi, i tuoi risultati passano al tuo profilo di socio."
          >
            Questi dati li riceviamo dagli organizzatori e dai risultati dei tornei (art. 14 GDPR). Puoi opporti in
            qualsiasi momento scrivendo a {email}: verrai tolto dalla classifica.
          </Trattamento>

          <Trattamento
            titolo="Foto e video"
            dati="immagini e riprese durante le attività e gli eventi."
            base="il tuo consenso o, per i minori, quello del genitore o tutore (art. 6.1.a), revocabile in qualsiasi momento."
            conservazione="finché il consenso non viene revocato."
          />

          <Trattamento
            titolo="Comunicazioni"
            dati="email e telefono."
            base="per le comunicazioni di servizio (scadenza della tessera o del certificato, prenotazioni, rimborsi) l'esecuzione del rapporto (art. 6.1.b); per le comunicazioni promozionali il tuo consenso (art. 6.1.a)."
            conservazione="per la durata del rapporto o fino alla revoca del consenso."
          />

          <Trattamento
            titolo="Richieste di informazioni e nuovi iscritti"
            dati="i dati che ci lasci nel modulo contatti, per telefono o sui social (nome, recapito, sport d'interesse, esito della prova)."
            base="risposta alla tua richiesta e misure precontrattuali (art. 6.1.b)."
            conservazione="per il tempo necessario a gestire la richiesta; i contatti che non si iscrivono vengono cancellati periodicamente e comunque su tua richiesta."
          />

          <Trattamento
            titolo="Statistiche di visita del sito"
            dati="dati di navigazione raccolti da Google Analytics in forma aggregata (pagine viste, dispositivo, provenienza)."
            base="il tuo consenso, espresso con il banner dei cookie (art. 6.1.a e art. 122 Codice privacy)."
            conservazione="secondo le impostazioni di Google Analytics; puoi revocare il consenso in qualsiasi momento."
          >
            Analytics è attivo solo sulle pagine pubbliche e solo dopo il consenso. Dettagli nella{" "}
            <Link href="/cookie-policy" className="font-medium text-brand-700 underline">cookie policy</Link>.
          </Trattamento>

          <Trattamento
            titolo="Sicurezza"
            dati="registri tecnici di accesso e delle operazioni sui dati sensibili."
            base="legittimo interesse alla sicurezza dei sistemi e obblighi di sicurezza (artt. 6.1.f e 32 GDPR)."
            conservazione="per il tempo strettamente necessario alla sicurezza e alla gestione di eventuali incidenti."
          />

          <H2>Minori</H2>
          <p className="mt-3">
            I dati dei minori sono forniti e gestiti dal genitore o tutore, che firma i consensi (privacy, trattamento
            dei dati e, separatamente, foto e video). I minori non hanno un accesso autonomo all&apos;area soci e non
            compaiono mai nelle classifiche pubbliche né nella home del sito.
          </p>

          <H2>A chi comunichiamo i dati</H2>
          <p className="mt-3">
            I dati sono trattati dai dirigenti, dallo staff e dagli istruttori autorizzati, ciascuno solo per quanto gli
            serve. Possono inoltre essere comunicati a enti di promozione sportiva e federazioni per il tesseramento,
            a consulenti fiscali e alle autorità quando previsto dalla legge. Ci avvaliamo di fornitori che trattano i
            dati per nostro conto come responsabili del trattamento:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li><strong>Hetzner Online</strong> (Germania): server su cui funzionano il sito e il database.</li>
            <li><strong>Stripe</strong>: pagamenti online.</li>
            <li><strong>Resend</strong>: invio delle email automatiche (ricevute, avvisi di scadenza, inviti).</li>
            <li><strong>Google</strong>: statistiche di visita (Analytics), solo con il tuo consenso.</li>
          </ul>
          <p className="mt-3">I dati non vengono venduti né usati per pubblicità personalizzata.</p>

          <H2>Trasferimenti fuori dall&apos;Unione europea</H2>
          <p className="mt-3">
            Il sito e il database sono ospitati nell&apos;Unione europea. Alcuni fornitori (Stripe, Resend, Google)
            possono trattare dati anche negli Stati Uniti: in questo caso il trasferimento avviene sulla base
            dell&apos;EU-U.S. Data Privacy Framework o delle clausole contrattuali standard approvate dalla Commissione
            europea.
          </p>

          <H2>Raccolta fondi con token (quando attiva)</H2>
          <p className="mt-3">
            Sulla blockchain pubblica non vengono mai scritti dati personali: il collegamento fra un token e il socio
            esiste solo nel database dell&apos;associazione e può essere cancellato.
          </p>

          <H2>Decisioni automatizzate</H2>
          <p className="mt-3">
            Il punteggio della classifica è calcolato automaticamente dai risultati delle partite, ma non produce
            effetti giuridici né incide in modo significativo su di te. Non adottiamo altre decisioni basate
            unicamente su trattamenti automatizzati.
          </p>

          <H2>Sicurezza dei dati</H2>
          <p className="mt-3">
            Connessioni cifrate (HTTPS), documenti e certificati cifrati, accessi protetti e limitati per ruolo,
            autenticazione a due fattori per dirigenza e staff, backup e registro degli accessi ai dati sensibili.
          </p>

          <H2>I tuoi diritti</H2>
          <p className="mt-3">
            Puoi chiedere in qualsiasi momento di accedere ai tuoi dati, correggerli, cancellarli, limitarne il
            trattamento, riceverli in un formato leggibile (portabilità) e opporti ai trattamenti basati sul legittimo
            interesse (artt. 15–22 GDPR). Puoi revocare i consensi quando vuoi, senza conseguenze sui trattamenti già
            fatti: i soci possono farlo anche dall&apos;area soci. Per esercitare i diritti scrivi a {email};
            rispondiamo entro un mese.
          </p>
          <p className="mt-3">
            Se ritieni che il trattamento violi la normativa puoi presentare reclamo al Garante per la protezione dei
            dati personali (
            <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline">
              www.garanteprivacy.it
            </a>
            ).
          </p>

          <H2>Conferimento dei dati</H2>
          <p className="mt-3">
            I dati richiesti per l&apos;account, il tesseramento e le prenotazioni sono necessari: senza non possiamo
            fornire il servizio. Telefono, sport d&apos;interesse, foto e video e comunicazioni promozionali sono
            facoltativi.
          </p>

          <H3>Modifiche</H3>
          <p className="mt-2">
            Possiamo aggiornare questa informativa: la data in alto indica l&apos;ultima versione. Se le modifiche
            riguardano trattamenti basati sul consenso, te lo chiederemo di nuovo.
          </p>
        </div>
      </Section>
    </>
  );
}
