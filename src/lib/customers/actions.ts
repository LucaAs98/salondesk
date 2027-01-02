"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import { normalizeUuid } from "@/lib/appointments/validation";
import {
  type CustomerActionFieldErrors,
  type CustomerActionState,
  hasCustomerErrors,
  isValidCustomerEmail,
  readTextField,
} from "@/lib/customers/validation";
import { createClient } from "@/lib/supabase/server";

const SESSION_ERROR = "Sessione non valida. Effettua nuovamente l'accesso.";

function revalidateCustomerPaths() {
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");
}

function parseCustomerForm(formData: FormData) {
  const firstName = readTextField(formData, "firstName");
  const lastName = readTextField(formData, "lastName");
  const phone = readTextField(formData, "phone");
  const email = readTextField(formData, "email").toLowerCase();
  const notes = readTextField(formData, "notes");
  const fieldErrors: CustomerActionFieldErrors = {};

  if (!firstName) {
    fieldErrors.firstName = "Inserisci il nome del cliente.";
  } else if (firstName.length > 80) {
    fieldErrors.firstName = "Il nome non può superare 80 caratteri.";
  }

  if (lastName.length > 80) {
    fieldErrors.lastName = "Il cognome non può superare 80 caratteri.";
  }

  if (phone.length > 40) {
    fieldErrors.phone = "Il telefono non può superare 40 caratteri.";
  }

  if (email && (email.length > 254 || !isValidCustomerEmail(email))) {
    fieldErrors.email = "Inserisci un indirizzo email valido.";
  }

  if (notes.length > 1000) {
    fieldErrors.notes = "Le note non possono superare 1000 caratteri.";
  }

  return { firstName, lastName, phone, email, notes, fieldErrors };
}

export async function createCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }

  const { firstName, lastName, phone, email, notes, fieldErrors } = parseCustomerForm(formData);

  if (hasCustomerErrors(fieldErrors)) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert({
    salon_id: context.salonId,
    first_name: firstName,
    last_name: lastName || null,
    phone: phone || null,
    email: email || null,
    notes: notes || null,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile salvare il cliente. Riprova.",
    };
  }

  revalidateCustomerPaths();
  return { status: "success", message: "Cliente creato correttamente." };
}

export async function updateCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }

  const customerId = normalizeUuid(formData.get("customerId"));
  const { firstName, lastName, phone, email, notes, fieldErrors } = parseCustomerForm(formData);

  if (!customerId) {
    fieldErrors.customerId = "Cliente non valido.";
  }

  if (hasCustomerErrors(fieldErrors) || !customerId) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .update({
      first_name: firstName,
      last_name: lastName || null,
      phone: phone || null,
      email: email || null,
      notes: notes || null,
    })
    .eq("id", customerId)
    .eq("salon_id", context.salonId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare il cliente. Riprova.",
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "Cliente non trovato.",
      fieldErrors: { customerId: "Cliente non trovato in questo salone." },
    };
  }

  revalidateCustomerPaths();
  return { status: "success", message: "Cliente aggiornato correttamente." };
}

export async function deleteCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: SESSION_ERROR };
  }

  const customerId = normalizeUuid(formData.get("customerId"));
  if (!customerId) {
    return {
      status: "error",
      message: "Cliente non valido.",
      fieldErrors: { customerId: "Cliente non valido." },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .delete()
    .eq("id", customerId)
    .eq("salon_id", context.salonId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return {
        status: "error",
        message:
          "Il cliente ha appuntamenti associati e non può essere eliminato. Elimina prima gli appuntamenti collegati.",
      };
    }
    return {
      status: "error",
      message: "Impossibile eliminare il cliente. Riprova.",
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "Cliente non trovato.",
      fieldErrors: { customerId: "Cliente non trovato in questo salone." },
    };
  }

  revalidateCustomerPaths();
  return { status: "success", message: "Cliente eliminato." };
}
