import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import {
  CalendarClock,
  CalendarDays,
  Euro,
  MapPin,
  Phone,
  Sparkles,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { getDashboardData } from "@/lib/dashboard/queries";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentStatusBadge } from "@/components/dashboard/status-badge";
import { Badge } from "@/components/ui/badge";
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

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

function formatDayAndTime(
  startsAtIso: string,
  endsAtIso: string,
  timeZone: string
) {
  const start = new Date(startsAtIso);
  const end = new Date(endsAtIso);

  const dayLabel = new Intl.DateTimeFormat("it-IT", {
    timeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(start);

  const timeFormatter = new Intl.DateTimeFormat("it-IT", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  });

  return {
    dayLabel,
    timeRange: `${timeFormatter.format(start)} – ${timeFormatter.format(end)}`,
  };
}

function formatDateRange(
  startsAtIso: string,
  endsAtIso: string,
  timeZone: string
): string {
  const start = new Date(startsAtIso);
  const end = new Date(endsAtIso);

  const dateFormatter = new Intl.DateTimeFormat("it-IT", {
    timeZone,
    day: "2-digit",
    month: "short",
  });

  const startStr = dateFormatter.format(start);
  const endStr = dateFormatter.format(end);

  return startStr === endStr ? startStr : `${startStr} – ${endStr}`;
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

  const { salon, role, kpis, upcomingAppointments, upcomingTimeOff, topServices } =
    data;

  return (
    <DashboardShell
      salonName={salon.name}
      role={role}
      userDisplayName={displayName}
      userEmail={data.user.email}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {salon.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {salon.address ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {salon.address}
                </span>
              ) : null}
              {salon.phone ? (
                <span className="inline-flex items-center gap-1">
                  <Phone className="size-3.5" />
                  {salon.phone}
                </span>
              ) : null}
            </div>
          </div>

          <Badge variant="outline" className="w-fit text-xs">
            Fuso orario: {salon.timezone}
          </Badge>
        </div>

        {/* 4 KPI essenziali */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Appuntamenti oggi
              </CardTitle>
              <CalendarDays className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {kpis.todayAppointmentsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                {kpis.todayConfirmedCount} confermati / completati
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Valore stimato oggi
              </CardTitle>
              <Euro className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(kpis.todayEstimatedRevenue)}
              </div>
              <p className="text-xs text-muted-foreground">
                Esclusi annullati e assenti
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Clienti in archivio
              </CardTitle>
              <Users className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {kpis.totalCustomersCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Anagrafica attiva del salone
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Servizi attivi
              </CardTitle>
              <Sparkles className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {kpis.activeServicesCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Trattamenti disponibili a listino
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Area principale a 2 colonne */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Prossimi appuntamenti */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Prossimi appuntamenti</CardTitle>
              <CardDescription>
                Agenda di oggi e dei prossimi 14 giorni in ordine cronologico.
              </CardDescription>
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
                      const { dayLabel, timeRange } = formatDayAndTime(
                        appointment.startsAt,
                        appointment.endsAt,
                        salon.timezone
                      );
                      const servicesSummary =
                        appointment.services
                          .map((s) =>
                            s.quantity > 1
                              ? `${s.serviceName} ×${s.quantity}`
                              : s.serviceName
                          )
                          .join(", ") || "—";

                      return (
                        <TableRow key={appointment.id}>
                          <TableCell className="whitespace-nowrap">
                            <div className="font-medium capitalize">
                              {dayLabel}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {timeRange}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.customerName}
                            </div>
                            <div className="text-xs text-muted-foreground md:hidden">
                              {servicesSummary}
                            </div>
                          </TableCell>
                          <TableCell className="hidden max-w-[220px] truncate text-sm text-muted-foreground md:table-cell">
                            {servicesSummary}
                          </TableCell>
                          <TableCell className="text-right font-medium whitespace-nowrap">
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

          {/* Colonna destra: Servizi richiesti & Assenze */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    Servizi più richiesti
                  </CardTitle>
                  <TrendingUp className="size-4 text-muted-foreground" />
                </div>
                <CardDescription>
                  Basato sugli appuntamenti registrati.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topServices.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nessun dato sui servizi disponibile.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {topServices.map((service) => (
                      <li
                        key={service.name}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{service.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {service.bookingsCount}{" "}
                            {service.bookingsCount === 1
                              ? "prenotazione"
                              : "prenotazioni"}
                          </p>
                        </div>
                        <span className="shrink-0 font-medium tabular-nums">
                          {formatCurrency(service.totalRevenue)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    Prossime assenze e ferie
                  </CardTitle>
                  <CalendarClock className="size-4 text-muted-foreground" />
                </div>
                <CardDescription>
                  Periodi di indisponibilità programmati.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {upcomingTimeOff.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nessuna assenza o chiusura programmata.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {upcomingTimeOff.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-0.5 rounded-lg border bg-muted/40 px-3 py-2 text-sm"
                      >
                        <span className="font-medium">
                          {formatDateRange(
                            item.startsAt,
                            item.endsAt,
                            salon.timezone
                          )}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.reason ?? "Assenza programmata"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 w-full rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 w-full rounded-xl" />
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
