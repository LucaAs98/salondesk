"use client";

import * as React from "react";
import { useTransition } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { createAppointmentAction } from "@/lib/appointments/actions";
import {
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";
import {
  INITIAL_AGENDA_STATE,
  type AgendaActionState,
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
  SheetTrigger,
} from "@/components/ui/sheet";

interface CreateAppointmentSheetProps {
  date: string;
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  staff: AgendaStaff[];
  defaultStaffId?: string;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

export function CreateAppointmentSheet({
  date,
  customers,
  services,
  staff,
  defaultStaffId,
}: CreateAppointmentSheetProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedServices, setSelectedServices] = React.useState<string[]>([]);
  const [formKey, setFormKey] = React.useState(0);
  const [state, setState] = React.useState<AgendaActionState>(
    INITIAL_AGENDA_STATE
  );
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await createAppointmentAction(state, formData);
      setState(result);

      if (result.status === "success") {
        setOpen(false);
        setSelectedServices([]);
        setFormKey((current) => current + 1);
      }
    });
  }

  const selected = services.filter((service) =>
    selectedServices.includes(service.id)
  );
  const totalPrice = selected.reduce((sum, service) => sum + service.price, 0);
  const totalDuration = selected.reduce(
    (sum, service) => sum + service.durationMinutes,
    0
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setSelectedServices([]);
          setState(INITIAL_AGENDA_STATE);
          setFormKey((current) => current + 1);
        }
      }}
    >
      <SheetTrigger render={<Button />}>
        <CalendarPlus />
        Nuovo appuntamento
      </SheetTrigger>

      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Nuovo appuntamento</SheetTitle>
          <SheetDescription>
            Crea una prenotazione multi-servizio. Durata e importo vengono
            calcolati dal listino attivo.
          </SheetDescription>
        </SheetHeader>

        <form
          key={formKey}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 px-4"
        >
          {state.status !== "idle" && state.message ? (
            <AuthAlert
              status={state.status === "success" ? "success" : "error"}
              message={state.message}
            />
          ) : null}

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="appointment-date">Data</Label>
              <Input
                id="appointment-date"
                name="date"
                type="date"
                defaultValue={date}
                required
                disabled={isPending}
                aria-invalid={Boolean(state.fieldErrors?.date)}
              />
              {state.fieldErrors?.date ? (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.date}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appointment-start">Ora di inizio</Label>
              <Input
                id="appointment-start"
                name="startTime"
                type="time"
                defaultValue="09:00"
                required
                disabled={isPending}
                aria-invalid={Boolean(state.fieldErrors?.startTime)}
              />
              {state.fieldErrors?.startTime ? (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.startTime}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="appointment-customer">Cliente</Label>
            <select
              id="appointment-customer"
              name="customerId"
              required
              disabled={isPending}
              className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-invalid={Boolean(state.fieldErrors?.customerId)}
            >
              <option value="">Seleziona un cliente</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.label}
                  {customer.phone ? ` · ${customer.phone}` : ""}
                </option>
              ))}
            </select>
            {state.fieldErrors?.customerId ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.customerId}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="appointment-staff">Collaboratore</Label>
              <select
                id="appointment-staff"
                name="staffId"
                required
                disabled={isPending}
                defaultValue={defaultStaffId ?? ""}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-invalid={Boolean(state.fieldErrors?.staffId)}
              >
                <option value="">Seleziona</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.label}
                  </option>
                ))}
              </select>
              {state.fieldErrors?.staffId ? (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.staffId}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appointment-status">Stato iniziale</Label>
              <select
                id="appointment-status"
                name="status"
                defaultValue="SCHEDULED"
                disabled={isPending}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="SCHEDULED">Programmato</option>
                <option value="CONFIRMED">Confermato</option>
              </select>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Servizi</legend>
            <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border bg-muted/20 p-2">
              {services.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nessun servizio attivo disponibile.
                </p>
              ) : (
                services.map((service) => (
                  <label
                    key={service.id}
                    className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      name="serviceIds"
                      value={service.id}
                      checked={selectedServices.includes(service.id)}
                      disabled={isPending}
                      onChange={(event) => {
                        setSelectedServices((current) =>
                          event.target.checked
                            ? [...current, service.id]
                            : current.filter((id) => id !== service.id)
                        );
                      }}
                      className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {service.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {service.durationMinutes} min · {formatCurrency(service.price)}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
            {state.fieldErrors?.serviceIds ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.serviceIds}
              </p>
            ) : null}
            {selected.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                Totale: {totalDuration} min · {formatCurrency(totalPrice)}
              </p>
            ) : null}
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="appointment-notes">Note operative</Label>
            <textarea
              id="appointment-notes"
              name="notes"
              rows={3}
              maxLength={500}
              placeholder="Richieste particolari, prodotti da preparare, preferenze..."
              disabled={isPending}
              className="flex w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              aria-invalid={Boolean(state.fieldErrors?.notes)}
            />
            {state.fieldErrors?.notes ? (
              <p className="text-xs text-destructive">{state.fieldErrors.notes}</p>
            ) : null}
          </div>

          <SheetFooter>
            <SheetClose render={<Button variant="outline" type="button" />}>
              Annulla
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="animate-spin" />
                  Salvataggio...
                </>
              ) : (
                "Crea appuntamento"
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
