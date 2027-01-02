"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import { normalizeUuid } from "@/lib/appointments/validation";
import { createClient } from "@/lib/supabase/server";
import {
  type StaffActionFieldErrors,
  type StaffActionState,
  hasStaffErrors,
  isStaffManagerRole,
  parseAbsenceForm,
  parseScheduleSlots,
  readStaffField,
} from "./validation";

const SESSION_ERROR = "Sessione non valida. Effettua nuovamente l'accesso.";
const PERMISSION_ERROR = "Solo titolari e admin possono gestire orari e assenze.";

function revalidateStaffPaths() {
  revalidatePath("/dashboard/staff");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");
}

export async function saveStaffScheduleAction(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isStaffManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const membershipId = normalizeUuid(formData.get("membershipId"));
  if (!membershipId) {
    return {
      status: "error",
      message: "Dipendente non valido.",
      fieldErrors: { membershipId: "Dipendente non valido." },
    };
  }

  const parsed = parseScheduleSlots(readStaffField(formData, "slots"));
  if (parsed.error || !parsed.slots) {
    return {
      status: "error",
      message: "Controlla gli orari inseriti.",
      fieldErrors: { slots: parsed.error ?? "Orari non validi." },
    };
  }

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("memberships")
    .select("id")
    .eq("id", membershipId)
    .eq("salon_id", context.salonId)
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (!membership) {
    return {
      status: "error",
      message: "Dipendente non trovato.",
      fieldErrors: { membershipId: "Dipendente non trovato in questo salone." },
    };
  }

  const { error: deleteError } = await supabase
    .from("staff_schedules")
    .delete()
    .eq("membership_id", membershipId)
    .eq("salon_id", context.salonId);

  if (deleteError) {
    return {
      status: "error",
      message: "Impossibile aggiornare gli orari. Riprova.",
    };
  }

  if (parsed.slots.length > 0) {
    const { error: insertError } = await supabase.from("staff_schedules").insert(
      parsed.slots.map((slot) => ({
        membership_id: membershipId,
        salon_id: context.salonId,
        day_of_week: slot.dayOfWeek,
        start_minute: slot.startMinute,
        end_minute: slot.endMinute,
        is_active: true,
      })),
    );

    if (insertError) {
      return {
        status: "error",
        message: "Impossibile salvare gli orari. Riprova.",
      };
    }
  }

  revalidateStaffPaths();
  return { status: "success", message: "Orari aggiornati correttamente." };
}

async function hasTimeOffOverlap({
  salonId,
  membershipId,
  startsAt,
  endsAt,
  excludeId,
}: {
  salonId: string;
  membershipId: string;
  startsAt: string;
  endsAt: string;
  excludeId?: string;
}): Promise<boolean> {
  const supabase = await createClient();
  let query = supabase
    .from("time_off")
    .select("id")
    .eq("salon_id", salonId)
    .eq("membership_id", membershipId)
    .is("deleted_at", null)
    .lt("starts_at", endsAt)
    .gt("ends_at", startsAt);

  if (excludeId) {
    query = query.neq("id", excludeId);
  }

  const { data } = await query.limit(1);
  return (data ?? []).length > 0;
}

export async function createTimeOffAction(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isStaffManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const fieldErrors: StaffActionFieldErrors = {};
  const membershipId = normalizeUuid(formData.get("membershipId"));
  if (!membershipId) {
    fieldErrors.membershipId = "Seleziona un dipendente.";
  }

  const parsed = parseAbsenceForm(formData, context.timezone);
  Object.assign(fieldErrors, parsed.fieldErrors);

  if (hasStaffErrors(fieldErrors) || !membershipId || !parsed.data) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("memberships")
    .select("id")
    .eq("id", membershipId)
    .eq("salon_id", context.salonId)
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (!membership) {
    return {
      status: "error",
      message: "Dipendente non trovato.",
      fieldErrors: { membershipId: "Dipendente non trovato in questo salone." },
    };
  }

  if (
    await hasTimeOffOverlap({
      salonId: context.salonId,
      membershipId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
    })
  ) {
    return {
      status: "error",
      message: "Il dipendente ha già un'assenza in questa fascia oraria.",
      fieldErrors: { form: "Fascia già coperta da un'altra assenza." },
    };
  }

  const { error } = await supabase.from("time_off").insert({
    salon_id: context.salonId,
    membership_id: membershipId,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
    reason: parsed.data.reason,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile registrare l'assenza. Riprova.",
    };
  }

  revalidateStaffPaths();
  return { status: "success", message: "Assenza registrata correttamente." };
}

export async function updateTimeOffAction(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isStaffManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const fieldErrors: StaffActionFieldErrors = {};
  const timeOffId = normalizeUuid(formData.get("timeOffId"));
  const membershipId = normalizeUuid(formData.get("membershipId"));

  if (!timeOffId) {
    fieldErrors.timeOffId = "Assenza non valida.";
  }
  if (!membershipId) {
    fieldErrors.membershipId = "Seleziona un dipendente.";
  }

  const parsed = parseAbsenceForm(formData, context.timezone);
  Object.assign(fieldErrors, parsed.fieldErrors);

  if (hasStaffErrors(fieldErrors) || !timeOffId || !membershipId || !parsed.data) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const [timeOffRes, membershipRes] = await Promise.all([
    supabase
      .from("time_off")
      .select("id")
      .eq("id", timeOffId)
      .eq("salon_id", context.salonId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("id")
      .eq("id", membershipId)
      .eq("salon_id", context.salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  if (!timeOffRes.data) {
    return { status: "error", message: "Assenza non trovata." };
  }
  if (!membershipRes.data) {
    return {
      status: "error",
      message: "Dipendente non trovato.",
      fieldErrors: { membershipId: "Dipendente non trovato in questo salone." },
    };
  }

  if (
    await hasTimeOffOverlap({
      salonId: context.salonId,
      membershipId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
      excludeId: timeOffId,
    })
  ) {
    return {
      status: "error",
      message: "Il dipendente ha già un'assenza in questa fascia oraria.",
      fieldErrors: { form: "Fascia già coperta da un'altra assenza." },
    };
  }

  const { error } = await supabase
    .from("time_off")
    .update({
      membership_id: membershipId,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      reason: parsed.data.reason,
    })
    .eq("id", timeOffId)
    .eq("salon_id", context.salonId);

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare l'assenza. Riprova.",
    };
  }

  revalidateStaffPaths();
  return { status: "success", message: "Assenza aggiornata correttamente." };
}

export async function deleteTimeOffAction(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isStaffManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const timeOffId = normalizeUuid(formData.get("timeOffId"));
  if (!timeOffId) {
    return {
      status: "error",
      message: "Assenza non valida.",
      fieldErrors: { timeOffId: "Assenza non valida." },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("time_off")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", timeOffId)
    .eq("salon_id", context.salonId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile eliminare l'assenza. Riprova.",
    };
  }
  if (!data) {
    return { status: "error", message: "Assenza non trovata." };
  }

  revalidateStaffPaths();
  return { status: "success", message: "Assenza eliminata." };
}
