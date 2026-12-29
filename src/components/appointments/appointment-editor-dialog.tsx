"use client";

import * as React from "react";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { createAppointmentAction, updateAppointmentAction } from "@/lib/appointments/actions";
import { getLocalDateKey, getLocalTimeValue } from "@/lib/appointments/date";
import { formatCurrency } from "@/lib/appointments/format";
import {
  type AgendaAppointment,
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";
import {
  APPOINTMENT_STATUSES,
  INITIAL_AGENDA_STATE,
  type AgendaActionState,
  STATUS_LABELS,
} from "@/lib/appointments/validation";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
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

const statusOptions: SearchableSelectOption[] = APPOINTMENT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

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
        ? await updateAppointmentAction(state, formData)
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
    : (dateKey ?? getLocalDateKey(new Date(), timeZone));
  const initialTime = isEdit
    ? getLocalTimeValue(new Date(appointment.startsAt), timeZone)
    : "09:00";
  const initialStaff = isEdit ? (appointment.staffId ?? "") : (defaultStaffId ?? "");

  const staffOptions: SearchableSelectOption[] = staff.map((member) => ({
    value: member.id,
    label: member.label,
  }));
  const customerOptions: SearchableSelectOption[] = customers.map((customer) => ({
    value: customer.id,
    label: customer.label,
    description: customer.phone ?? undefined,
    keywords: customer.phone ? [customer.phone] : undefined,
  }));
  const serviceOptions: SearchableSelectOption[] = services.map((service) => ({
    value: service.id,
    label: service.name,
    description: `${service.durationMinutes} min · ${formatCurrency(service.price)}`,
  }));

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
          <SheetTitle>{isEdit ? "Modifica appuntamento" : "Nuovo appuntamento"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Aggiorna stato, data, ora, operatore o note dell'appuntamento."
              : "Crea velocemente un appuntamento."}
          </SheetDescription>
        </SheetHeader>

        <form
          key={`${formKey}-${appointment?.id ?? "new"}`}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 px-4"
        >
          {isEdit ? <input type="hidden" name="appointmentId" value={appointment.id} /> : null}

          {state.status !== "idle" && state.message ? (
            <AuthAlert
              status={state.status === "success" ? "success" : "error"}
              message={state.message}
            />
          ) : null}

          {isEdit ? (
            <div className="rounded-lg border bg-muted/20 p-3 text-sm">
              <p className="font-medium">{appointment.customerName}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {appointment.services.map((s) => s.serviceName).join(", ") || "Nessun servizio"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Durata: {appointment.totalDurationMinutes} min ·{" "}
                {formatCurrency(appointment.totalAmount)}
              </p>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="appt-date">Data</Label>
              <Input
                id="appt-date"
                name="date"
                type="date"
                defaultValue={initialDate}
                required
                disabled={isPending}
              />
              {state.fieldErrors?.date ? (
                <p className="text-xs text-destructive">{state.fieldErrors.date}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="appt-time">Ora</Label>
              <Input
                id="appt-time"
                name="startTime"
                type="time"
                defaultValue={initialTime}
                required
                disabled={isPending}
              />
              {state.fieldErrors?.startTime ? (
                <p className="text-xs text-destructive">{state.fieldErrors.startTime}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="appt-staff">Operatore</Label>
            <SearchableSelect
              id="appt-staff"
              name="staffId"
              options={staffOptions}
              defaultValue={initialStaff || null}
              placeholder="Cerca operatore..."
              emptyMessage="Nessun operatore trovato"
              disabled={isPending}
            />
            {state.fieldErrors?.staffId ? (
              <p className="text-xs text-destructive">{state.fieldErrors.staffId}</p>
            ) : null}
          </div>

          {isEdit ? (
            <div className="space-y-1.5">
              <Label htmlFor="appt-status">Stato</Label>
              <SearchableSelect
                id="appt-status"
                name="status"
                options={statusOptions}
                defaultValue={appointment.status}
                disabled={isPending}
              />
              {state.fieldErrors?.status ? (
                <p className="text-xs text-destructive">{state.fieldErrors.status}</p>
              ) : null}
            </div>
          ) : null}

          {!isEdit ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="appt-customer">Cliente</Label>
                <SearchableSelect
                  id="appt-customer"
                  name="customerId"
                  options={customerOptions}
                  placeholder="Cerca per nome o telefono..."
                  emptyMessage="Nessun cliente trovato"
                  disabled={isPending}
                />
                {state.fieldErrors?.customerId ? (
                  <p className="text-xs text-destructive">{state.fieldErrors.customerId}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="appt-services">Servizi</Label>
                <SearchableSelect
                  multiple
                  id="appt-services"
                  name="serviceIds"
                  options={serviceOptions}
                  value={selectedServices}
                  onValueChange={setSelectedServices}
                  placeholder="Cerca e seleziona servizi..."
                  emptyMessage="Nessun servizio trovato"
                  disabled={isPending}
                />
                {state.fieldErrors?.serviceIds ? (
                  <p className="text-xs text-destructive">{state.fieldErrors.serviceIds}</p>
                ) : null}
                {selected.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Totale: {totalDuration} min · {formatCurrency(totalPrice)}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="appt-notes">Note</Label>
            <Textarea
              id="appt-notes"
              name="notes"
              rows={2}
              maxLength={500}
              defaultValue={isEdit ? (appointment.notes ?? "") : ""}
              placeholder="Opzionale"
              disabled={isPending}
            />
            {state.fieldErrors?.notes ? (
              <p className="text-xs text-destructive">{state.fieldErrors.notes}</p>
            ) : null}
          </div>

          <SheetFooter>
            <SheetClose render={<Button variant="outline" type="button" />}>Chiudi</SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="animate-spin" />
                  Salvataggio...
                </>
              ) : isEdit ? (
                "Salva modifiche"
              ) : (
                "Crea"
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
