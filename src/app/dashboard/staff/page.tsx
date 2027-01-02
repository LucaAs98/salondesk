import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { StaffWorkspace } from "@/components/staff/staff-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { getSalonContext } from "@/lib/appointments/context";
import { getStaffWorkspaceData } from "@/lib/staff/queries";
import { isStaffManagerRole } from "@/lib/staff/validation";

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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <Skeleton className="h-12 w-64 shrink-0" />
      <Skeleton className="h-9 w-48 shrink-0" />
      <Skeleton className="min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<StaffFallback />}>
      <StaffContent />
    </Suspense>
  );
}
