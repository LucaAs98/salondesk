import { type AgendaAppointment } from "@/lib/appointments/queries";
import { CLOSING_HOUR, OPENING_HOUR } from "@/lib/config";

export const CALENDAR_START_HOUR = OPENING_HOUR;
export const CALENDAR_END_HOUR = CLOSING_HOUR;
export const HOUR_HEIGHT = 56;
export const CALENDAR_HEIGHT =
  (CALENDAR_END_HOUR - CALENDAR_START_HOUR) * HOUR_HEIGHT;

export const CALENDAR_HOURS = Array.from(
  { length: CALENDAR_END_HOUR - CALENDAR_START_HOUR + 1 },
  (_, index) => CALENDAR_START_HOUR + index
);

export const STAFF_COLORS = [
  "border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-100",
  "border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-100",
  "border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100",
  "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100",
  "border-rose-300 bg-rose-100 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100",
  "border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-100",
];

export function getStaffColor(index: number): string {
  return STAFF_COLORS[index % STAFF_COLORS.length];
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
  const minute = Number(
    parts.find((part) => part.type === "minute")?.value ?? 0
  );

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
  fallbackMinutes = 30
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
  timeZone: string
): CalendarPosition | null {
  return getTimePosition(
    appointment.startsAt,
    appointment.endsAt,
    timeZone,
    appointment.totalDurationMinutes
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
  timeZone: string
): LaidOutAppointment<T>[] {
  const placed = appointments
    .map((appointment) => ({
      appointment,
      position: getCalendarPosition(appointment, timeZone),
    }))
    .filter(
      (
        item
      ): item is { appointment: T; position: CalendarPosition } =>
        item.position !== null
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
