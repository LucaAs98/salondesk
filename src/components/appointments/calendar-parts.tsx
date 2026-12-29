import { type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  CALENDAR_HOURS,
  CALENDAR_HEIGHT,
  HOUR_HEIGHT,
  type CalendarPosition,
  getStaffColor,
  getStaffColorIndex,
  formatMinutes,
  shortStaffLabel,
} from "@/lib/appointments/calendar";
import { formatAppointmentRange, formatCurrency } from "@/lib/appointments/format";
import {
  type AgendaAppointment,
  type AgendaStaff,
  type AgendaTimeOff,
} from "@/lib/appointments/queries";
import { isActiveAppointmentStatus, STATUS_LABELS } from "@/lib/appointments/validation";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const STATUS_DOT: Record<AgendaAppointment["status"], string> = {
  SCHEDULED: "bg-warning",
  COMPLETED: "bg-info",
  CANCELLED: "bg-muted-foreground/60",
  NO_SHOW: "bg-destructive",
};

export function CalendarHourLines() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ height: CALENDAR_HEIGHT }}
    >
      {CALENDAR_HOURS.map((hour, index) => (
        <div
          key={hour}
          className={cn(
            "absolute inset-x-0 border-t",
            index === 0 ? "border-border" : "border-border/60",
          )}
          style={{ top: index * HOUR_HEIGHT }}
        />
      ))}
    </div>
  );
}

export function CalendarTimeGutter() {
  return (
    <div
      className="relative shrink-0 border-r bg-muted/20"
      style={{ width: 60, height: CALENDAR_HEIGHT }}
    >
      <CalendarHourLines />
      {CALENDAR_HOURS.map((hour, index) => (
        <span
          key={hour}
          className="absolute right-2 -translate-y-1/2 text-[10px] font-medium text-muted-foreground tabular-nums"
          style={{ top: index * HOUR_HEIGHT }}
        >
          {formatMinutes(hour * 60)}
        </span>
      ))}
    </div>
  );
}

interface CalendarAppointmentBlockProps {
  appointment: AgendaAppointment;
  position: CalendarPosition;
  colorIndex: number;
  timeZone: string;
  staffLabel?: string;
  showStaff?: boolean;
  lane?: number;
  lanes?: number;
  onSelect?: (appointment: AgendaAppointment) => void;
}

export function CalendarAppointmentBlock({
  appointment,
  position,
  colorIndex,
  timeZone,
  staffLabel,
  showStaff = false,
  lane = 0,
  lanes = 1,
  onSelect,
}: CalendarAppointmentBlockProps) {
  const isInactive = !isActiveAppointmentStatus(appointment.status);
  const compact = position.height < 52;
  const services =
    appointment.services
      .map((service) =>
        service.quantity > 1 ? `${service.serviceName} ×${service.quantity}` : service.serviceName,
      )
      .join(", ") || "Nessun servizio";

  const style: CSSProperties = {
    top: position.top + 2,
    height: Math.max(position.height - 4, 22),
    left: lanes > 1 ? `calc(${(lane / lanes) * 100}% + 2px)` : 4,
    right: lanes > 1 ? undefined : 4,
    width: lanes > 1 ? `calc(${100 / lanes}% - 4px)` : undefined,
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={onSelect ? () => onSelect(appointment) : undefined}
            className={cn(
              "absolute overflow-hidden rounded-md border px-1.5 py-1 text-left shadow-xs transition-transform hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              getStaffColor(colorIndex),
              isInactive && "opacity-50 saturate-50",
              appointment.status === "COMPLETED" && "saturate-75",
              onSelect && "cursor-pointer",
            )}
            style={style}
          />
        }
      >
        <div className="flex items-center gap-1 text-[11px] font-semibold">
          <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[appointment.status])} />
          <span className="tabular-nums">{formatMinutes(position.startMinutes)}</span>
          <span className="truncate">
            {showStaff && staffLabel
              ? `${shortStaffLabel(staffLabel)} · ${appointment.customerName}`
              : appointment.customerName}
          </span>
        </div>
        {!compact ? <p className="mt-0.5 truncate text-[10px] opacity-80">{services}</p> : null}
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8} className="max-w-72">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[appointment.status])} />
            <span>{STATUS_LABELS[appointment.status]}</span>
            <span className="opacity-70">·</span>
            <span className="font-normal tabular-nums opacity-85">
              {formatAppointmentRange(appointment.startsAt, appointment.endsAt, timeZone)}
            </span>
          </div>
          <div>
            <p className="font-medium">{appointment.customerName}</p>
            {appointment.customerPhone ? (
              <p className="text-[11px] tabular-nums opacity-80">{appointment.customerPhone}</p>
            ) : null}
          </div>
          <div className="space-y-0.5 text-[11px] opacity-85">
            {staffLabel ? <p>Operatore: {staffLabel}</p> : null}
            <p>{services}</p>
            <p className="font-medium">{formatCurrency(appointment.totalAmount)}</p>
            {appointment.notes ? (
              <p className="whitespace-pre-wrap">Note: {appointment.notes}</p>
            ) : null}
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

interface CalendarTimeOffBlockProps {
  timeOff: AgendaTimeOff;
  position: CalendarPosition;
  timeZone: string;
  compact?: boolean;
}

export function CalendarTimeOffBlock({
  timeOff,
  position,
  timeZone,
  compact = false,
}: CalendarTimeOffBlockProps) {
  const label = timeOff.reason?.trim() || "Assente";

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div
            tabIndex={0}
            className={cn(
              "absolute overflow-hidden rounded-md border border-dashed border-muted-foreground/50 bg-muted/80 text-[10px] font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
              compact ? "left-0.5 w-1 rounded-none px-0 py-0" : "right-1 left-1 px-1.5 py-1",
            )}
            style={{
              top: position.top + 2,
              height: Math.max(position.height - 4, 20),
            }}
          />
        }
      >
        {!compact ? <span className="block truncate">{label}</span> : null}
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8}>
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">{label}</span>
          <span className="tabular-nums opacity-80">
            {formatAppointmentRange(timeOff.startsAt, timeOff.endsAt, timeZone)}
          </span>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export function CalendarLegend({ staff }: { staff: AgendaStaff[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {staff.map((member, index) => (
        <span key={member.id} className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex h-4 w-8 shrink-0 items-center justify-center rounded-[5px]",
              getStaffColor(getStaffColorIndex(member.colorIndex, index)),
            )}
          />
          <span className="max-w-28 truncate">{member.label}</span>
        </span>
      ))}
      {(
        [
          ["bg-warning", "Programmato"],
          ["bg-info", "Completato"],
          ["bg-muted-foreground/60", "Annullato"],
          ["bg-destructive", "Assente"],
        ] as const
      ).map(([dot, label]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-4 w-8 items-center justify-center rounded-[5px] border border-border bg-muted/60">
            <span className={cn("size-2 rounded-full", dot)} />
          </span>
          {label}
        </span>
      ))}
    </div>
  );
}

export function CalendarStaffLabel({ label, className }: { label: string; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            className={cn(
              "truncate rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className,
            )}
          />
        }
      >
        {label}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
