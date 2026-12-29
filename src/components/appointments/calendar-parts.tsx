import { type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  CALENDAR_HOURS,
  CALENDAR_HEIGHT,
  HOUR_HEIGHT,
  type CalendarPosition,
  getStaffColor,
  formatMinutes,
  shortStaffLabel,
} from "@/lib/appointments/calendar";
import {
  formatAppointmentRange,
  formatCurrency,
} from "@/lib/appointments/format";
import {
  type AgendaAppointment,
  type AgendaTimeOff,
} from "@/lib/appointments/queries";
import {
  isActiveAppointmentStatus,
  STATUS_LABELS,
} from "@/lib/appointments/validation";

const STATUS_DOT: Record<AgendaAppointment["status"], string> = {
  SCHEDULED: "bg-warning",
  CONFIRMED: "bg-success",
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
            index === 0 ? "border-border" : "border-border/60"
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
        service.quantity > 1
          ? `${service.serviceName} ×${service.quantity}`
          : service.serviceName
      )
      .join(", ") || "Nessun servizio";

  const tooltip = [
    `${STATUS_LABELS[appointment.status]} · ${formatAppointmentRange(
      appointment.startsAt,
      appointment.endsAt,
      timeZone
    )}`,
    `${appointment.customerName}${appointment.customerPhone ? ` · ${appointment.customerPhone}` : ""}`,
    staffLabel ? `Operatore: ${staffLabel}` : null,
    services,
    formatCurrency(appointment.totalAmount),
    appointment.notes ? `Note: ${appointment.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const style: CSSProperties = {
    top: position.top + 2,
    height: Math.max(position.height - 4, 22),
    left: lanes > 1 ? `calc(${(lane / lanes) * 100}% + 2px)` : 4,
    right: lanes > 1 ? undefined : 4,
    width: lanes > 1 ? `calc(${100 / lanes}% - 4px)` : undefined,
  };

  return (
    <button
      type="button"
      title={tooltip}
      onClick={onSelect ? () => onSelect(appointment) : undefined}
      className={cn(
        "absolute overflow-hidden rounded-md border px-1.5 py-1 text-left shadow-xs transition-transform hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        getStaffColor(colorIndex),
        isInactive && "opacity-50 saturate-50",
        appointment.status === "COMPLETED" && "saturate-75",
        onSelect && "cursor-pointer"
      )}
      style={style}
    >
      <div className="flex items-center gap-1 text-[11px] font-semibold">
        <span
          className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[appointment.status])}
        />
        <span className="tabular-nums">
          {formatMinutes(position.startMinutes)}
        </span>
        <span className="truncate">
          {showStaff && staffLabel
            ? `${shortStaffLabel(staffLabel)} · ${appointment.customerName}`
            : appointment.customerName}
        </span>
      </div>
      {!compact ? (
        <p className="mt-0.5 truncate text-[10px] opacity-80">{services}</p>
      ) : null}
    </button>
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
    <div
      title={`${label} · ${formatAppointmentRange(
        timeOff.startsAt,
        timeOff.endsAt,
        timeZone
      )}`}
      className={cn(
        "absolute overflow-hidden rounded-md border border-dashed border-muted-foreground/50 bg-muted/80 text-[10px] font-medium text-muted-foreground",
        compact ? "left-0.5 w-1 rounded-none px-0 py-0" : "right-1 left-1 px-1.5 py-1"
      )}
      style={{
        top: position.top + 2,
        height: Math.max(position.height - 4, 20),
      }}
    >
      {!compact ? <span className="block truncate">{label}</span> : null}
    </div>
  );
}

export function CalendarLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-staff-1-border" />
        Occupato
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-dashed border-border bg-muted/20" />
        Libero
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-warning" />
        Programmato
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-success" />
        Confermato
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-muted-foreground/60" />
        Annullato / no-show
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-dashed border-muted-foreground/50 bg-muted" />
        Assenza / time off
      </span>
    </div>
  );
}

export function CalendarStaffLabel({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span className={cn("truncate", className)} title={label}>
      {label}
    </span>
  );
}
