import { isActiveAppointmentStatus } from "@/lib/appointments/validation";
import { DEFAULT_TIMEZONE } from "@/lib/config";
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

export interface DashboardTimeOff {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface DashboardTopService {
  name: string;
  bookingsCount: number;
  totalRevenue: number;
}

export interface DashboardData {
  user: {
    id: string;
    email: string | null;
    fullName: string | null;
  };
  salon: DashboardSalon | null;
  role: MembershipRole | null;
  kpis: {
    todayAppointmentsCount: number;
    todayConfirmedCount: number;
    todayEstimatedRevenue: number;
    totalCustomersCount: number;
    activeServicesCount: number;
  };
  upcomingAppointments: DashboardAppointment[];
  upcomingTimeOff: DashboardTimeOff[];
  topServices: DashboardTopService[];
}

function getDatePartsInTimeZone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // YYYY-MM-DD
}

function isSameLocalDay(isoA: string, dateKeyB: string, timeZone: string): boolean {
  return getDatePartsInTimeZone(new Date(isoA), timeZone) === dateKeyB;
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

  const fullName =
    typeof user.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim().length > 0
      ? user.user_metadata.full_name.trim()
      : null;

  const userSummary = {
    id: user.id,
    email: user.email ?? null,
    fullName,
  };

  const { data: membershipData } = await supabase
    .from("memberships")
    .select(
      "id, role, salon:salons(id, name, slug, phone, email, address, timezone)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const rawSalon = membershipData?.salon;
  const salonRow = Array.isArray(rawSalon) ? rawSalon[0] : rawSalon;

  if (!membershipData || !salonRow) {
    return {
      user: userSummary,
      salon: null,
      role: null,
      kpis: {
        todayAppointmentsCount: 0,
        todayConfirmedCount: 0,
        todayEstimatedRevenue: 0,
        totalCustomersCount: 0,
        activeServicesCount: 0,
      },
      upcomingAppointments: [],
      upcomingTimeOff: [],
      topServices: [],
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
  const todayKey = getDatePartsInTimeZone(now, salon.timezone);

  // Query window: from 24h ago (covers start of local day across timezones) to +14 days
  const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const [
    appointmentsRes,
    customersCountRes,
    activeServicesCountRes,
    timeOffRes,
    topServicesRes,
  ] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, notes, customer:customers(first_name, last_name, phone), appointment_services(service_name, unit_price, duration_minutes, quantity)"
      )
      .eq("salon_id", salon.id)
      .gte("starts_at", windowStart)
      .lte("starts_at", windowEnd)
      .order("starts_at", { ascending: true }),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("salon_id", salon.id),
    supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("salon_id", salon.id)
      .eq("is_active", true),
    supabase
      .from("time_off")
      .select("id, starts_at, ends_at, reason")
      .eq("salon_id", salon.id)
      .gte("ends_at", now.toISOString())
      .order("starts_at", { ascending: true })
      .limit(5),
    supabase
      .from("appointment_services")
      .select("service_name, unit_price, quantity")
      .eq("salon_id", salon.id)
      .limit(200),
  ]);

  const mappedAppointments: DashboardAppointment[] = (
    appointmentsRes.data ?? []
  ).map((row) => {
    const rawCustomer = row.customer;
    const customer = Array.isArray(rawCustomer) ? rawCustomer[0] : rawCustomer;
    const customerName = customer
      ? [customer.first_name, customer.last_name].filter(Boolean).join(" ")
      : "Cliente";

    const services: DashboardAppointmentService[] = (
      row.appointment_services ?? []
    ).map((s) => ({
      serviceName: s.service_name,
      unitPrice: Number(s.unit_price),
      durationMinutes: s.duration_minutes,
      quantity: s.quantity,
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
      customerName,
      customerPhone: customer?.phone ?? null,
      services,
      totalAmount,
    };
  });

  const todayAppointments = mappedAppointments.filter((a) =>
    isSameLocalDay(a.startsAt, todayKey, salon.timezone)
  );

  const todayConfirmedCount = todayAppointments.filter(
    (a) => a.status === "CONFIRMED" || a.status === "COMPLETED"
  ).length;

  const todayEstimatedRevenue = todayAppointments
    .filter((a) => isActiveAppointmentStatus(a.status))
    .reduce((sum, a) => sum + a.totalAmount, 0);

  // Upcoming appointments: from today onwards, excluding cancelled/no-show if future, limited to 8
  const upcomingAppointments = mappedAppointments
    .filter(
      (a) =>
        isSameLocalDay(a.startsAt, todayKey, salon.timezone) ||
        new Date(a.startsAt) >= now
    )
    .slice(0, 8);

  const serviceStats = new Map<
    string,
    { bookingsCount: number; totalRevenue: number }
  >();

  for (const row of topServicesRes.data ?? []) {
    const existing = serviceStats.get(row.service_name) ?? {
      bookingsCount: 0,
      totalRevenue: 0,
    };
    existing.bookingsCount += row.quantity;
    existing.totalRevenue += Number(row.unit_price) * row.quantity;
    serviceStats.set(row.service_name, existing);
  }

  const topServices: DashboardTopService[] = Array.from(serviceStats.entries())
    .map(([name, stats]) => ({
      name,
      bookingsCount: stats.bookingsCount,
      totalRevenue: stats.totalRevenue,
    }))
    .sort((a, b) => b.bookingsCount - a.bookingsCount)
    .slice(0, 4);

  const upcomingTimeOff: DashboardTimeOff[] = (timeOffRes.data ?? []).map(
    (row) => ({
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      reason: row.reason,
    })
  );

  return {
    user: userSummary,
    salon,
    role,
    kpis: {
      todayAppointmentsCount: todayAppointments.length,
      todayConfirmedCount,
      todayEstimatedRevenue,
      totalCustomersCount: customersCountRes.count ?? 0,
      activeServicesCount: activeServicesCountRes.count ?? 0,
    },
    upcomingAppointments,
    upcomingTimeOff,
    topServices,
  };
}


