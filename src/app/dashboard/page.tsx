import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Clock,
  Euro,
  Store,
  type LucideIcon,
} from "lucide-react";
import { formatAppointmentRange, formatCurrency, formatDateKey } from "@/lib/appointments/format";
import { getLocalDateKey } from "@/lib/appointments/date";
import { getDashboardData } from "@/lib/dashboard/queries";
import { DashboardQuickActions } from "@/components/dashboard/dashboard-quick-actions";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentStatusBadge } from "@/components/dashboard/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
    <Card size="sm">
      <CardContent className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tabular-nums tracking-tight">
            {value}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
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
      <DashboardShell
        salonName={null}
        role={null}
        userDisplayName={displayName}
        userEmail={data.user.email}
      >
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
                    Il tuo account è autenticato come {displayName}, ma non è
                    ancora collegato a un salone attivo.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Per l&apos;ambiente dimostrativo locale, esegui il seed di
                SalonDesk dopo aver creato l&apos;utente proprietario oppure
                associa una membership attiva al tuo profilo.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  const { salon, role, stats, upcomingAppointments, options } = data;
  const todayKey = getLocalDateKey(new Date(), salon.timezone);
  const firstName = displayName.split(" ")[0] ?? displayName;

  return (
    <DashboardShell
      salonName={salon.name}
      salonAddress={salon.address}
      salonPhone={salon.phone}
      salonTimezone={salon.timezone}
      role={role}
      userDisplayName={displayName}
      userEmail={data.user.email}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              Ciao, {firstName}
            </h1>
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

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="min-w-0">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>Prossimi appuntamenti</CardTitle>
                  <CardDescription>
                    Agenda di oggi e dei prossimi 14 giorni.
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/appointments"
                  className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Apri agenda →
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nessun appuntamento programmato nei prossimi 14 giorni.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data e ora</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Servizi
                      </TableHead>
                      <TableHead className="text-right">Importo</TableHead>
                      <TableHead className="text-right">Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcomingAppointments.map((appointment) => {
                      const dayKey = getLocalDateKey(
                        new Date(appointment.startsAt),
                        salon.timezone
                      );
                      const servicesSummary =
                        appointment.services
                          .map((service) =>
                            service.quantity > 1
                              ? `${service.serviceName} ×${service.quantity}`
                              : service.serviceName
                          )
                          .join(", ") || "—";

                      return (
                        <TableRow key={appointment.id}>
                          <TableCell className="whitespace-nowrap">
                            <div className="font-medium capitalize">
                              {formatDateKey(dayKey, undefined, salon.timezone)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {formatAppointmentRange(
                                appointment.startsAt,
                                appointment.endsAt,
                                salon.timezone
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.customerName}
                            </div>
                            <div className="max-w-[180px] truncate text-xs text-muted-foreground md:hidden">
                              {servicesSummary}
                            </div>
                          </TableCell>
                          <TableCell className="hidden max-w-[220px] truncate text-sm text-muted-foreground md:table-cell">
                            {servicesSummary}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                            {formatCurrency(appointment.totalAmount)}
                          </TableCell>
                          <TableCell className="text-right">
                            <AppointmentStatusBadge status={appointment.status} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <aside className="flex flex-col gap-4">
            <StatCard
              icon={CalendarDays}
              label="Appuntamenti oggi"
              value={String(stats.todayAppointmentsCount)}
              hint={`${stats.todayConfirmedCount} confermati o completati`}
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
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Skeleton className="h-96 w-full rounded-xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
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
