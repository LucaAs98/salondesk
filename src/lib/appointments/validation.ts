import { type MembershipRole, type AppointmentStatus } from "@/lib/domain/types";

export const APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const satisfies readonly AppointmentStatus[];

export const MEMBERSHIP_ROLES = [
  "OWNER",
  "ADMIN",
  "STAFF",
] as const satisfies readonly MembershipRole[];

/** Stati che non rappresentano un appuntamento attivo (non contano nei conflitti né nelle statistiche). */
export const INACTIVE_APPOINTMENT_STATUSES = [
  "CANCELLED",
  "NO_SHOW",
] as const satisfies readonly AppointmentStatus[];

/** Stati selezionabili al momento della creazione. */
export const CREATABLE_APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
] as const satisfies readonly AppointmentStatus[];

const appointmentStatusSet: ReadonlySet<string> = new Set(APPOINTMENT_STATUSES);
const membershipRoleSet: ReadonlySet<string> = new Set(MEMBERSHIP_ROLES);
const inactiveStatusSet: ReadonlySet<string> = new Set(INACTIVE_APPOINTMENT_STATUSES);
const creatableStatusSet: ReadonlySet<string> = new Set(CREATABLE_APPOINTMENT_STATUSES);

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
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)
    ? text
    : "";
}

export function isAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && appointmentStatusSet.has(value);
}

export function isMembershipRole(value: string): value is MembershipRole {
  return membershipRoleSet.has(value);
}

export function isActiveAppointmentStatus(status: AppointmentStatus): boolean {
  return !inactiveStatusSet.has(status);
}

export function isCreatableAppointmentStatus(
  value: unknown,
): value is (typeof CREATABLE_APPOINTMENT_STATUSES)[number] {
  return typeof value === "string" && creatableStatusSet.has(value);
}

export function hasAgendaErrors(errors: AgendaActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}
