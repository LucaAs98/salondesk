import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { StaffWorkspace } from "@/components/staff/staff-workspace";
import { getSalonContext } from "@/lib/appointments/context";
import { getStaffWorkspaceData } from "@/lib/staff/queries";
import { isStaffManagerRole } from "@/lib/staff/validation";
import { PageLoadingFallback } from "@/components/ui/loading-overlay";

export const metadata: Metadata = {
  title: "Dipendenti | SalonDesk",
  description: "Orari e assenze dei dipendenti del salone.",
};

async function StaffContent() {
  await io();

  const context = await getSalonContext();
  if (!context) {
    redirect("/login");
  }

  const data = await getStaffWorkspaceData(context.salonId);

  return (
    <StaffWorkspace
      members={data.members}
      schedules={data.schedules}
      timeOff={data.timeOff}
      currentMembershipId={context.membershipId}
      canManage={isStaffManagerRole(context.role)}
      timezone={context.timezone}
      salonName={context.salonName}
      nowIso={new Date().toISOString()}
    />
  );
}

function StaffFallback() {
  return (
    <PageLoadingFallback
      title="Dipendenti"
      messages={[
        "Caricamento dipendenti...",
        "Recupero orari e assenze...",
        "Preparazione interfaccia...",
      ]}
    />
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<StaffFallback />}>
      <StaffContent />
    </Suspense>
  );
}
