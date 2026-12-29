"use client";

import { useState, useTransition } from "react";
import { Ban, CircleCheck, CircleX, Loader2, Pencil, UserX, type LucideIcon } from "lucide-react";
import { AppointmentEditorDialog } from "@/components/appointments/appointment-editor-dialog";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { updateAppointmentStatusAction } from "@/lib/appointments/actions";
import {
  type AgendaAppointment,
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";
import { type AppointmentStatus } from "@/lib/domain/types";

interface DashboardAppointmentActionsProps {
  appointment: AgendaAppointment;
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  staff: AgendaStaff[];
  timeZone: string;
}

const QUICK_STATUS_ACTIONS: {
  status: AppointmentStatus;
  label: string;
  currentLabel: string;
  icon: LucideIcon;
  className: string;
}[] = [
  {
    status: "COMPLETED",
    label: "Segna come completato",
    currentLabel: "Già completato",
    icon: CircleCheck,
    className: "text-success hover:bg-success/10 hover:text-success",
  },
  {
    status: "CANCELLED",
    label: "Annulla appuntamento",
    currentLabel: "Già annullato",
    icon: Ban,
    className: "text-warning hover:bg-warning/10 hover:text-warning",
  },
  {
    status: "NO_SHOW",
    label: "Segna come assente",
    currentLabel: "Già segnato assente",
    icon: UserX,
    className: "text-destructive hover:bg-destructive/10 hover:text-destructive",
  },
];

export function DashboardAppointmentActions({
  appointment,
  customers,
  services,
  staff,
  timeZone,
}: DashboardAppointmentActionsProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [pendingStatus, setPendingStatus] = useState<AppointmentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleStatusChange(nextStatus: AppointmentStatus) {
    setError(null);
    setPendingStatus(nextStatus);
    startTransition(async () => {
      const result = await updateAppointmentStatusAction(appointment.id, nextStatus);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile aggiornare lo stato.");
      }
      setPendingStatus(null);
    });
  }

  return (
    <div className="inline-flex items-center justify-end gap-0.5">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-info hover:bg-info/10 hover:text-info"
              aria-label="Modifica appuntamento"
              onClick={() => setEditOpen(true)}
            />
          }
        >
          <Pencil />
        </TooltipTrigger>
        <TooltipContent>Modifica appuntamento</TooltipContent>
      </Tooltip>

      {QUICK_STATUS_ACTIONS.map((action) => {
        const Icon = action.icon;
        const isCurrent = appointment.status === action.status;
        const isThisPending = pendingStatus === action.status;
        const label = isCurrent ? action.currentLabel : action.label;

        return (
          <Tooltip key={action.status}>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className={action.className}
                  disabled={isPending || isCurrent}
                  aria-label={label}
                  onClick={() => handleStatusChange(action.status)}
                />
              }
            >
              {isThisPending ? <Loader2 className="animate-spin" /> : <Icon />}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        );
      })}

      {error ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                role="alert"
                tabIndex={0}
                className="inline-flex size-7 items-center justify-center rounded-md text-destructive outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            }
          >
            <CircleX className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-56">
            {error}
          </TooltipContent>
        </Tooltip>
      ) : null}

      <AppointmentEditorDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        appointment={appointment}
        customers={customers}
        services={services}
        staff={staff}
        timeZone={timeZone}
      />
    </div>
  );
}
