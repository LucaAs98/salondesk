import { type AgendaAppointment } from "@/lib/appointments/queries";
import { CLOSING_HOUR, OPENING_HOUR } from "@/lib/config";

export const CALENDAR_START_HOUR = OPENING_HOUR;
export const CALENDAR_END_HOUR = CLOSING_HOUR;
export const HOUR_HEIGHT = 56;
export const CALENDAR_HEIGHT = (CALENDAR_END_HOUR - CALENDAR_START_HOUR) * HOUR_HEIGHT;

export const CALENDAR_HOURS = Array.from(
  { length: CALENDAR_END_HOUR - CALENDAR_START_HOUR + 1 },
  (_, index) => CALENDAR_START_HOUR + index,
);

export const STAFF_COLORS = [
  "border-staff-1-border bg-staff-1 text-staff-1-foreground",
  "border-staff-2-border bg-staff-2 text-staff-2-foreground",
  "border-staff-3-border bg-staff-3 text-staff-3-foreground",
  "border-staff-4-border bg-staff-4 text-staff-4-foreground",
  "border-staff-5-border bg-staff-5 text-staff-5-foreground",
  "border-staff-6-border bg-staff-6 text-staff-6-foreground",
];

export function getStaffColor(index: number): string {
  return STAFF_COLORS[index % STAFF_COLORS.length];
}

/**
 * Converte l'indice del colore salvato a DB (1-6, NULL = automatico)
 * nell'indice 0-based della palette staff.
 */
export function getStaffColorIndex(colorIndex: number | null, position: number): number {
  return colorIndex != null ? colorIndex - 1 : position;
}

export function shortStaffLabel(label: string): string {
  const trimmed = label.trim();
  if (trimmed.includes("(tu)")) {
    return "Tu";
  }
  if (trimmed.startsWith("Collaboratore ")) {
    return `Op. ${trimmed.slice(14, 18)}`;
  }
  const [firstName] = trimmed.split(/\s+/);
  return firstName || trimmed;
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function getLocalMinutes(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);

  return hour * 60 + minute;
}

export interface CalendarPosition {
  top: number;
  height: number;
  startMinutes: number;
  endMinutes: number;
}

export function getTimePosition(
  startsAt: string,
  endsAt: string,
  timeZone: string,
  fallbackMinutes = 30,
): CalendarPosition | null {
  const startMinutes = getLocalMinutes(startsAt, timeZone);
  let endMinutes = getLocalMinutes(endsAt, timeZone);

  if (endMinutes <= startMinutes) {
    endMinutes = startMinutes + Math.max(fallbackMinutes, 30);
  }

  const gridStart = CALENDAR_START_HOUR * 60;
  const gridEnd = CALENDAR_END_HOUR * 60;
  const clippedStart = Math.max(startMinutes, gridStart);
  const clippedEnd = Math.min(endMinutes, gridEnd);

  if (clippedEnd <= clippedStart) {
    return null;
  }

  return {
    top: ((clippedStart - gridStart) / 60) * HOUR_HEIGHT,
    height: ((clippedEnd - clippedStart) / 60) * HOUR_HEIGHT,
    startMinutes,
    endMinutes,
  };
}

export function getCalendarPosition(
  appointment: AgendaAppointment,
  timeZone: string,
): CalendarPosition | null {
  return getTimePosition(
    appointment.startsAt,
    appointment.endsAt,
    timeZone,
    appointment.totalDurationMinutes,
  );
}

export interface LaidOutAppointment<T> {
  appointment: T;
  position: CalendarPosition;
  lane: number;
  lanes: number;
}

export function layoutAppointments<T extends AgendaAppointment>(
  appointments: T[],
  timeZone: string,
): LaidOutAppointment<T>[] {
  const placed = appointments
    .map((appointment) => ({
      appointment,
      position: getCalendarPosition(appointment, timeZone),
    }))
    .filter(
      (item): item is { appointment: T; position: CalendarPosition } => item.position !== null,
    )
    .sort((a, b) => a.position.startMinutes - b.position.startMinutes);

  const result: LaidOutAppointment<T>[] = [];
  let cluster: typeof placed = [];
  let clusterEnd = -1;

  function flushCluster() {
    if (cluster.length === 0) {
      return;
    }

    const laneEnds: number[] = [];
    const assigned = cluster.map((item) => {
      let lane = laneEnds.findIndex((end) => end <= item.position.startMinutes);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(item.position.endMinutes);
      } else {
        laneEnds[lane] = item.position.endMinutes;
      }
      return { ...item, lane };
    });

    for (const item of assigned) {
      result.push({ ...item, lanes: laneEnds.length });
    }

    cluster = [];
    clusterEnd = -1;
  }

  for (const item of placed) {
    if (cluster.length > 0 && item.position.startMinutes >= clusterEnd) {
      flushCluster();
    }
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.position.endMinutes);
  }
  flushCluster();

  return result;
}
