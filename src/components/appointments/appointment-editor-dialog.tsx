"use client";

import * as React from "react";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { createAppointmentAction, rescheduleAppointmentAction } from "@/lib/appointments/actions";
import { getLocalDateKey, getLocalTimeValue } from "@/lib/appointments/date";
import { formatCurrency } from "@/lib/appointments/format";
import {
  type AgendaAppointment,
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";
import {
  CREATABLE_APPOINTMENT_STATUSES,
  INITIAL_AGENDA_STATE,
  type AgendaActionState,
  STATUS_LABELS,
} from "@/lib/appointments/validation";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  appointment: AgendaAppointment | null;
  dateKey?: string;
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  staff: AgendaStaff[];
  defaultStaffId?: string;
  timeZone: string;
}

const selectClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function AppointmentEditorDialog({
  open,
  onOpenChange,
  mode,
  appointment,
  dateKey,
  customers,
  services,
  staff,
  defaultStaffId,
  timeZone,
}: Props) {
  const [selectedServices, setSelectedServices] = React.useState<string[]>([]);
  const [formKey, setFormKey] = React.useState(0);
  const [state, setState] = React.useState<AgendaActionState>(INITIAL_AGENDA_STATE);
  const [isPending, startTransition] = useTransition();

  const isEdit = mode === "edit" && appointment;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = isEdit
        ? await rescheduleAppointmentAction(state, formData)
        : await createAppointmentAction(state, formData);
      setState(result);
      if (result.status === "success") {
        onOpenChange(false);
      }
    });
  }

  const selected = services.filter((service) => selectedServices.includes(service.id));
  const totalPrice = selected.reduce((sum, service) => sum + service.price, 0);
  const totalDuration = selected.reduce((sum, service) => sum + service.durationMinutes, 0);

  const initialDate = isEdit
    ? getLocalDateKey(new Date(appointment.startsAt), timeZone)
    : dateKey ?? getLocalDateKey(new Date(), timeZone);
  const initialTime = isEdit
    ? getLocalTimeValue(new Date(appointment.startsAt), timeZone)
    : "09:00";
  const initialStaff = isEdit ? appointment.staffId ?? "" : defaultStaffId ?? "";

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) {
          setState(INITIAL_AGENDA_STATE);
          setSelectedServices([]);
          setFormKey((k) => k + 1);
        }
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Sposta appuntamento" : "Nuovo appuntamento"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Cambia giorno, ora o operatore. Controlliamo subito le sovrapposizioni."
              : "Crea velocemente un appuntamento."}
          </SheetDescription>
        </SheetHeader>

        <form key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-4 px-4">
          {isEdit ? <input type="hidden" name="appointmentId" value={appointment.id} /> : null}

          {state.status !== "idle" && state.message ? (
            <AuthAlert status={state.status === "success" ? "success" : "error"} message={state.message} />
          ) : null}

          {isEdit ? (
            <div className="rounded-lg border bg-muted/20 p-3 text-sm">
              <p className="font-medium">{appointment.customerName}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {appointment.services.map((s) => s.serviceName).join(", ") || "Nessun servizio"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Durata: {appointment.totalDurationMinutes} min · {formatCurrency(appointment.totalAmount)}
              </p>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="appt-date">Data</Label>
              <Input id="appt-date" name="date" type="date" defaultValue={initialDate} required disabled={isPending} />
              {state.fieldErrors?.date ? <p className="text-xs text-destructive">{state.fieldErrors.date}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="appt-time">Ora</Label>
              <Input id="appt-time" name="startTime" type="time" defaultValue={initialTime} required disabled={isPending} />
              {state.fieldErrors?.startTime ? <p className="text-xs text-destructive">{state.fieldErrors.startTime}</p> : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="appt-staff">Operatore</Label>
            <select id="appt-staff" name="staffId" defaultValue={initialStaff} required disabled={isPending} className={selectClassName}>
              <option value="">Seleziona</option>
              {staff.map((member) => (
                <option key={member.id} value={member.id}>{member.label}</option>
              ))}
            </select>
            {state.fieldErrors?.staffId ? <p className="text-xs text-destructive">{state.fieldErrors.staffId}</p> : null}
          </div>

          {!isEdit ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="appt-customer">Cliente</Label>
                <select id="appt-customer" name="customerId" required disabled={isPending} className={selectClassName}>
                  <option value="">Seleziona cliente</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.label}{customer.phone ? ` · ${customer.phone}` : ""}
                    </option>
                  ))}
                </select>
                {state.fieldErrors?.customerId ? <p className="text-xs text-destructive">{state.fieldErrors.customerId}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="appt-status">Stato</Label>
                <select
                  id="appt-status"
                  name="status"
                  defaultValue={CREATABLE_APPOINTMENT_STATUSES[0]}
                  disabled={isPending}
                  className={selectClassName}
                >
                  {CREATABLE_APPOINTMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Servizi</legend>
                <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border bg-muted/20 p-2">
                  {services.map((service) => (
                    <label key={service.id} className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted">
                      <input
                        type="checkbox"
                        name="serviceIds"
                        value={service.id}
                        checked={selectedServices.includes(service.id)}
                        disabled={isPending}
                        onChange={(event) => {
                          setSelectedServices((current) =>
                            event.target.checked ? [...current, service.id] : current.filter((id) => id !== service.id)
                          );
                        }}
                        className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{service.name}</span>
                        <span className="block text-xs text-muted-foreground">{service.durationMinutes} min · {formatCurrency(service.price)}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {state.fieldErrors?.serviceIds ? <p className="text-xs text-destructive">{state.fieldErrors.serviceIds}</p> : null}
                {selected.length > 0 ? <p className="text-xs text-muted-foreground">Totale: {totalDuration} min · {formatCurrency(totalPrice)}</p> : null}
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="appt-notes">Note</Label>
                <textarea
                  id="appt-notes"
                  name="notes"
                  rows={2}
                  maxLength={500}
                  placeholder="Opzionale"
                  disabled={isPending}
                  className="flex w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                />
              </div>
            </>
          ) : null}

          <SheetFooter>
            <SheetClose render={<Button variant="outline" type="button" />}>Chiudi</SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? <><Loader2 className="animate-spin" />Salvataggio...</> : isEdit ? "Sposta" : "Crea"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
