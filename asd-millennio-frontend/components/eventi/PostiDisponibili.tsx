import { clsx } from "clsx";

/**
 * Sito pubblico e area soci: solo i posti ancora liberi, mai quanti partecipano
 * (il contatore delle presenze resta alla dirigenza, vedi ContatorePresenze).
 */
export function PostiDisponibili({
  postiLiberi,
  completo,
  tono = "chiaro",
}: {
  postiLiberi: number;
  completo: boolean;
  tono?: "chiaro" | "scuro";
}) {
  const scuro = tono === "scuro";
  if (completo || postiLiberi <= 0) {
    return (
      <p className={clsx("text-sm font-semibold", scuro ? "text-amber-200" : "text-amber-700")}>
        Posti esauriti · lista d&apos;attesa aperta
      </p>
    );
  }
  return (
    <p className={clsx("text-sm", scuro ? "text-white/90" : "text-slate-600")}>
      <span className={clsx("text-lg font-bold tabular-nums", scuro ? "text-white" : "text-slate-900")}>
        {postiLiberi}
      </span>{" "}
      {postiLiberi === 1 ? "posto disponibile" : "posti disponibili"}
    </p>
  );
}
