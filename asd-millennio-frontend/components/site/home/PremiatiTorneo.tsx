"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/site/Container";
import { ImmagineVoucher } from "@/components/voucher/ImmagineVoucher";
import { fetchVoucherHome, type VoucherPubblico } from "@/lib/api/voucher";

/** Home: i premiati dei tornei con voucher ancora valido (grafica + nome abbreviato). Senza premiati non compare. */
export function PremiatiTorneo() {
  const [premiati, setPremiati] = useState<VoucherPubblico[] | null>(null);

  useEffect(() => {
    fetchVoucherHome().then(setPremiati).catch(() => setPremiati([]));
  }, []);

  if (!premiati || premiati.length === 0) return null;

  const tornei = Array.from(new Set(premiati.map((p) => p.torneo_nome).filter(Boolean)));

  return (
    <section className="py-10 sm:py-12">
      <Container>
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Pickleball</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">I premiati del torneo</h2>
          {tornei.length > 0 && <p className="mt-2 text-sm text-slate-600">{tornei.join(" · ")}</p>}
        </div>
        <ul className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-4 lg:grid-cols-4">
          {premiati.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {p.immagine_url ? (
                <ImmagineVoucher url={p.immagine_url} alt={`${p.titolo}: ${p.nome}`} />
              ) : (
                <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-brand-600 to-brand-800 p-4 text-center font-display text-lg font-bold text-white">
                  {p.titolo}
                </div>
              )}
              <div className="p-3 text-center">
                <p className="font-semibold text-slate-900">{p.nome}</p>
                <p className="text-xs text-slate-500">{p.titolo}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
