export interface ServiceActionFieldErrors {
  serviceId?: string;
  name?: string;
  description?: string;
  durationMinutes?: string;
  price?: string;
  isActive?: string;
  form?: string;
}

export interface ServiceActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: ServiceActionFieldErrors;
}

export const INITIAL_SERVICE_STATE: ServiceActionState = {
  status: "idle",
};

export const MAX_SERVICE_NAME_LENGTH = 120;
export const MAX_SERVICE_DESCRIPTION_LENGTH = 500;
export const MAX_SERVICE_DURATION_MINUTES = 1440;
export const MAX_SERVICE_PRICE = 99999999.99;

export function readServiceField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function hasServiceErrors(errors: ServiceActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function parseServicePrice(value: string): number | null {
  const normalized = value.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_SERVICE_PRICE) {
    return null;
  }
  return amount;
}

export function isServiceManagerRole(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}
