"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import {
  type SalonSettingsActionState,
  type SalonSettingsFieldErrors,
  hasSalonSettingsErrors,
  isValidSalonEmail,
  readSalonField,
} from "@/lib/salon/validation";
import { createClient } from "@/lib/supabase/server";

const SESSION_ERROR = "Sessione non valida. Effettua nuovamente l'accesso.";
const PERMISSION_ERROR = "Solo titolari e admin possono modificare i dati del salone.";

export async function updateCurrentSalonAction(
  _prevState: SalonSettingsActionState,
  formData: FormData,
): Promise<SalonSettingsActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (context.role !== "OWNER" && context.role !== "ADMIN") {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const name = readSalonField(formData, "name");
  const address = readSalonField(formData, "address");
  const phone = readSalonField(formData, "phone");
  const email = readSalonField(formData, "email").toLowerCase();
  const fieldErrors: SalonSettingsFieldErrors = {};

  if (name.length < 2) {
    fieldErrors.name = "Inserisci il nome del salone (almeno 2 caratteri).";
  } else if (name.length > 120) {
    fieldErrors.name = "Il nome non può superare 120 caratteri.";
  }

  if (address.length > 240) {
    fieldErrors.address = "L'indirizzo non può superare 240 caratteri.";
  }

  if (phone.length > 40) {
    fieldErrors.phone = "Il telefono non può superare 40 caratteri.";
  }

  if (email && (email.length > 254 || !isValidSalonEmail(email))) {
    fieldErrors.email = "Inserisci un indirizzo email valido.";
  }

  if (hasSalonSettingsErrors(fieldErrors)) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("salons")
    .update({
      name,
      address: address || null,
      phone: phone || null,
      email: email || null,
    })
    .eq("id", context.salonId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare i dati del salone. Riprova.",
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "Salone non trovato.",
    };
  }

  revalidatePath("/dashboard/salon");
  revalidatePath("/dashboard", "layout");

  return {
    status: "success",
    message: "Dati del salone aggiornati correttamente.",
  };
}
