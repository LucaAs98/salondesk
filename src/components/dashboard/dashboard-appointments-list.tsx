"use client";

import { useState } from "react";
import { getLocalDateKey } from "@/lib/appointments/date";
import { formatAppointmentRange, formatCurrency, formatDateKey } from "@/lib/appointments/format";
import {
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";
import type { DashboardAppointment } from "@/lib/dashboard/queries";
import { DashboardAppointmentActions } from "@/components/dashboard/dashboard-appointment-actions";
import { AppointmentStatusBadge } from "@/components/dashboard/status-badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DashboardAppointmentsListProps {
  appointments: DashboardAppointment[];
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  staff: AgendaStaff[];
  timeZone: string;
  myStaffId: string | null;
}

export function DashboardAppointmentsList({
  appointments,
  customers,
  services,
  staff,
  timeZone,
  myStaffId,
}: DashboardAppointmentsListProps) {
  const [onlyMine, setOnlyMine] = useState(false);

  const visibleAppointments = onlyMine
    ? appointments.filter((appointment) => appointment.staffId === myStaffId)
    : appointments;

  const staffLabels = new Map(staff.map((member) => [member.id, member.label]));

  return (
    <>
      {myStaffId ? (
        <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
          <Switch
            id="only-mine"
            size="sm"
            checked={onlyMine}
            onCheckedChange={(checked) => setOnlyMine(Boolean(checked))}
          />
          <Label htmlFor="only-mine" className="text-xs text-muted-foreground">
            Solo i miei appuntamenti
          </Label>
        </div>
      ) : null}

      {visibleAppointments.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center px-4">
          <p className="text-center text-sm text-muted-foreground">
            {onlyMine
              ? "Nessun tuo appuntamento in programma oggi."
              : "Nessun altro appuntamento in programma oggi."}
          </p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <Table containerClassName="overflow-visible">
            <TableHeader className="sticky top-0 z-10 bg-card [&_th]:h-9">
              <TableRow>
                <TableHead>Data e ora</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Operatore</TableHead>
                <TableHead className="hidden md:table-cell">Servizi</TableHead>
                <TableHead className="text-right">Importo</TableHead>
                <TableHead className="text-right">Stato</TableHead>
                <TableHead className="w-0 text-right">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="[&_td]:py-1">
              {visibleAppointments.map((appointment) => {
                const dayKey = getLocalDateKey(new Date(appointment.startsAt), timeZone);
                const servicesSummary =
                  appointment.services
                    .map((service) =>
                      service.quantity > 1
                        ? `${service.serviceName} ×${service.quantity}`
                        : service.serviceName,
                    )
                    .join(", ") || "—";

                return (
                  <TableRow key={appointment.id}>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium capitalize">
                        {formatDateKey(dayKey, undefined, timeZone)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatAppointmentRange(appointment.startsAt, appointment.endsAt, timeZone)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{appointment.customerName}</div>
                      <div className="max-w-[180px] truncate text-xs text-muted-foreground md:hidden">
                        {servicesSummary}
                      </div>
                    </TableCell>
                    <TableCell className="hidden max-w-[140px] truncate text-sm text-muted-foreground md:table-cell">
                      {appointment.staffId
                        ? (staffLabels.get(appointment.staffId) ?? "Da assegnare")
                        : "Da assegnare"}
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
                    <TableCell className="text-right">
                      <DashboardAppointmentActions
                        appointment={appointment}
                        customers={customers}
                        services={services}
                        staff={staff}
                        timeZone={timeZone}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
