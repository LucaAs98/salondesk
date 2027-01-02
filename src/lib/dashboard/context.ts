import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_TIMEZONE } from "@/lib/config";
import { type MembershipRole } from "@/lib/domain/types";
import { isMembershipRole } from "@/lib/appointments/validation";
import { ACTIVE_SALON_COOKIE, type SalonSwitchOption } from "@/lib/dashboard/selection";
import { createClient } from "@/lib/supabase/server";

export interface DashboardSalonContext {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  timezone: string;
}

export interface DashboardContext {
  userId: string;
  userEmail: string | null;
  fullName: string | null;
  displayName: string;
  role: MembershipRole | null;
  membershipId: string | null;
  salon: DashboardSalonContext | null;
  salons: SalonSwitchOption[];
}

function getFullName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const getDashboardContext = cache(async (): Promise<DashboardContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const cookieStore = await cookies();
  const selectedSalonId = cookieStore.get(ACTIVE_SALON_COOKIE)?.value ?? null;

  const { data: membershipRows } = await supabase
    .from("memberships")
    .select(
      "id, role, full_name, salon:salons(id, name, timezone, address, phone, email, deleted_at)",
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  const options: Array<{
    membershipId: string;
    role: MembershipRole;
    fullName: string | null;
    salon: DashboardSalonContext;
  }> = [];

  for (const row of membershipRows ?? []) {
    if (!isMembershipRole(row.role)) {
      continue;
    }

    const rawSalon = row.salon;
    const salonRow = Array.isArray(rawSalon) ? rawSalon[0] : rawSalon;
    if (!salonRow || salonRow.deleted_at) {
      continue;
    }

    options.push({
      membershipId: row.id,
      role: row.role,
      fullName: getFullName(row.full_name),
      salon: {
        id: salonRow.id,
        name: salonRow.name,
        phone: salonRow.phone,
        email: salonRow.email,
        address: salonRow.address,
        timezone: salonRow.timezone || DEFAULT_TIMEZONE,
      },
    });
  }

  const selected =
    options.find((option) => option.salon.id === selectedSalonId) ?? options[0] ?? null;

  const metadataFullName = getFullName(user.user_metadata?.full_name);
  const fullName = metadataFullName ?? selected?.fullName ?? null;

  return {
    userId: user.id,
    userEmail: user.email ?? null,
    fullName,
    displayName: fullName ?? user.email ?? "Utente",
    role: selected?.role ?? null,
    membershipId: selected?.membershipId ?? null,
    salon: selected?.salon ?? null,
    salons: options.map((option) => ({
      salonId: option.salon.id,
      salonName: option.salon.name,
      role: option.role,
    })),
  };
});
