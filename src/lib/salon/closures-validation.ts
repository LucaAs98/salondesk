import { combineLocalDateTime, isValidDateKey } from "@/lib/appointments/date";

export interface ClosureActionFieldErrors {
  closureId?: string;
  name?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  isRecurring?: string;
  recurrenceRule?: string;
  form?: string;
}

export interface ClosureActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: ClosureActionFieldErrors;
}

export const INITIAL_CLOSURE_ACTION_STATE: ClosureActionState = {
  status: "idle",
};

export const MAX_CLOSURE_NAME_LENGTH = 120;
export const MAX_RECURRENCE_RULE_LENGTH = 500;

export function readClosureField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function hasClosureErrors(errors: ClosureActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export interface ParsedClosureData {
  name: string;
  startsAt: string;
  endsAt: string;
  isRecurring: boolean;
  recurrenceRule: string | null;
}

export function parseClosureForm(
  formData: FormData,
  timeZone: string,
): { data?: ParsedClosureData; fieldErrors: ClosureActionFieldErrors } {
  const fieldErrors: ClosureActionFieldErrors = {};
  const name = readClosureField(formData, "name");
  const isRecurring = readClosureField(formData, "isRecurring") === "true";
  const recurrenceRule = isRecurring ? readClosureField(formData, "recurrenceRule") : "";
  const allDay = readClosureField(formData, "allDay") === "true";
  const startDate = readClosureField(formData, "startDate");
  const endDate = readClosureField(formData, "endDate");
  const startTime = allDay ? "00:00" : readClosureField(formData, "startTime");
  const endTime = allDay ? "23:59" : readClosureField(formData, "endTime");

  if (name.length < 2) {
    fieldErrors.name = "Il nome deve essere di almeno 2 caratteri.";
  } else if (name.length > MAX_CLOSURE_NAME_LENGTH) {
    fieldErrors.name = `Il nome non può superare ${MAX_CLOSURE_NAME_LENGTH} caratteri.`;
  }

  if (!isValidDateKey(startDate)) {
    fieldErrors.startDate = "Seleziona una data di inizio valida.";
  }
  if (!isValidDateKey(endDate)) {
    fieldErrors.endDate = "Seleziona una data di fine valida.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    fieldErrors.startTime = "Inserisci un orario di inizio valido.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
    fieldErrors.endTime = "Inserisci un orario di fine valido.";
  }

  if (hasClosureErrors(fieldErrors)) {
    return { fieldErrors };
  }

  const startsAt = combineLocalDateTime(startDate, startTime, timeZone);
  const endsAt = combineLocalDateTime(endDate, endTime, timeZone);

  if (!startsAt) {
    fieldErrors.startDate = "Data o orario di inizio non validi.";
  }
  if (!endsAt) {
    fieldErrors.endDate = "Data o orario di fine non validi.";
  }
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    fieldErrors.endDate = "La fine della chiusura deve essere successiva all'inizio.";
  }

  if (hasClosureErrors(fieldErrors) || !startsAt || !endsAt) {
    return { fieldErrors };
  }

  if (isRecurring) {
    if (!recurrenceRule) {
      fieldErrors.recurrenceRule =
        "Inserisci una regola di ricorrenza (es. FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25).";
    } else if (recurrenceRule.length > MAX_RECURRENCE_RULE_LENGTH) {
      fieldErrors.recurrenceRule = `La regola non può superare ${MAX_RECURRENCE_RULE_LENGTH} caratteri.`;
    }
  }

  return {
    data: {
      name,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      isRecurring,
      recurrenceRule: isRecurring ? recurrenceRule : null,
    },
    fieldErrors,
  };
}
