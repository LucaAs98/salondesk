import { cache } from "react";
import { DEFAULT_TIMEZONE } from "@/lib/config";
import { type MembershipRole } from "@/lib/domain/types";
import { isMembershipRole } from "@/lib/appointments/validation";
import { createClient } from "@/lib/supabase/server";

export interface DashboardSalonContext {
  id: string;
  name: string;
  slug: string;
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
}

function getFullName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const getDashboardContext = cache(
  async (): Promise<DashboardContext | null> => {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const metadataFullName = getFullName(user.user_metadata?.full_name);

    const { data: membership } = await supabase
      .from("memberships")
      .select(
        "id, role, full_name, salon:salons(id, name, slug, timezone, address, phone, email)"
      )
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const membershipFullName = getFullName(membership?.full_name);
    const fullName = metadataFullName ?? membershipFullName;
    const role =
      membership && isMembershipRole(membership.role) ? membership.role : null;

    const rawSalon = membership?.salon;
    const salonRow = Array.isArray(rawSalon) ? rawSalon[0] : rawSalon;

    return {
      userId: user.id,
      userEmail: user.email ?? null,
      fullName,
      displayName: fullName ?? user.email ?? "Utente",
      role,
      membershipId: membership?.id ?? null,
      salon:
        membership && role && salonRow
          ? {
              id: salonRow.id,
              name: salonRow.name,
              slug: salonRow.slug,
              phone: salonRow.phone,
              email: salonRow.email,
              address: salonRow.address,
              timezone: salonRow.timezone || DEFAULT_TIMEZONE,
            }
          : null,
    };
  }
);
