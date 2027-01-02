"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import { normalizeUuid } from "@/lib/appointments/validation";
import { createClient } from "@/lib/supabase/server";
import {
  type ClosureActionState,
  hasClosureErrors,
  parseClosureForm,
} from "./closures-validation";

const SESSION_ERROR = "Sessione non valida. Effettua nuovamente l'accesso.";
const PERMISSION_ERROR = "Solo titolari e admin possono gestire le chiusure del salone.";

function revalidateSalonPaths() {
  revalidatePath("/dashboard/salon");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");
}

async function hasAppointmentConflict({
  salonId,
  startsAt,
  endsAt,
  excludeId,
}: {
  salonId: string;
  startsAt: string;
  endsAt: string;
  excludeId?: string;
}): Promise<boolean> {
  const supabase = await createClient();
  let query = supabase
    .from("appointments")
    .select("id")
    .eq("salon_id", salonId)
    .lt("starts_at", endsAt)
    .gt("ends_at", startsAt)
    .neq("status", "CANCELLED");

  if (excludeId) {
    query = query.neq("id", excludeId);
  }

  const { data } = await query.limit(1);
  return (data ?? []).length > 0;
}

export async function createSalonClosureAction(
  _prevState: ClosureActionState,
  formData: FormData,
): Promise<ClosureActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (context.role !== "OWNER" && context.role !== "ADMIN") {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const parsed = parseClosureForm(formData, context.timezone);
  if (hasClosureErrors(parsed.fieldErrors) || !parsed.data) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors: parsed.fieldErrors,
    };
  }

  if (
    await hasAppointmentConflict({
      salonId: context.salonId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
    })
  ) {
    return {
      status: "error",
      message:
        "Esistono appuntamenti confermati in questa fascia. Spostali o annullali prima di creare la chiusura.",
      fieldErrors: { form: "Conflitto con appuntamenti esistenti." },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("salon_closures").insert({
    salon_id: context.salonId,
    name: parsed.data.name,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
    is_recurring: parsed.data.isRecurring,
    recurrence_rule: parsed.data.recurrenceRule,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile creare la chiusura. Riprova.",
    };
  }

  revalidateSalonPaths();
  return { status: "success", message: "Chiusura programmata correttamente." };
}

export async function updateSalonClosureAction(
  _prevState: ClosureActionState,
  formData: FormData,
): Promise<ClosureActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (context.role !== "OWNER" && context.role !== "ADMIN") {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const closureId = normalizeUuid(formData.get("closureId"));
  if (!closureId) {
    return {
      status: "error",
      message: "Chiusura non valida.",
      fieldErrors: { closureId: "Chiusura non valida." },
    };
  }

  const parsed = parseClosureForm(formData, context.timezone);
  if (hasClosureErrors(parsed.fieldErrors) || !parsed.data) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors: parsed.fieldErrors,
    };
  }

  if (
    await hasAppointmentConflict({
      salonId: context.salonId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
      excludeId: closureId,
    })
  ) {
    return {
      status: "error",
      message:
        "Esistono appuntamenti confermati in questa fascia. Spostali o annullali prima di modificare la chiusura.",
      fieldErrors: { form: "Conflitto con appuntamenti esistenti." },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("salon_closures")
    .update({
      name: parsed.data.name,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      is_recurring: parsed.data.isRecurring,
      recurrence_rule: parsed.data.recurrenceRule,
    })
    .eq("id", closureId)
    .eq("salon_id", context.salonId);

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare la chiusura. Riprova.",
    };
  }

  revalidateSalonPaths();
  return { status: "success", message: "Chiusura aggiornata correttamente." };
}

export async function deleteSalonClosureAction(
  _prevState: ClosureActionState,
  formData: FormData,
): Promise<ClosureActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (context.role !== "OWNER" && context.role !== "ADMIN") {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const closureId = normalizeUuid(formData.get("closureId"));
  if (!closureId) {
    return {
      status: "error",
      message: "Chiusura non valida.",
      fieldErrors: { closureId: "Chiusura non valida." },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("salon_closures")
    .delete()
    .eq("id", closureId)
    .eq("salon_id", context.salonId);

  if (error) {
    return {
      status: "error",
      message: "Impossibile eliminare la chiusura. Riprova.",
    };
  }

  revalidateSalonPaths();
  return { status: "success", message: "Chiusura eliminata." };
}
