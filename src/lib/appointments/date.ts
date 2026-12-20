import { addDays, endOfDay, format, parseISO, startOfDay } from "date-fns";
import { TZDate } from "@date-fns/tz";

export type AgendaView = "day" | "week";

export interface DateWindow {
  startIso: string;
  endIso: string;
  startKey: string;
  endKey: string;
}

function makeTzDate(
  dateKey: string,
  timeZone: string,
  timeValue = "00:00:00"
): TZDate {
  const [hours, minutes, seconds] = timeValue.split(":").map(Number);
  return new TZDate(
    Number(dateKey.slice(0, 4)),
    Number(dateKey.slice(5, 7)) - 1,
    Number(dateKey.slice(8, 10)),
    hours || 0,
    minutes || 0,
    seconds || 0,
    timeZone
  );
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = makeTzDate(value, "UTC");
  return format(date, "yyyy-MM-dd") === value;
}

export function normalizeDateKey(value: string | null | undefined): string {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = parseISO(value);
    if (!Number.isNaN(parsed.getTime())) {
      return format(parsed, "yyyy-MM-dd");
    }
  }
  return format(new Date(), "yyyy-MM-dd");
}

function startOfWeekLocal(date: TZDate): TZDate {
  const start = new TZDate(date.getTime(), date.timeZone);
  const daysFromMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysFromMonday);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function getDateWindow(
  dateKey: string,
  view: AgendaView,
  timeZone: string
): DateWindow {
  const base = makeTzDate(dateKey, timeZone);
  const start = view === "week" ? startOfWeekLocal(base) : startOfDay(base);
  const end = view === "week" ? addDays(start, 7) : endOfDay(base);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    startKey: format(start, "yyyy-MM-dd"),
    endKey: format(end, "yyyy-MM-dd"),
  };
}

export function addDaysToKey(dateKey: string, amount: number): string {
  const next = addDays(parseISO(dateKey), amount);
  return format(next, "yyyy-MM-dd");
}

export function getLocalDateKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getLocalTimeValue(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function combineLocalDateTime(
  dateKey: string,
  timeValue: string,
  timeZone: string
): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return null;
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeValue)) {
    return null;
  }

  const [hours, minutes] = timeValue.split(":").map(Number);
  const date = makeTzDate(dateKey, timeZone);
  date.setHours(hours, minutes, 0, 0);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Date(date.toISOString());
}
