import { clsx } from "clsx";
import { urlImmagineVoucher } from "@/lib/api/voucher";

/** Grafica del voucher (servita dal backend, URL versionato e già ridimensionata): apre l'originale. */
export function ImmagineVoucher({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const src = urlImmagineVoucher(url);
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" title="Apri l'immagine" className={clsx("block overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="h-auto w-full" />
    </a>
  );
}
