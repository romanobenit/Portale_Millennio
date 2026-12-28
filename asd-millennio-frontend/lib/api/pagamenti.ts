import { apiClient } from "./client";

export type TipoPagamento = "quota_tessera" | "rata_corso";
export type Periodicita = "unica" | "mensile" | "trimestrale" | "semestrale" | "annuale";
export type MetodoPagamento = "contanti" | "bonifico" | "pos" | "assegno" | "altro";
export type StatoPagamento = "da_pagare" | "in_ritardo" | "pagato" | "annullato";

export const ETICHETTE_TIPO: Record<TipoPagamento, string> = {
  quota_tessera: "Quota tessera",
  rata_corso: "Rata corso",
};
export const ETICHETTE_PERIODICITA: Record<Periodicita, string> = {
  unica: "Una tantum",
  mensile: "Mensile",
  trimestrale: "Trimestrale",
  semestrale: "Semestrale",
  annuale: "Annuale",
};
export const MESI_PERIODICITA: Record<Periodicita, number> = {
  unica: 0, mensile: 1, trimestrale: 3, semestrale: 6, annuale: 12,
};
export const ETICHETTE_METODO: Record<string, string> = {
  contanti: "Contanti",
  bonifico: "Bonifico",
  pos: "POS / carta",
  assegno: "Assegno",
  altro: "Altro",
  online: "Online (Stripe)",
};

export interface PagamentoRiga {
  id: string;
  origine: "registro" | "online"; // online = quota pagata con Stripe, sola lettura
  socio_id: string;
  nome: string;
  cognome: string;
  is_minor: boolean;
  tipo: TipoPagamento;
  sport: string;
  numero_tessera: string | null;
  periodicita: Periodicita;
  periodo_inizio: string;
  periodo_fine: string;
  scadenza: string;
  importo_eur: string;
  stato: StatoPagamento;
  metodo: string | null;
  pagato_il: string | null;
  note: string | null;
}

export interface PagamentiPagina {
  items: PagamentoRiga[];
  total: number;
  page: number;
  limit: number;
  riepilogo: {
    incassato_eur: string;
    pagati: number;
    da_incassare_eur: string;
    da_pagare: number;
    in_ritardo_eur: string;
    in_ritardo: number;
  };
}

export interface FiltriPagamenti {
  q?: string;
  tipo?: TipoPagamento | "";
  sport?: string;
  stato?: StatoPagamento | "";
  dal?: string;
  al?: string;
  page?: number;
  limit?: number;
}

export interface NuovoPagamento {
  socio_id: string;
  tipo: TipoPagamento;
  sport: string;
  tessera_id?: string | null;
  periodicita: Periodicita;
  periodo_inizio: string;
  periodo_fine: string;
  scadenza: string;
  importo_eur: string;
  note?: string | null;
  rate?: number;
  pagato?: { metodo: MetodoPagamento; pagato_il: string } | null;
}

export interface ModificaPagamento {
  sport?: string;
  periodicita?: Periodicita;
  periodo_inizio?: string;
  periodo_fine?: string;
  scadenza?: string;
  importo_eur?: string;
  note?: string | null;
  stato?: "da_pagare" | "pagato" | "annullato";
  metodo?: MetodoPagamento;
  pagato_il?: string;
}

export async function fetchPagamenti(f: FiltriPagamenti): Promise<PagamentiPagina> {
  const params: Record<string, string | number> = { page: f.page ?? 1, limit: f.limit ?? 50 };
  for (const k of ["q", "tipo", "sport", "stato", "dal", "al"] as const) {
    const v = f[k]?.toString().trim();
    if (v) params[k] = v;
  }
  const { data } = await apiClient.get<PagamentiPagina>("/dirigenza/pagamenti", { params });
  return data;
}

export async function registraPagamento(p: NuovoPagamento): Promise<string[]> {
  const { data } = await apiClient.post<{ ids: string[] }>("/dirigenza/pagamenti", p);
  return data.ids;
}

export async function modificaPagamento(id: string, m: ModificaPagamento): Promise<void> {
  await apiClient.patch(`/dirigenza/pagamenti/${id}`, m);
}

/** Come sul server: a fine mese resta a fine mese. */
export function aggiungiMesi(iso: string, mesi: number): string {
  const [a, m, g] = iso.split("-").map(Number);
  const ultimo = (anno: number, mese0: number) => new Date(Date.UTC(anno, mese0 + 1, 0)).getUTCDate();
  const tot = m - 1 + mesi;
  const anno = a + Math.floor(tot / 12);
  const mese0 = ((tot % 12) + 12) % 12;
  const giorno = g === ultimo(a, m - 1) ? ultimo(anno, mese0) : Math.min(g, ultimo(anno, mese0));
  return `${anno}-${String(mese0 + 1).padStart(2, "0")}-${String(giorno).padStart(2, "0")}`;
}

/** Fine del periodo che inizia in `inizio` e dura un periodo della periodicità scelta. */
export function finePeriodo(inizio: string, periodicita: Periodicita): string {
  const mesi = MESI_PERIODICITA[periodicita];
  if (!mesi || !inizio) return inizio;
  const d = new Date(`${aggiungiMesi(inizio, mesi)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
