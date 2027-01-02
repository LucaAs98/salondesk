"use server";

import { addMinutes, differenceInMinutes } from "date-fns";
import { revalidatePath } from "next/cache";
import { getSalonContext } from "@/lib/appointments/context";
import { combineLocalDateTime, isValidDateKey, normalizeDateKey } from "@/lib/appointments/date";
import { type AppointmentStatus } from "@/lib/domain/types";
import {
  type AgendaActionFieldErrors,
  type AgendaActionState,
  getStringValue,
  hasAgendaErrors,
  isActiveAppointmentStatus,
  isAppointmentStatus,
  normalizeUuid,
  STATUS_LABELS,
} from "@/lib/appointments/validation";
import { createClient } from "@/lib/supabase/server";

function overlapError(): string {
  return "Il collaboratore selezionato non è disponibile in questa fascia oraria.";
}

export async function createAppointmentAction(
  _prevState: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const context = await getSalonContext();
  if (!context) {
    return {
      status: "error",
      message: "Sessione non valida. Effettua nuovamente l'accesso.",
    };
  }

  const fieldErrors: AgendaActionFieldErrors = {};
  const customerId = normalizeUuid(formData.get("customerId"));
  const staffId = normalizeUuid(formData.get("staffId"));
  const rawDate = formData.get("date");
  const dateKey = normalizeDateKey(typeof rawDate === "string" ? rawDate : null);
  const startTime = getStringValue(formData.get("startTime"));
  const status: AppointmentStatus = "SCHEDULED";
  const notes = getStringValue(formData.get("notes"));
  const serviceIds = Array.from(
    new Set(
      formData
        .getAll("serviceIds")
        .map((value) => (typeof value === "string" ? value.trim() : ""))
        .filter(Boolean),
    ),
  );

  if (!customerId) {
    fieldErrors.customerId = "Seleziona un cliente.";
  }
  if (!staffId) {
    fieldErrors.staffId = "Seleziona un collaboratore.";
  }
  if (!isValidDateKey(dateKey)) {
    fieldErrors.date = "Seleziona una data valida.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    fieldErrors.startTime = "Inserisci un orario valido.";
  }
  if (!serviceIds.length) {
    fieldErrors.serviceIds = "Seleziona almeno un servizio.";
  }
  if (notes.length > 500) {
    fieldErrors.notes = "Le note non devono superare 500 caratteri.";
  }

  if (hasAgendaErrors(fieldErrors)) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const startsAt = combineLocalDateTime(dateKey, startTime, context.timezone);
  if (!startsAt) {
    return {
      status: "error",
      message: "Data o orario non validi.",
      fieldErrors: {
        date: "Controlla data e orario.",
      },
    };
  }

  const supabase = await createClient();

  const [customerRes, staffRes, servicesRes] = await Promise.all([
    supabase
      .from("customers")
      .select("id")
      .eq("id", customerId)
      .eq("salon_id", context.salonId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("id")
      .eq("id", staffId)
      .eq("salon_id", context.salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("services")
      .select("id, name, price, duration_minutes")
      .eq("salon_id", context.salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .in("id", serviceIds),
  ]);

  if (!customerRes.data) {
    fieldErrors.customerId = "Cliente non disponibile per questo salone.";
  }
  if (!staffRes.data) {
    fieldErrors.staffId = "Collaboratore non disponibile per questo salone.";
  }
  if (servicesRes.error || !servicesRes.data || servicesRes.data.length !== serviceIds.length) {
    fieldErrors.serviceIds = "Uno o più servizi non sono disponibili.";
  }

  if (hasAgendaErrors(fieldErrors)) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const selectedServices = servicesRes.data ?? [];
  const totalDurationMinutes = selectedServices.reduce(
    (sum, service) => sum + service.duration_minutes,
    0,
  );
  const endsAt = addMinutes(startsAt, totalDurationMinutes);
  const startsIso = startsAt.toISOString();
  const endsIso = endsAt.toISOString();

  const [appointmentsRes, timeOffRes] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, status")
      .eq("salon_id", context.salonId)
      .eq("staff_id", staffId)
      .lt("starts_at", endsIso)
      .gt("ends_at", startsIso),
    supabase
      .from("time_off")
      .select("id")
      .eq("salon_id", context.salonId)
      .eq("membership_id", staffId)
      .is("deleted_at", null)
      .lt("starts_at", endsIso)
      .gt("ends_at", startsIso),
  ]);

  const hasAppointmentConflict = (appointmentsRes.data ?? []).some((appointment) =>
    isActiveAppointmentStatus(appointment.status),
  );

  if (hasAppointmentConflict || (timeOffRes.data ?? []).length > 0) {
    return {
      status: "error",
      message: overlapError(),
      fieldErrors: {
        startTime: "Orario già occupato.",
      },
    };
  }

  const { data: appointment, error: insertError } = await supabase
    .from("appointments")
    .insert({
      salon_id: context.salonId,
      customer_id: customerId,
      staff_id: staffId,
      starts_at: startsIso,
      ends_at: endsIso,
      status,
      notes: notes || null,
    })
    .select("id")
    .single();

  if (insertError || !appointment) {
    return {
      status: "error",
      message: "Impossibile creare l'appuntamento. Riprova.",
      fieldErrors: {
        form: insertError?.message ?? "Errore durante il salvataggio.",
      },
    };
  }

  const { error: servicesInsertError } = await supabase.from("appointment_services").insert(
    selectedServices.map((service) => ({
      salon_id: context.salonId,
      appointment_id: appointment.id,
      service_id: service.id,
      service_name: service.name,
      unit_price: service.price,
      duration_minutes: service.duration_minutes,
      quantity: 1,
    })),
  );

  if (servicesInsertError) {
    await supabase
      .from("appointments")
      .delete()
      .eq("id", appointment.id)
      .eq("salon_id", context.salonId);

    return {
      status: "error",
      message: "Impossibile salvare i servizi dell'appuntamento.",
      fieldErrors: {
        form: servicesInsertError.message,
      },
    };
  }

  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Appuntamento creato correttamente.",
  };
}
export async function updateAppointmentAction(
  _prevState: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const context = await getSalonContext();
  if (!context) {
    return {
      status: "error",
      message: "Sessione non valida. Effettua nuovamente l'accesso.",
    };
  }

  const fieldErrors: AgendaActionFieldErrors = {};
  const appointmentId = normalizeUuid(formData.get("appointmentId"));
  const staffId = normalizeUuid(formData.get("staffId"));
  const rawDate = formData.get("date");
  const dateKey = normalizeDateKey(typeof rawDate === "string" ? rawDate : null);
  const startTime = getStringValue(formData.get("startTime"));
  const rawStatus = getStringValue(formData.get("status"));
  const status = isAppointmentStatus(rawStatus) ? rawStatus : null;
  const notes = getStringValue(formData.get("notes"));

  if (!appointmentId) {
    fieldErrors.appointmentId = "Appuntamento non valido.";
  }
  if (!staffId) {
    fieldErrors.staffId = "Seleziona un operatore.";
  }
  if (!isValidDateKey(dateKey)) {
    fieldErrors.date = "Seleziona una data valida.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    fieldErrors.startTime = "Inserisci un orario valido.";
  }
  if (!status) {
    fieldErrors.status = "Seleziona uno stato valido.";
  }
  if (notes.length > 500) {
    fieldErrors.notes = "Le note non devono superare 500 caratteri.";
  }

  if (hasAgendaErrors(fieldErrors) || !status) {
    return {
      status: "error",
      message: "Controlla i campi evidenziati.",
      fieldErrors,
    };
  }

  const startsAt = combineLocalDateTime(dateKey, startTime, context.timezone);
  if (!startsAt) {
    return {
      status: "error",
      message: "Data o orario non validi.",
      fieldErrors: { date: "Controlla data e orario." },
    };
  }

  const supabase = await createClient();
  const [appointmentRes, staffRes] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, starts_at, ends_at")
      .eq("id", appointmentId)
      .eq("salon_id", context.salonId)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("id")
      .eq("id", staffId)
      .eq("salon_id", context.salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  if (!appointmentRes.data) {
    return {
      status: "error",
      message: "Appuntamento non trovato.",
      fieldErrors: { appointmentId: "Appuntamento non trovato." },
    };
  }
  if (!staffRes.data) {
    return {
      status: "error",
      message: "Collaboratore non disponibile.",
      fieldErrors: { staffId: "Collaboratore non disponibile per questo salone." },
    };
  }

  const durationMinutes = Math.max(
    15,
    differenceInMinutes(
      new Date(appointmentRes.data.ends_at),
      new Date(appointmentRes.data.starts_at),
    ),
  );
  const endsAt = addMinutes(startsAt, durationMinutes);
  const startsIso = startsAt.toISOString();
  const endsIso = endsAt.toISOString();

  if (isActiveAppointmentStatus(status)) {
    const [appointmentsRes, timeOffRes] = await Promise.all([
      supabase
        .from("appointments")
        .select("id, status")
        .eq("salon_id", context.salonId)
        .eq("staff_id", staffId)
        .neq("id", appointmentId)
        .lt("starts_at", endsIso)
        .gt("ends_at", startsIso),
      supabase
        .from("time_off")
        .select("id")
        .eq("salon_id", context.salonId)
        .eq("membership_id", staffId)
        .is("deleted_at", null)
        .lt("starts_at", endsIso)
        .gt("ends_at", startsIso),
    ]);

    const hasAppointmentConflict = (appointmentsRes.data ?? []).some((appointment) =>
      isActiveAppointmentStatus(appointment.status),
    );

    if (hasAppointmentConflict || (timeOffRes.data ?? []).length > 0) {
      return {
        status: "error",
        message: "Operatore occupato o in assenza in questa fascia.",
        fieldErrors: { startTime: "Fascia non disponibile." },
      };
    }
  }

  const { error: updateError } = await supabase
    .from("appointments")
    .update({
      staff_id: staffId,
      starts_at: startsIso,
      ends_at: endsIso,
      status,
      notes: notes || null,
    })
    .eq("id", appointmentId)
    .eq("salon_id", context.salonId);

  if (updateError) {
    return {
      status: "error",
      message: "Impossibile aggiornare l'appuntamento.",
      fieldErrors: { form: updateError.message },
    };
  }

  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Appuntamento aggiornato.",
  };
}

export async function updateAppointmentStatusAction(
  appointmentId: string,
  nextStatus: AppointmentStatus,
): Promise<{ status: "success" | "error"; message?: string }> {
  const context = await getSalonContext();
  if (!context) {
    return {
      status: "error",
      message: "Sessione non valida. Effettua nuovamente l'accesso.",
    };
  }

  const id = normalizeUuid(appointmentId);
  if (!id || !isAppointmentStatus(nextStatus)) {
    return {
      status: "error",
      message: "Dati appuntamento non validi.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: nextStatus })
    .eq("id", id)
    .eq("salon_id", context.salonId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      status: "error",
      message: "Impossibile aggiornare lo stato dell'appuntamento.",
    };
  }
  if (!data) {
    return {
      status: "error",
      message: "Appuntamento non trovato.",
    };
  }

  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: `Stato aggiornato: ${STATUS_LABELS[nextStatus]}.`,
  };
}
