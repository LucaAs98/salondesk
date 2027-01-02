export interface SalonSettingsFieldErrors {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  form?: string;
}

export interface SalonSettingsActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: SalonSettingsFieldErrors;
}

export const INITIAL_SALON_SETTINGS_STATE: SalonSettingsActionState = {
  status: "idle",
};

export function readSalonField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function isValidSalonEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function hasSalonSettingsErrors(errors: SalonSettingsFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}
