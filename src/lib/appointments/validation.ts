import { type MembershipRole, type AppointmentStatus } from "@/lib/dashboard/queries";

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: "Programmato",
  CONFIRMED: "Confermato",
  COMPLETED: "Completato",
  CANCELLED: "Annullato",
  NO_SHOW: "Assente",
};

export interface AgendaActionFieldErrors {
  appointmentId?: string;
  customerId?: string;
  staffId?: string;
  date?: string;
  startTime?: string;
  notes?: string;
  serviceIds?: string;
  form?: string;
}

export type AgendaActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: AgendaActionFieldErrors;
};

export const INITIAL_AGENDA_STATE: AgendaActionState = {
  status: "idle",
};

export function getStringValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeUuid(value: FormDataEntryValue | null): string {
  const text = getStringValue(value);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    text
  )
    ? text
    : "";
}

export function isAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && APPOINTMENT_STATUSES.includes(value as AppointmentStatus);
}

export function isMembershipRole(value: string): value is MembershipRole {
  return value === "OWNER" || value === "ADMIN" || value === "STAFF";
}

export function hasAgendaErrors(errors: AgendaActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}
