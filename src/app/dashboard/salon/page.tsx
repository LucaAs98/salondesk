import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { SalonSettings } from "@/components/salon/salon-settings";
import { getSalonContext } from "@/lib/appointments/context";
import { getSalonClosures } from "@/lib/salon/closures-queries";
import { PageLoadingFallback } from "@/components/ui/loading-overlay";

export const metadata: Metadata = {
  title: "Salone | SalonDesk",
  description: "Gestione dei dati del salone attivo.",
};

async function SalonContent() {
  await io();

  const context = await getSalonContext();
  if (!context) {
    redirect("/login");
  }
  if (context.role !== "OWNER" && context.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const closures = await getSalonClosures(context.salonId);

  return (
    <SalonSettings
      salon={{
        name: context.salonName,
        address: context.salonAddress,
        phone: context.salonPhone,
        email: context.salonEmail,
      }}
      timezone={context.timezone}
      initialClosures={closures}
    />
  );
}

function SalonFallback() {
  return (
    <PageLoadingFallback
      title="Salone"
      messages={[
        "Caricamento dati salone...",
        "Recupero chiusure programmate...",
        "Quasi pronto...",
      ]}
    />
  );
}

export default function SalonPage() {
  return (
    <Suspense fallback={<SalonFallback />}>
      <SalonContent />
    </Suspense>
  );
}
