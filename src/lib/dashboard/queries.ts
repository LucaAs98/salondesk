import { combineLocalDateTime, getLocalDateKey } from "@/lib/appointments/date";
import {
  buildCustomerName,
  getAgendaOptions,
  type AgendaOptions,
} from "@/lib/appointments/queries";
import { isActiveAppointmentStatus } from "@/lib/appointments/validation";
import { CLOSING_HOUR, DEFAULT_TIMEZONE } from "@/lib/config";
import {
  type AppointmentStatus,
  type MembershipRole,
} from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";

export type { AppointmentStatus, MembershipRole } from "@/lib/domain/types";

export interface DashboardSalon {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  timezone: string;
}

export interface DashboardAppointmentService {
  serviceName: string;
  unitPrice: number;
  durationMinutes: number;
  quantity: number;
}

export interface DashboardAppointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  notes: string | null;
  customerName: string;
  customerPhone: string | null;
  services: DashboardAppointmentService[];
  totalAmount: number;
}

export interface DashboardStats {
  todayAppointmentsCount: number;
  todayConfirmedCount: number;
  todayEstimatedRevenue: number;
  closingTime: string;
  minutesUntilClosing: number;
}

export interface DashboardData {
  user: {
    id: string;
    email: string | null;
    fullName: string | null;
  };
  salon: DashboardSalon | null;
  role: MembershipRole | null;
  stats: DashboardStats;
  upcomingAppointments: DashboardAppointment[];
  options: AgendaOptions;
}

const EMPTY_OPTIONS: AgendaOptions = {
  staff: [],
  customers: [],
  services: [],
};

const EMPTY_STATS: DashboardStats = {
  todayAppointmentsCount: 0,
  todayConfirmedCount: 0,
  todayEstimatedRevenue: 0,
  closingTime: `${String(CLOSING_HOUR).padStart(2, "0")}:00`,
  minutesUntilClosing: 0,
};

function isSameLocalDay(
  iso: string,
  dateKey: string,
  timeZone: string
): boolean {
  return getLocalDateKey(new Date(iso), timeZone) === dateKey;
}

export async function getDashboardData(): Promise<DashboardData | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const metadataFullName =
    typeof user.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim().length > 0
      ? user.user_metadata.full_name.trim()
      : null;

  const { data: membershipData } = await supabase
    .from("memberships")
    .select(
      "id, role, full_name, salon:salons(id, name, slug, phone, email, address, timezone)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const membershipFullName =
    typeof membershipData?.full_name === "string" &&
    membershipData.full_name.trim().length > 0
      ? membershipData.full_name.trim()
      : null;
  const fullName = metadataFullName ?? membershipFullName;

  const userSummary = {
    id: user.id,
    email: user.email ?? null,
    fullName,
  };

  const rawSalon = membershipData?.salon;
  const salonRow = Array.isArray(rawSalon) ? rawSalon[0] : rawSalon;

  if (!membershipData || !salonRow) {
    return {
      user: userSummary,
      salon: null,
      role: null,
      stats: EMPTY_STATS,
      upcomingAppointments: [],
      options: EMPTY_OPTIONS,
    };
  }

  const salon: DashboardSalon = {
    id: salonRow.id,
    name: salonRow.name,
    slug: salonRow.slug,
    phone: salonRow.phone,
    email: salonRow.email,
    address: salonRow.address,
    timezone: salonRow.timezone || DEFAULT_TIMEZONE,
  };

  const role = membershipData.role;
  const now = new Date();
  const todayKey = getLocalDateKey(now, salon.timezone);
  const displayName = fullName ?? userSummary.email ?? "Tu";

  // Finestra query: da 24h fa (copre l'inizio della giornata locale) a +14 giorni.
  const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const [appointmentsRes, options] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, notes, customer:customers(first_name, last_name, phone), appointment_services(service_name, unit_price, duration_minutes, quantity)"
      )
      .eq("salon_id", salon.id)
      .gte("starts_at", windowStart)
      .lte("starts_at", windowEnd)
      .order("starts_at", { ascending: true }),
    getAgendaOptions({
      salonId: salon.id,
      userId: user.id,
      displayName,
    }),
  ]);

  const mappedAppointments: DashboardAppointment[] = (
    appointmentsRes.data ?? []
  ).map((row) => {
    const rawCustomer = row.customer;
    const customer =
      (Array.isArray(rawCustomer) ? rawCustomer[0] : rawCustomer) ?? null;

    const services: DashboardAppointmentService[] = (
      row.appointment_services ?? []
    ).map((service) => ({
      serviceName: service.service_name,
      unitPrice: Number(service.unit_price),
      durationMinutes: service.duration_minutes,
      quantity: service.quantity,
    }));

    const totalAmount = services.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    return {
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
      notes: row.notes,
      customerName: buildCustomerName(customer),
      customerPhone: customer?.phone ?? null,
      services,
      totalAmount,
    };
  });

  const todayAppointments = mappedAppointments.filter((appointment) =>
    isSameLocalDay(appointment.startsAt, todayKey, salon.timezone)
  );

  const todayConfirmedCount = todayAppointments.filter(
    (appointment) =>
      appointment.status === "CONFIRMED" ||
      appointment.status === "COMPLETED"
  ).length;

  const todayEstimatedRevenue = todayAppointments
    .filter((appointment) => isActiveAppointmentStatus(appointment.status))
    .reduce((sum, appointment) => sum + appointment.totalAmount, 0);

  const closingTime = `${String(CLOSING_HOUR).padStart(2, "0")}:00`;
  const closingDate = combineLocalDateTime(
    todayKey,
    closingTime,
    salon.timezone
  );
  const minutesUntilClosing = closingDate
    ? Math.round((closingDate.getTime() - now.getTime()) / 60000)
    : 0;

  // Prossimi appuntamenti: quelli di oggi + i futuri, in ordine cronologico.
  const upcomingAppointments = mappedAppointments
    .filter(
      (appointment) =>
        isSameLocalDay(appointment.startsAt, todayKey, salon.timezone) ||
        new Date(appointment.startsAt) >= now
    )
    .slice(0, 8);

  return {
    user: userSummary,
    salon,
    role,
    stats: {
      todayAppointmentsCount: todayAppointments.length,
      todayConfirmedCount,
      todayEstimatedRevenue,
      closingTime,
      minutesUntilClosing,
    },
    upcomingAppointments,
    options,
  };
}
