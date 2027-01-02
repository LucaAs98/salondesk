import { combineLocalDateTime, isValidDateKey } from "@/lib/appointments/date";

export interface StaffActionFieldErrors {
  membershipId?: string;
  timeOffId?: string;
  slots?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  reason?: string;
  form?: string;
}

export interface StaffActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: StaffActionFieldErrors;
}

export const INITIAL_STAFF_ACTION_STATE: StaffActionState = {
  status: "idle",
};

export const MAX_TIME_OFF_REASON_LENGTH = 300;
export const MAX_SCHEDULE_SLOTS = 30;

export const WEEK_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const WEEK_DAY_LABELS: Record<number, string> = {
  0: "Domenica",
  1: "Lunedì",
  2: "Martedì",
  3: "Mercoledì",
  4: "Giovedì",
  5: "Venerdì",
  6: "Sabato",
};

export const WEEK_DAY_SHORT_LABELS: Record<number, string> = {
  0: "Dom",
  1: "Lun",
  2: "Mar",
  3: "Mer",
  4: "Gio",
  5: "Ven",
  6: "Sab",
};

export interface ScheduleSlotInput {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
}

export interface ParsedAbsenceData {
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export function isStaffManagerRole(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function readStaffField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function hasStaffErrors(errors: StaffActionFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export function timeToMinutes(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return null;
  }
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function parseScheduleSlots(value: string): {
  slots?: ScheduleSlotInput[];
  error?: string;
} {
  if (!value) {
    return { slots: [] };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(value);
  } catch {
    return { error: "Orari non validi." };
  }

  if (!Array.isArray(raw)) {
    return { error: "Orari non validi." };
  }

  if (raw.length > MAX_SCHEDULE_SLOTS) {
    return { error: `Puoi inserire al massimo ${MAX_SCHEDULE_SLOTS} fasce orarie.` };
  }

  const slots: ScheduleSlotInput[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") {
      return { error: "Orari non validi." };
    }
    const candidate = entry as Record<string, unknown>;
    const dayOfWeek = candidate.dayOfWeek;
    const startMinute = candidate.startMinute;
    const endMinute = candidate.endMinute;

    if (
      typeof dayOfWeek !== "number" ||
      !Number.isInteger(dayOfWeek) ||
      dayOfWeek < 0 ||
      dayOfWeek > 6
    ) {
      return { error: "Giorno della settimana non valido." };
    }
    if (
      typeof startMinute !== "number" ||
      !Number.isInteger(startMinute) ||
      startMinute < 0 ||
      startMinute > 1439
    ) {
      return { error: "Orario di inizio non valido." };
    }
    if (
      typeof endMinute !== "number" ||
      !Number.isInteger(endMinute) ||
      endMinute < 1 ||
      endMinute > 1440 ||
      endMinute <= startMinute
    ) {
      return { error: "L'orario di fine deve essere successivo all'inizio." };
    }

    slots.push({ dayOfWeek, startMinute, endMinute });
  }

  const slotsByDay = new Map<number, ScheduleSlotInput[]>();
  for (const slot of slots) {
    const list = slotsByDay.get(slot.dayOfWeek) ?? [];
    list.push(slot);
    slotsByDay.set(slot.dayOfWeek, list);
  }

  for (const [day, daySlots] of slotsByDay) {
    daySlots.sort((a, b) => a.startMinute - b.startMinute);
    for (let index = 1; index < daySlots.length; index += 1) {
      if (daySlots[index].startMinute < daySlots[index - 1].endMinute) {
        return {
          error: `Le fasce di ${WEEK_DAY_LABELS[day]} si sovrappongono.`,
        };
      }
    }
  }

  return { slots };
}

export function parseAbsenceForm(
  formData: FormData,
  timeZone: string,
): { data?: ParsedAbsenceData; fieldErrors: StaffActionFieldErrors } {
  const fieldErrors: StaffActionFieldErrors = {};
  const allDay = readStaffField(formData, "allDay") === "true";
  const startDate = readStaffField(formData, "startDate");
  const endDate = readStaffField(formData, "endDate");
  const startTime = allDay ? "00:00" : readStaffField(formData, "startTime");
  const endTime = allDay ? "23:59" : readStaffField(formData, "endTime");
  const reason = readStaffField(formData, "reason");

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
  if (reason.length > MAX_TIME_OFF_REASON_LENGTH) {
    fieldErrors.reason = `Il motivo non può superare ${MAX_TIME_OFF_REASON_LENGTH} caratteri.`;
  }

  if (hasStaffErrors(fieldErrors)) {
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
    fieldErrors.endDate = "La fine dell'assenza deve essere successiva all'inizio.";
  }

  if (hasStaffErrors(fieldErrors) || !startsAt || !endsAt) {
    return { fieldErrors };
  }

  return {
    data: {
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      reason: reason || null,
    },
    fieldErrors,
  };
}
