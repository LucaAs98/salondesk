import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale/it";
import { APP_CURRENCY, APP_LOCALE } from "@/lib/config";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(APP_LOCALE, {
    style: "currency",
    currency: APP_CURRENCY,
  }).format(amount);
}

export function formatAppointmentTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(APP_LOCALE, {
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
    return new Intl.DateTimeFormat(APP_LOCALE, {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(parsed);
  }
  return format(parsed, pattern, { locale: it });
}
