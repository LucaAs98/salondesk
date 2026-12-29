import { DEFAULT_TIMEZONE } from "@/lib/config";
import { type MembershipRole } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";

export interface SalonContext {
  userId: string;
  userEmail: string | null;
  fullName: string | null;
  salonId: string;
  salonName: string;
  timezone: string;
  role: MembershipRole;
  membershipId: string;
}

function getFullName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function getSalonContext(): Promise<SalonContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("id, role, full_name, salon:salons(id, name, timezone)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    return null;
  }

  const rawSalon = membership.salon;
  const salon = Array.isArray(rawSalon) ? rawSalon[0] : rawSalon;
  if (!salon) {
    return null;
  }

  return {
    userId: user.id,
    userEmail: user.email ?? null,
    fullName:
      getFullName(user.user_metadata?.full_name) ??
      getFullName(membership.full_name),
    salonId: salon.id,
    salonName: salon.name,
    timezone: salon.timezone || DEFAULT_TIMEZONE,
    role: membership.role,
    membershipId: membership.id,
  };
}
