import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { ServicesWorkspace } from "@/components/services/services-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { getSalonContext } from "@/lib/appointments/context";
import { getServices } from "@/lib/services/queries";
import { isServiceManagerRole } from "@/lib/services/validation";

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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <Skeleton className="h-12 w-64 shrink-0" />
      <Skeleton className="min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesFallback />}>
      <ServicesContent />
    </Suspense>
  );
}
