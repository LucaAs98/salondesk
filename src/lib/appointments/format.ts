import { addDays, format, parseISO } from "date-fns";
import { it } from "date-fns/locale/it";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

export function formatAppointmentTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatAppointmentRange(
  startsAt: string,
  endsAt: string,
  timeZone: string
): string {
  return `${formatAppointmentTime(startsAt, timeZone)} – ${formatAppointmentTime(endsAt, timeZone)}`;
}

export function formatDateKey(
  dateKey: string,
  pattern = "EEE d MMM",
  timeZone?: string
): string {
  const parsed = parseISO(`${dateKey}T12:00:00`);
  if (timeZone) {
    return new Intl.DateTimeFormat("it-IT", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(parsed);
  }
  return format(parsed, pattern, { locale: it });
}

export function addDaysToKey(dateKey: string, amount: number): string {
  return format(addDays(parseISO(dateKey), amount), "yyyy-MM-dd");
}
