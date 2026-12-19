import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { Section } from "@/components/site/Section";
import { ClassificaPubblica } from "@/components/site/pickleball/ClassificaPubblica";
import { portalLinks } from "@/lib/site";

export const metadata: Metadata = {
  title: "Classifica pickleball",
  description: "La classifica di pickleball del club Millennio a Cercola: singolo e doppio, aggiornata a ogni partita.",
  alternates: { canonical: "/classifica-pickleball" },
};

export default function ClassificaPickleballPage() {
  return (
    <>
      <PageHeader
        eyebrow="Pickleball"
        title="Classifica del club"
        subtitle="Il punteggio parte da 1200 e cambia a ogni partita: battere chi è più in alto vale di più. Singolo e doppio hanno classifiche separate."
      />
      <Section>
        <div className="mx-auto max-w-3xl">
          <ClassificaPubblica />
          <p className="mt-6 text-sm leading-relaxed text-slate-500">
            Compaiono i soci maggiorenni e gli ospiti dei nostri tornei che hanno giocato negli ultimi mesi; il
            punteggio è «provvisorio» nelle prime 10 partite. Ogni socio può scegliere di non comparire dal proprio
            profilo atleta; un ospite può chiederlo scrivendoci. Vuoi entrare in classifica?{" "}
            <Link href={portalLinks.tesseramento} className="font-medium text-brand-700 underline hover:text-brand-800">
              Diventa socio
            </Link>{" "}
            e vieni a giocare ai nostri eventi.
          </p>
        </div>
      </Section>
    </>
  );
}
