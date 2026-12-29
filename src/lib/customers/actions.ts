"use server";

import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import {
  type CustomerActionState,
  readTextField,
} from "@/lib/customers/validation";
import { createClient } from "@/lib/supabase/server";

export async function createCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  const context = await getSalonContext();
  if (!context) {
    return { status: "error", message: "Sessione non valida. Riaccedi." };
  }

  const firstName = readTextField(formData, "firstName");
  const lastName = readTextField(formData, "lastName");
  const phone = readTextField(formData, "phone");

  if (!firstName) {
    return { status: "error", message: "Inserisci il nome del cliente." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert({
    salon_id: context.salonId,
    first_name: firstName,
    last_name: lastName || null,
    phone: phone || null,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile salvare il cliente. Riprova.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/appointments");

  return { status: "success", message: "Cliente creato." };
}
