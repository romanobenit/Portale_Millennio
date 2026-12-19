"use client";

import Link from "next/link";
import { useState } from "react";
import { Container } from "@/components/site/Container";
import { SceltaFormato, useClassificaPubblica } from "@/components/site/pickleball/ClassificaPubblica";
import type { Formato } from "@/lib/api/pickleball";

/** Home: riquadro compatto con i primi 5 della classifica pickleball e il link alla pagina completa. */
export function TopPickleball() {
  const [formato, setFormato] = useState<Formato>("doppio");
  const { righe, errore } = useClassificaPubblica(formato, 5);

  // Niente riquadro vuoto in home: se la classifica non c'è, la sezione non compare.
  if (errore || (righe !== null && righe.length === 0)) return null;

  return (
    <section className="py-10 sm:py-12">
      <Container>
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Pickleball</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">Top 5 del club</h2>
            </div>
            <SceltaFormato formato={formato} onChange={setFormato} />
          </div>

          {righe === null ? (
            <div className="mt-4 h-40 animate-pulse rounded-xl bg-slate-100" aria-label="Caricamento classifica" />
          ) : (
            <ol className="mt-4 divide-y divide-slate-100">
              {righe.map((r) => (
                <li key={r.posizione} className="flex items-center gap-3 py-2 text-sm">
                  <span
                    className={
                      r.posizione === 1
                        ? "flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-xs font-bold text-white"
                        : "flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600"
                    }
                  >
                    {r.posizione}
                  </span>
                  <span className="flex-1 font-medium text-slate-900">
                    {r.nome}
                    {r.ospite && <span className="ml-2 text-xs font-normal text-violet-700">ospite</span>}
                  </span>
                  <span className="font-bold tabular-nums text-brand-700">{Math.round(r.rating)}</span>
                </li>
              ))}
            </ol>
          )}

          <Link
            href="/classifica-pickleball"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Vedi la classifica completa <span aria-hidden="true">→</span>
          </Link>
        </div>
      </Container>
    </section>
  );
}
