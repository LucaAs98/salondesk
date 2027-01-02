import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { CustomersWorkspace } from "@/components/customers/customers-workspace";
import { getSalonContext } from "@/lib/appointments/context";
import { getCustomers } from "@/lib/customers/queries";
import { PageLoadingFallback } from "@/components/ui/loading-overlay";

export const metadata: Metadata = {
  title: "Clienti | SalonDesk",
  description: "Anagrafica clienti del salone.",
};

async function CustomersContent() {
  await io();

  const context = await getSalonContext();
  if (!context) {
    redirect("/login");
  }

  const customers = await getCustomers(context.salonId);

  return <CustomersWorkspace customers={customers} salonName={context.salonName} />;
}

function CustomersFallback() {
  return (
    <PageLoadingFallback
      title="Clienti"
      messages={[
        "Caricamento anagrafica...",
        "Recupero contatti e note...",
        "Preparazione elenco...",
      ]}
    />
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<CustomersFallback />}>
      <CustomersContent />
    </Suspense>
  );
}
