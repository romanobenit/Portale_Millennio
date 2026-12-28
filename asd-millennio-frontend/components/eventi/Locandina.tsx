"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { clsx } from "clsx";
import { urlLocandina } from "@/lib/api/eventi";

/**
 * Locandina di un evento. Cliccandola si apre a tutto schermo; un clic sull'immagine aperta la
 * ingrandisce alla dimensione reale (si scorre per vederla tutta), un altro la riadatta allo schermo.
 * Si chiude con Esc, con la X o cliccando fuori dall'immagine.
 * `intera` la mostra senza ritagli (evidenza); altrimenti è una miniatura ritagliata.
 * Senza `url` (evento senza locandina) mostra l'immagine predefinita a tema pickleball, non ingrandibile.
 */
export const IMMAGINE_EVENTO_PREDEFINITA = "/images/evento-predefinito.svg";

export function Locandina({
  url,
  titolo,
  intera = false,
  className,
}: {
  url: string | null;
  titolo?: string | null;
  intera?: boolean;
  className?: string;
}) {
  if (!url) {
    return (
      <div className={clsx("block shrink-0 overflow-hidden", className)}>
        {/* Decorativa: il titolo e la data dell'evento sono già nel testo accanto */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={IMMAGINE_EVENTO_PREDEFINITA}
          alt=""
          aria-hidden="true"
          className={intera ? "h-auto w-full" : "h-full w-full object-cover object-top"}
        />
      </div>
    );
  }
  return <LocandinaIngrandibile url={url} titolo={titolo} intera={intera} className={className} />;
}

function LocandinaIngrandibile({
  url,
  titolo,
  intera,
  className,
}: {
  url: string;
  titolo?: string | null;
  intera: boolean;
  className?: string;
}) {
  const src = urlLocandina(url);
  const alt = titolo ? `Locandina: ${titolo}` : "Locandina dell'evento";
  const [aperta, setAperta] = useState(false);
  const apri = useRef<HTMLButtonElement>(null);

  const chiudi = useCallback(() => {
    setAperta(false);
    apri.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={apri}
        type="button"
        onClick={() => setAperta(true)}
        title="Ingrandisci la locandina"
        aria-label={`${alt} — ingrandisci`}
        className={clsx("block shrink-0 cursor-zoom-in overflow-hidden", className)}
      >
        {/* Immagine servita dal backend con URL versionato e già ridimensionata: basta <img>. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={intera ? "h-auto w-full" : "h-full w-full object-cover object-top"}
        />
      </button>
      {aperta && <VistaIngrandita src={src} alt={alt} onChiudi={chiudi} />}
    </>
  );
}

function VistaIngrandita({ src, alt, onChiudi }: { src: string; alt: string; onChiudi: () => void }) {
  const [dimensioneReale, setDimensioneReale] = useState(false);
  const chiudiRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChiudi();
    };
    const overflowPrima = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // la pagina sotto non scorre mentre la locandina è aperta
    document.addEventListener("keydown", tasto);
    chiudiRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", tasto);
      document.body.style.overflow = overflowPrima;
    };
  }, [onChiudi]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-[100] bg-black/85"
      onClick={onChiudi}
    >
      <div
        className={clsx(
          "h-full w-full overflow-auto p-4 sm:p-8",
          !dimensioneReale && "flex items-center justify-center",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          onClick={(e) => {
            e.stopPropagation();
            setDimensioneReale((z) => !z);
          }}
          className={clsx(
            "rounded-md shadow-2xl",
            dimensioneReale
              ? "mx-auto max-w-none cursor-zoom-out"
              : "max-h-full max-w-full cursor-zoom-in object-contain",
          )}
        />
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
        <p className="pointer-events-none rounded-md bg-black/60 px-3 py-1.5 text-xs text-white/90">
          {dimensioneReale ? "Clicca l'immagine per adattarla allo schermo" : "Clicca l'immagine per ingrandirla"}
        </p>
        <button
          ref={chiudiRef}
          type="button"
          onClick={onChiudi}
          aria-label="Chiudi"
          className="pointer-events-auto rounded-full bg-white/90 px-3 py-1.5 text-lg font-bold leading-none text-gray-900 shadow hover:bg-white"
        >
          ×
        </button>
      </div>
    </div>,
    document.body,
  );
}
