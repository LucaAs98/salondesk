import { type MembershipRole } from "@/lib/domain/types";
import { isMembershipRole, normalizeUuid } from "@/lib/appointments/validation";

export interface AdminActionFieldErrors {
  salonId?: string;
  membershipId?: string;
  userId?: string;
  role?: string;
  fullName?: string;
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  form?: string;
}

export interface AdminActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: AdminActionFieldErrors;
}

export const INITIAL_ADMIN_ACTION_STATE: AdminActionState = {
  status: "idle",
};

export const ADMIN_ROLES: readonly MembershipRole[] = ["OWNER", "ADMIN", "STAFF"];

export function getAdminStringValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function getNormalizedUuid(value: FormDataEntryValue | null): string {
  return normalizeUuid(value);
}

export function getAdminRole(value: FormDataEntryValue | null): MembershipRole | null {
  const text = getAdminStringValue(value);
  return isMembershipRole(text) ? text : null;
}

export function hasAdminErrors(errors: AdminActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
