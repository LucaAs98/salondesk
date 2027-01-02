import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { CustomersWorkspace } from "@/components/customers/customers-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { getSalonContext } from "@/lib/appointments/context";
import { getCustomers } from "@/lib/customers/queries";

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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <Skeleton className="h-12 w-64 shrink-0" />
      <Skeleton className="min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<CustomersFallback />}>
      <CustomersContent />
    </Suspense>
  );
}
