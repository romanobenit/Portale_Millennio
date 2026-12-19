"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { ImmagineVoucher } from "@/components/voucher/ImmagineVoucher";
import { ETICHETTA_STATO, fetchMieiVoucher, formattaScadenza, type StatoVoucher, type VoucherSocio } from "@/lib/api/voucher";

const COLORE_STATO: Record<StatoVoucher, string> = {
  attivo: "bg-green-100 text-green-800",
  usato: "bg-gray-200 text-gray-700",
  annullato: "bg-red-100 text-red-700",
  scaduto: "bg-amber-100 text-amber-800",
};

export default function MieiVoucherPage() {
  const [voucher, setVoucher] = useState<VoucherSocio[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);

  useEffect(() => {
    fetchMieiVoucher()
      .then(setVoucher)
      .catch((e: unknown) => setErrore(e instanceof Error ? e.message : "Errore di rete"));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">I miei voucher</h1>
        <p className="text-sm text-gray-600">
          Premi vinti nei tornei e nelle iniziative del club. Per usarlo, mostralo in sede: lo staff lo segnerà come usato.
        </p>
      </div>

      {errore ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errore}</p>
      ) : voucher === null ? (
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
      ) : voucher.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
          Non hai voucher al momento. Partecipa ai tornei del club: i premi compariranno qui.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {voucher.map((v) => (
            <div key={v.id} className={clsx("overflow-hidden rounded-xl border border-gray-200 bg-white", v.stato !== "attivo" && "opacity-70")}>
              {v.immagine_url && <ImmagineVoucher url={v.immagine_url} alt={`Voucher: ${v.titolo}`} />}
              <div className="space-y-1 p-4">
                <span className={clsx("inline-block rounded-full px-2 py-0.5 text-xs font-semibold", COLORE_STATO[v.stato])}>
                  {ETICHETTA_STATO[v.stato]}
                  {v.stato === "usato" && v.usato_per ? ` per ${v.usato_per === "ingresso" ? "un ingresso" : "una lezione"}` : ""}
                </span>
                <p className="font-semibold text-gray-900">{v.titolo}</p>
                <p className="text-sm text-gray-700">{v.premio}</p>
                {v.torneo_nome && <p className="text-xs text-gray-500">{v.torneo_nome}</p>}
                <p className="text-xs text-gray-500">
                  {v.stato === "usato" && v.usato_at
                    ? `Usato il ${new Date(v.usato_at).toLocaleDateString("it-IT")}`
                    : `Valido fino al ${formattaScadenza(v.valido_fino_a)}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
