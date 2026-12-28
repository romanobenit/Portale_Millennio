import { clsx } from "clsx";

/** Etichetta degli eventi di tipo torneo. */
export function BadgeTorneo({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-800",
        className,
      )}
    >
      Torneo
    </span>
  );
}
