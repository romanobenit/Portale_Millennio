import type { Metadata } from "next";
import { Suspense } from "react";
import { SceltaAccesso } from "@/components/auth/SceltaAccesso";

export const metadata: Metadata = {
  title: "Accedi o registrati",
  description: "Entra nell'area soci della Polisportiva Millennio o crea il tuo account per iscriverti.",
  alternates: { canonical: "/accesso" },
  robots: { index: false, follow: true },
};

export default function AccessoPage() {
  return (
    <Suspense>
      <SceltaAccesso />
    </Suspense>
  );
}
