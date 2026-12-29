export interface CustomerActionState {
  status: "idle" | "error" | "success";
  message?: string;
}

export const INITIAL_CUSTOMER_STATE: CustomerActionState = {
  status: "idle",
};

export function readTextField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
