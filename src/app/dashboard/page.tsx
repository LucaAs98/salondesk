import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, Clock, Euro, Store, type LucideIcon } from "lucide-react";
import { formatCurrency } from "@/lib/appointments/format";
import { getLocalDateKey } from "@/lib/appointments/date";
import { getDashboardData } from "@/lib/dashboard/queries";
import { DashboardAppointmentsList } from "@/components/dashboard/dashboard-appointments-list";
import { DashboardQuickActions } from "@/components/dashboard/dashboard-quick-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Dashboard | SalonDesk",
  description: "Panoramica operativa del salone SalonDesk.",
};

function formatCountdown(minutes: number): string {
  if (minutes <= 0) {
    return "Chiuso per oggi";
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `Mancano ${rest} min`;
  }
  return rest > 0 ? `Mancano ${hours}h ${rest}m` : `Mancano ${hours}h`;
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card size="sm" className="min-w-0 py-0">
      <CardContent className="flex items-center gap-2.5 px-3 py-2.5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-3.5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
          <p className="truncate text-sm font-semibold tabular-nums tracking-tight">{value}</p>
          <p className="hidden truncate text-[10px] text-muted-foreground/80 lg:block">{hint}</p>
        </div>
      </CardContent>
    </Card>
  );
}

async function DashboardContent() {
  await io();

  const data = await getDashboardData();
  if (!data) {
    redirect("/login");
  }

  const displayName = data.user.fullName ?? data.user.email ?? "Utente";

  if (!data.salon) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
                <Store className="size-4 text-muted-foreground" />
              </div>
              <div>
                <CardTitle>Nessun salone associato</CardTitle>
                <CardDescription>
                  Il tuo account è autenticato come {displayName}, ma non è ancora collegato a un
                  salone attivo.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Per l&apos;ambiente dimostrativo locale, esegui il seed di SalonDesk dopo aver creato
              l&apos;utente proprietario oppure associa una membership attiva al tuo profilo.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { salon, stats, upcomingAppointments, options } = data;
  const todayKey = getLocalDateKey(new Date(), salon.timezone);
  const firstName = displayName.split(" ")[0] ?? displayName;
  const myStaffId = options.staff.find((member) => member.isCurrentUser)?.id ?? null;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3 sm:gap-4">
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Ciao, {firstName}</h1>
          <p className="text-sm text-muted-foreground">
            Ecco i prossimi appuntamenti e le azioni rapide di {salon.name}.
          </p>
        </div>

        <DashboardQuickActions
          customers={options.customers}
          services={options.services}
          staff={options.staff}
          dateKey={todayKey}
          timeZone={salon.timezone}
        />
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
        <StatCard
          icon={CalendarDays}
          label="Appuntamenti oggi"
          value={String(stats.todayAppointmentsCount)}
          hint={`${stats.todayCompletedCount} completati`}
        />
        <StatCard
          icon={Clock}
          label="Chiusura salone"
          value={stats.closingTime}
          hint={formatCountdown(stats.minutesUntilClosing)}
        />
        <StatCard
          icon={Euro}
          label="Incassi previsti oggi"
          value={formatCurrency(stats.todayEstimatedRevenue)}
          hint="Esclusi annullati e assenti"
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <Card className="flex min-h-0 min-w-0 flex-1 flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Prossimi appuntamenti</CardTitle>
                <CardDescription>I prossimi 10 appuntamenti di oggi.</CardDescription>
              </div>
              <Link
                href="/dashboard/appointments"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Apri agenda
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden px-0">
            <DashboardAppointmentsList
              appointments={upcomingAppointments}
              customers={options.customers}
              services={options.services}
              staff={options.staff}
              timeZone={salon.timezone}
              myStaffId={myStaffId}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-4 overflow-hidden">
      <Skeleton className="h-10 w-64 shrink-0" />
      <div className="grid shrink-0 grid-cols-3 gap-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
      <Skeleton className="min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
