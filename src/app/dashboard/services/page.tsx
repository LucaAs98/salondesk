import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { ServicesWorkspace } from "@/components/services/services-workspace";
import { getSalonContext } from "@/lib/appointments/context";
import { getServices } from "@/lib/services/queries";
import { isServiceManagerRole } from "@/lib/services/validation";
import { PageLoadingFallback } from "@/components/ui/loading-overlay";

export const metadata: Metadata = {
  title: "Servizi | SalonDesk",
  description: "Listino dei servizi del salone.",
};

async function ServicesContent() {
  await io();

  const context = await getSalonContext();
  if (!context) {
    redirect("/login");
  }

  const services = await getServices(context.salonId);

  return (
    <ServicesWorkspace
      services={services}
      salonName={context.salonName}
      canManage={isServiceManagerRole(context.role)}
    />
  );
}

function ServicesFallback() {
  return (
    <PageLoadingFallback
      title="Servizi"
      messages={[
        "Caricamento listino servizi...",
        "Recupero prezzi e durate...",
        "Preparazione interfaccia...",
      ]}
    />
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesFallback />}>
      <ServicesContent />
    </Suspense>
  );
}
