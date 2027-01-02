"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin/auth";
import {
  type AdminActionFieldErrors,
  type AdminActionState,
  getAdminRole,
  getAdminStringValue,
  getNormalizedUuid,
  hasAdminErrors,
  isValidEmail,
} from "@/lib/admin/validation";
import { DEFAULT_TIMEZONE } from "@/lib/config";

const NOT_AUTHORIZED_MESSAGE = "Operazione consentita solo ai super amministratori.";

function revalidateAdminPaths() {
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard", "layout");
}

function parseSalonForm(formData: FormData) {
  const name = getAdminStringValue(formData.get("name"));
  const address = getAdminStringValue(formData.get("address"));
  const phone = getAdminStringValue(formData.get("phone"));
  const email = getAdminStringValue(formData.get("email")).toLowerCase();
  const fieldErrors: AdminActionFieldErrors = {};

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

  if (email) {
    if (email.length > 254 || !isValidEmail(email)) {
      fieldErrors.email = "Inserisci un indirizzo email valido.";
    }
  }

  return { name, address, phone, email, fieldErrors };
}

export async function createSalonAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const { name, address, phone, email, fieldErrors } = parseSalonForm(formData);

  if (hasAdminErrors(fieldErrors)) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const { error } = await session.supabase.from("salons").insert({
    name,
    address: address || null,
    phone: phone || null,
    email: email || null,
    timezone: DEFAULT_TIMEZONE,
    created_by: session.user.id,
  });

  if (error) {
    return {
      status: "error",
      message: "Impossibile creare il salone. Riprova.",
    };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Salone creato correttamente." };
}

export async function updateSalonAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const salonId = getNormalizedUuid(formData.get("salonId"));
  const { name, address, phone, email, fieldErrors } = parseSalonForm(formData);

  if (!salonId) {
    fieldErrors.salonId = "Salone non valido.";
  }

  if (hasAdminErrors(fieldErrors) || !salonId) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const { data, error } = await session.supabase
    .from("salons")
    .update({
      name,
      address: address || null,
      phone: phone || null,
      email: email || null,
    })
    .eq("id", salonId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare il salone. Riprova.",
    };
  }
  if (!data) {
    return {
      status: "error",
      message: "Salone non trovato.",
      fieldErrors: { salonId: "Salone non trovato." },
    };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Salone aggiornato correttamente." };
}

export async function deleteSalonAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const salonId = getNormalizedUuid(formData.get("salonId"));
  if (!salonId) {
    return {
      status: "error",
      message: "Salone non valido.",
      fieldErrors: { salonId: "Salone non valido." },
    };
  }

  const { error } = await session.supabase.rpc("admin_delete_salon", {
    p_salon_id: salonId,
  });

  if (error) {
    return { status: "error", message: "Impossibile eliminare il salone. Riprova." };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Salone eliminato." };
}

export async function assignMemberToSalonAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const salonId = getNormalizedUuid(formData.get("salonId"));
  const userId = getNormalizedUuid(formData.get("userId"));
  const role = getAdminRole(formData.get("role"));
  const fieldErrors: AdminActionFieldErrors = {};

  if (!salonId) {
    fieldErrors.salonId = "Seleziona un salone.";
  }
  if (!userId) {
    fieldErrors.userId = "Seleziona un utente.";
  }
  if (!role) {
    fieldErrors.role = "Seleziona un ruolo valido.";
  }

  if (hasAdminErrors(fieldErrors) || !salonId || !userId || !role) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const [salonRes, usersRes] = await Promise.all([
    session.supabase
      .from("salons")
      .select("id")
      .eq("id", salonId)
      .is("deleted_at", null)
      .maybeSingle(),
    session.supabase.rpc("admin_list_users"),
  ]);

  if (!salonRes.data) {
    return {
      status: "error",
      message: "Salone non trovato.",
      fieldErrors: { salonId: "Salone non trovato." },
    };
  }

  const targetUser = (usersRes.data ?? []).find((entry) => entry.id === userId);
  if (!targetUser) {
    return {
      status: "error",
      message: "Utente non trovato.",
      fieldErrors: { userId: "Utente non trovato." },
    };
  }

  const fullName =
    targetUser.full_name?.trim() || targetUser.email.split("@")[0]?.trim() || targetUser.email;

  const { error } = await session.supabase.from("memberships").upsert(
    {
      salon_id: salonId,
      user_id: userId,
      role,
      is_active: true,
      full_name: fullName,
      deleted_at: null,
    },
    { onConflict: "salon_id,user_id" },
  );

  if (error) {
    return {
      status: "error",
      message: "Impossibile assegnare il membro al salone. Riprova.",
    };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Membro assegnato al salone." };
}

export async function removeMemberFromSalonAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const membershipId = getNormalizedUuid(formData.get("membershipId"));
  if (!membershipId) {
    return {
      status: "error",
      message: "Membro non valido.",
      fieldErrors: { membershipId: "Membro non valido." },
    };
  }

  const { data, error } = await session.supabase
    .from("memberships")
    .update({ is_active: false, deleted_at: new Date().toISOString() })
    .eq("id", membershipId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    return { status: "error", message: "Impossibile rimuovere il membro dal salone. Riprova." };
  }
  if (!data) {
    return { status: "error", message: "Membro non trovato." };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Membro rimosso dal salone." };
}

export async function updateMemberNameAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { status: "error", message: NOT_AUTHORIZED_MESSAGE };
  }

  const membershipId = getNormalizedUuid(formData.get("membershipId"));
  const fullName = getAdminStringValue(formData.get("fullName"));
  const fieldErrors: AdminActionFieldErrors = {};

  if (!membershipId) {
    fieldErrors.membershipId = "Membro non valido.";
  }
  if (fullName.length < 2) {
    fieldErrors.fullName = "Il nome deve essere di almeno 2 caratteri.";
  } else if (fullName.length > 120) {
    fieldErrors.fullName = "Il nome non può superare 120 caratteri.";
  }

  if (hasAdminErrors(fieldErrors) || !membershipId) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const { data, error } = await session.supabase
    .from("memberships")
    .update({ full_name: fullName })
    .eq("id", membershipId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare il nome del membro. Riprova.",
    };
  }
  if (!data) {
    return { status: "error", message: "Membro non trovato." };
  }

  revalidateAdminPaths();
  return { status: "success", message: "Nome aggiornato correttamente." };
}
