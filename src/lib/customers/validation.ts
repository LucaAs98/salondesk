export interface CustomerActionFieldErrors {
  customerId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  notes?: string;
  form?: string;
}

export interface CustomerActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: CustomerActionFieldErrors;
}

export const INITIAL_CUSTOMER_STATE: CustomerActionState = {
  status: "idle",
};

export function readTextField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function hasCustomerErrors(errors: CustomerActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function isValidCustomerEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
