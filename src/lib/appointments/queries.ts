import { createClient } from "@/lib/supabase/server";
import { getLocalDateKey } from "@/lib/appointments/date";
import { type AppointmentStatus, type MembershipRole } from "@/lib/domain/types";
import { type SalonContext } from "@/lib/appointments/context";
import { isAppointmentStatus } from "@/lib/appointments/validation";

export interface AgendaAppointmentService {
  serviceName: string;
  unitPrice: number;
  durationMinutes: number;
  quantity: number;
}

export interface AgendaAppointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  notes: string | null;
  customerName: string;
  customerPhone: string | null;
  staffId: string | null;
  services: AgendaAppointmentService[];
  totalAmount: number;
  totalDurationMinutes: number;
}

export interface AgendaStaff {
  id: string;
  role: MembershipRole;
  label: string;
  isCurrentUser: boolean;
  /** Indice del colore della palette staff (1-6), se impostato a DB. */
  colorIndex: number | null;
}

export interface AgendaCustomerOption {
  id: string;
  label: string;
  phone: string | null;
}

export interface AgendaServiceOption {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export interface AgendaTimeOff {
  id: string;
  membershipId: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface AgendaData {
  appointments: AgendaAppointment[];
  timeOff: AgendaTimeOff[];
  staff: AgendaStaff[];
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  todayKey: string;
}

export interface AgendaFilters {
  staffId?: string;
  status?: string;
}

export interface AgendaOptions {
  staff: AgendaStaff[];
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
}

/** Opzioni dei form (operatori, clienti, servizi), condivise tra agenda e dashboard. */
export async function getAgendaOptions({
  salonId,
  userId,
  displayName,
}: {
  salonId: string;
  userId: string;
  displayName: string;
}): Promise<AgendaOptions> {
  const supabase = await createClient();

  const [staffRes, customersRes, servicesRes] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, user_id, role, is_active, full_name, color_index")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("customers")
      .select("id, first_name, last_name, phone")
      .eq("salon_id", salonId)
      .is("deleted_at", null)
      .order("first_name", { ascending: true }),
    supabase
      .from("services")
      .select("id, name, price, duration_minutes")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("name", { ascending: true }),
  ]);

  const staff: AgendaStaff[] = (staffRes.data ?? []).map((row) => {
    const fullName =
      typeof row.full_name === "string" && row.full_name.trim().length > 0
        ? row.full_name.trim()
        : null;

    return {
      id: row.id,
      role: row.role,
      isCurrentUser: row.user_id === userId,
      colorIndex: row.color_index ?? null,
      label:
        row.user_id === userId
          ? `${displayName} (tu)`
          : (fullName ?? `Collaboratore ${row.id.slice(0, 8)}`),
    };
  });

  const customers: AgendaCustomerOption[] = (customersRes.data ?? []).map((row) => ({
    id: row.id,
    label: buildCustomerName(row),
    phone: row.phone,
  }));

  const services: AgendaServiceOption[] = (servicesRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    price: Number(row.price),
    durationMinutes: row.duration_minutes,
  }));

  return { staff, customers, services };
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value;
  }
  return value ? [value] : [];
}

export function buildCustomerName(
  customer: {
    first_name?: string | null;
    last_name?: string | null;
  } | null,
): string {
  if (!customer) {
    return "Cliente";
  }
  const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ");
  return name || "Cliente";
}

export async function getAgendaData(
  context: SalonContext,
  window: { startIso: string; endIso: string },
  filters: AgendaFilters = {},
): Promise<AgendaData> {
  const supabase = await createClient();

  const displayName = context.fullName ?? context.userEmail ?? "Tu";

  const [appointmentsRes, timeOffRes, options] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, notes, staff_id, customer:customers(first_name, last_name, phone), appointment_services(service_name, unit_price, duration_minutes, quantity)",
      )
      .eq("salon_id", context.salonId)
      .gte("starts_at", window.startIso)
      .lte("starts_at", window.endIso)
      .order("starts_at", { ascending: true }),
    supabase
      .from("time_off")
      .select("id, membership_id, starts_at, ends_at, reason")
      .eq("salon_id", context.salonId)
      .is("deleted_at", null)
      .gte("starts_at", window.startIso)
      .lte("starts_at", window.endIso)
      .order("starts_at", { ascending: true }),
    getAgendaOptions({
      salonId: context.salonId,
      userId: context.userId,
      displayName,
    }),
  ]);

  const rawAppointments = appointmentsRes.data ?? [];
  const todayKey = getLocalDateKey(new Date(), context.timezone);

  let appointments: AgendaAppointment[] = rawAppointments.map((row) => {
    const customer = asArray(row.customer)[0] ?? null;
    const services: AgendaAppointmentService[] = (row.appointment_services ?? []).map(
      (service) => ({
        serviceName: service.service_name,
        unitPrice: Number(service.unit_price),
        durationMinutes: service.duration_minutes,
        quantity: service.quantity,
      }),
    );

    return {
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: isAppointmentStatus(row.status) ? row.status : "SCHEDULED",
      notes: row.notes,
      customerName: buildCustomerName(customer),
      customerPhone: customer?.phone ?? null,
      staffId: row.staff_id ?? null,
      services,
      totalAmount: services.reduce((sum, service) => sum + service.unitPrice * service.quantity, 0),
      totalDurationMinutes: services.reduce(
        (sum, service) => sum + service.durationMinutes * service.quantity,
        0,
      ),
    };
  });

  if (filters.staffId) {
    appointments = appointments.filter((appointment) => appointment.staffId === filters.staffId);
  }
  if (filters.status && isAppointmentStatus(filters.status)) {
    appointments = appointments.filter((appointment) => appointment.status === filters.status);
  }

  const timeOff: AgendaTimeOff[] = (timeOffRes.data ?? []).map((row) => ({
    id: row.id,
    membershipId: row.membership_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    reason: row.reason,
  }));

  return {
    appointments,
    timeOff,
    ...options,
    todayKey,
  };
}
