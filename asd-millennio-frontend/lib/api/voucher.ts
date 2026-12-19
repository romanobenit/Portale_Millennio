import { apiClient } from "./client";

export type StatoVoucher = "attivo" | "usato" | "annullato" | "scaduto";
export type UsoVoucher = "ingresso" | "lezione";

export const PREMIO_PREDEFINITO = "1 ingresso o 1 lezione di pickleball";

export interface VoucherDirigenza {
  id: string;
  titolo: string;
  premio: string;
  torneo_id: string | null;
  torneo_nome: string | null;
  socio_id: string | null;
  ospite_id: string | null;
  destinatario: string;
  valido_fino_a: string;
  visibile_in_home: boolean;
  stato: StatoVoucher;
  usato_per: UsoVoucher | null;
  usato_at: string | null;
  note: string | null;
  immagine_url: string | null;
  created_at: string;
}

export interface VoucherSocio {
  id: string;
  titolo: string;
  premio: string;
  torneo_nome: string | null;
  valido_fino_a: string;
  stato: StatoVoucher;
  usato_per: UsoVoucher | null;
  usato_at: string | null;
  immagine_url: string | null;
}

export interface VoucherPubblico {
  id: string;
  titolo: string;
  premio: string;
  nome: string;
  torneo_nome: string | null;
  valido_fino_a: string;
  immagine_url: string | null;
}

export interface VoucherInput {
  titolo: string;
  premio: string;
  torneo_id: string | null;
  socio_id: string | null;
  ospite_id: string | null;
  valido_fino_a: string;
  visibile_in_home: boolean;
  note: string | null;
}

export type VoucherModifica = Partial<Omit<VoucherInput, "socio_id" | "ospite_id">> & { togli_torneo?: boolean };

/** Le immagini sono servite dal backend con un percorso relativo alla base dell'API. */
export function urlImmagineVoucher(percorso: string): string {
  return `${process.env.NEXT_PUBLIC_API_URL}${percorso}`;
}

export function formattaScadenza(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
}

export const ETICHETTA_STATO: Record<StatoVoucher, string> = {
  attivo: "Da usare",
  usato: "Usato",
  annullato: "Annullato",
  scaduto: "Scaduto",
};

export async function fetchVoucherHome(): Promise<VoucherPubblico[]> {
  const { data } = await apiClient.get<VoucherPubblico[]>("/voucher/home");
  return data;
}

export async function fetchMieiVoucher(): Promise<VoucherSocio[]> {
  const { data } = await apiClient.get<VoucherSocio[]>("/voucher/me");
  return data;
}

export async function fetchVoucherDirigenza(): Promise<VoucherDirigenza[]> {
  const { data } = await apiClient.get<VoucherDirigenza[]>("/dirigenza/voucher");
  return data;
}

export async function creaVoucher(input: VoucherInput): Promise<VoucherDirigenza> {
  const { data } = await apiClient.post<VoucherDirigenza>("/dirigenza/voucher", input);
  return data;
}

export async function modificaVoucher(id: string, input: VoucherModifica): Promise<VoucherDirigenza> {
  const { data } = await apiClient.patch<VoucherDirigenza>(`/dirigenza/voucher/${id}`, input);
  return data;
}

export async function usaVoucher(id: string, usato_per: UsoVoucher): Promise<VoucherDirigenza> {
  const { data } = await apiClient.post<VoucherDirigenza>(`/dirigenza/voucher/${id}/usa`, { usato_per });
  return data;
}

export async function ripristinaVoucher(id: string): Promise<VoucherDirigenza> {
  const { data } = await apiClient.post<VoucherDirigenza>(`/dirigenza/voucher/${id}/ripristina`);
  return data;
}

export async function annullaVoucher(id: string): Promise<VoucherDirigenza> {
  const { data } = await apiClient.post<VoucherDirigenza>(`/dirigenza/voucher/${id}/annulla`);
  return data;
}

export async function caricaImmagineVoucher(id: string, file: File): Promise<VoucherDirigenza> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.put<VoucherDirigenza>(`/dirigenza/voucher/${id}/immagine`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function rimuoviImmagineVoucher(id: string): Promise<VoucherDirigenza> {
  const { data } = await apiClient.delete<VoucherDirigenza>(`/dirigenza/voucher/${id}/immagine`);
  return data;
}
