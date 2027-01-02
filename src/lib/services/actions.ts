"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import { normalizeUuid } from "@/lib/appointments/validation";
import {
  type ServiceActionFieldErrors,
  type ServiceActionState,
  hasServiceErrors,
  isServiceManagerRole,
  MAX_SERVICE_DESCRIPTION_LENGTH,
  MAX_SERVICE_DURATION_MINUTES,
  MAX_SERVICE_NAME_LENGTH,
  parseServicePrice,
  readServiceField,
} from "@/lib/services/validation";
import { createClient } from "@/lib/supabase/server";

const SESSION_ERROR = "Sessione non valida. Effettua nuovamente l'accesso.";
const PERMISSION_ERROR = "Non hai i permessi per modificare i servizi del salone.";

function revalidateServicePaths() {
  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");
}

function parseServiceForm(formData: FormData) {
  const name = readServiceField(formData, "name");
  const description = readServiceField(formData, "description");
  const durationText = readServiceField(formData, "durationMinutes");
  const priceText = readServiceField(formData, "price");
  const isActive = readServiceField(formData, "isActive") !== "false";
  const fieldErrors: ServiceActionFieldErrors = {};

  if (!name) {
    fieldErrors.name = "Inserisci il nome del servizio.";
  } else if (name.length > MAX_SERVICE_NAME_LENGTH) {
    fieldErrors.name = `Il nome non può superare ${MAX_SERVICE_NAME_LENGTH} caratteri.`;
  }

  if (description.length > MAX_SERVICE_DESCRIPTION_LENGTH) {
    fieldErrors.description = `La descrizione non può superare ${MAX_SERVICE_DESCRIPTION_LENGTH} caratteri.`;
  }

  const durationMinutes = /^\d+$/.test(durationText) ? Number(durationText) : NaN;
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes <= 0 ||
    durationMinutes > MAX_SERVICE_DURATION_MINUTES
  ) {
    fieldErrors.durationMinutes = `Inserisci una durata in minuti maggiore di 0 (max ${MAX_SERVICE_DURATION_MINUTES}).`;
  }

  const price = parseServicePrice(priceText);
  if (price === null) {
    fieldErrors.price = "Inserisci un prezzo valido (es. 25,00).";
  }

  return { name, description, durationMinutes, price, isActive, fieldErrors };
}

export async function createServiceAction(
  _prevState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isServiceManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const { name, description, durationMinutes, price, isActive, fieldErrors } =
    parseServiceForm(formData);

  if (hasServiceErrors(fieldErrors) || price === null) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("services").insert({
    salon_id: context.salonId,
    name,
    description: description || null,
    duration_minutes: durationMinutes,
    price,
    is_active: isActive,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile salvare il servizio. Riprova.",
    };
  }

  revalidateServicePaths();
  return { status: "success", message: "Servizio creato correttamente." };
}

export async function updateServiceAction(
  _prevState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isServiceManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const serviceId = normalizeUuid(formData.get("serviceId"));
  const { name, description, durationMinutes, price, isActive, fieldErrors } =
    parseServiceForm(formData);

  if (!serviceId) {
    fieldErrors.serviceId = "Servizio non valido.";
  }

  if (hasServiceErrors(fieldErrors) || !serviceId || price === null) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .update({
      name,
      description: description || null,
      duration_minutes: durationMinutes,
      price,
      is_active: isActive,
    })
    .eq("id", serviceId)
    .eq("salon_id", context.salonId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare il servizio. Riprova.",
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "Servizio non trovato.",
      fieldErrors: { serviceId: "Servizio non trovato in questo salone." },
    };
  }

  revalidateServicePaths();
  return { status: "success", message: "Servizio aggiornato correttamente." };
}

export async function deleteServiceAction(
  _prevState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }
  if (!isServiceManagerRole(context.role)) {
    return { status: "error", message: PERMISSION_ERROR };
  }

  const serviceId = normalizeUuid(formData.get("serviceId"));
  if (!serviceId) {
    return {
      status: "error",
      message: "Servizio non valido.",
      fieldErrors: { serviceId: "Servizio non valido." },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .delete()
    .eq("id", serviceId)
    .eq("salon_id", context.salonId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return {
        status: "error",
        message:
          "Il servizio è associato ad appuntamenti esistenti e non può essere eliminato. Disattivalo invece di eliminarlo.",
      };
    }
    return {
      status: "error",
      message: "Impossibile eliminare il servizio. Riprova.",
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "Servizio non trovato.",
      fieldErrors: { serviceId: "Servizio non trovato in questo salone." },
    };
  }

  revalidateServicePaths();
  return { status: "success", message: "Servizio eliminato." };
}
