import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { AppointmentsWorkspace } from "@/components/appointments/appointments-workspace";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getSalonContext } from "@/lib/appointments/context";
import {
  addDaysToKey,
  getDateWindow,
  normalizeDateKey,
  type AgendaView,
} from "@/lib/appointments/date";
import { formatDateKey } from "@/lib/appointments/format";
import { getAgendaData } from "@/lib/appointments/queries";
import {
  isAppointmentStatus,
  isMembershipRole,
} from "@/lib/appointments/validation";

export const metadata: Metadata = {
  title: "Agenda | SalonDesk",
  description: "Agenda operativa degli appuntamenti del salone.",
};

interface AppointmentsPageProps {
  searchParams: Promise<{
    date?: string;
    view?: string;
    staff?: string;
    status?: string;
  }>;
}

function buildHref(
  date: string,
  view: AgendaView,
  staff?: string,
  status?: string
): string {
  const params = new URLSearchParams({ date, view });
  if (staff) params.set("staff", staff);
  if (status) params.set("status", status);
  return `/dashboard/appointments?${params.toString()}`;
}

async function AppointmentsContent({ searchParams }: AppointmentsPageProps) {
  await io();

  const params = await searchParams;
  const context = await getSalonContext();
  if (!context) {
    redirect("/login");
  }

  const displayName = context.fullName ?? context.userEmail ?? "Utente";
  const role = isMembershipRole(context.role) ? context.role : null;
  const view: AgendaView = params.view === "week" ? "week" : "day";
  const date = normalizeDateKey(params.date);
  const staffFilter = params.staff ?? "";
  const statusFilter = isAppointmentStatus(params.status) ? params.status : "";
  const window = getDateWindow(date, view, context.timezone);
  const data = await getAgendaData(context, window, {
    staffId: staffFilter || undefined,
    status: statusFilter || undefined,
  });

  const displayRange =
    view === "week"
      ? `${formatDateKey(window.startKey, "d MMM")} – ${formatDateKey(
          addDaysToKey(window.startKey, 6),
          "d MMM yyyy"
        )}`
      : formatDateKey(date, "EEEE d MMMM yyyy");

  const prevHref = buildHref(
    addDaysToKey(date, view === "week" ? -7 : -1),
    view,
    staffFilter,
    statusFilter
  );
  const nextHref = buildHref(
    addDaysToKey(date, view === "week" ? 7 : 1),
    view,
    staffFilter,
    statusFilter
  );
  const todayHref = buildHref(data.todayKey, view, staffFilter, statusFilter);
  const dayHref = buildHref(date, "day", staffFilter, statusFilter);
  const weekHref = buildHref(date, "week", staffFilter, statusFilter);

  return (
    <DashboardShell
      salonName={context.salonName}
      salonTimezone={context.timezone}
      role={role}
      userDisplayName={displayName}
      userEmail={context.userEmail}
      title="Agenda"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3">
        <AppointmentsWorkspace
          appointments={data.appointments}
          timeOff={data.timeOff}
          staff={data.staff}
          customers={data.customers}
          services={data.services}
          dateKey={date}
          startKey={window.startKey}
          endKey={window.endKey}
          view={view}
          timeZone={context.timezone}
          prevHref={prevHref}
          nextHref={nextHref}
          todayHref={todayHref}
          dayHref={dayHref}
          weekHref={weekHref}
          displayRange={displayRange}
          staffFilter={staffFilter}
          statusFilter={statusFilter}
        />

        {data.customers.length === 0 || data.services.length === 0 ? (
          <p className="px-1 text-xs text-muted-foreground">
            Per creare appuntamenti servono clienti e servizi attivi.
          </p>
        ) : null}
      </div>
    </DashboardShell>
  );
}

function AppointmentsFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 p-4 sm:p-6">
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-[520px] w-full rounded-xl" />
    </div>
  );
}

export default function AppointmentsPage({
  searchParams,
}: AppointmentsPageProps) {
  return (
    <Suspense fallback={<AppointmentsFallback />}>
      <AppointmentsContent searchParams={searchParams} />
    </Suspense>
  );
}
