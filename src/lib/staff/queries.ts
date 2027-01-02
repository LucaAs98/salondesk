import { type MembershipRole } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import {
  type StaffMember,
  type StaffScheduleSlot,
  type StaffTimeOff,
  type StaffWorkspaceData,
} from "./types";

export async function getStaffWorkspaceData(salonId: string): Promise<StaffWorkspaceData> {
  const supabase = await createClient();

  const [membersRes, schedulesRes, timeOffRes] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, user_id, full_name, role, is_active, color_index")
      .eq("salon_id", salonId)
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("staff_schedules")
      .select("id, membership_id, day_of_week, start_minute, end_minute, is_active")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .order("day_of_week", { ascending: true })
      .order("start_minute", { ascending: true }),
    supabase
      .from("time_off")
      .select("id, membership_id, starts_at, ends_at, reason, created_at")
      .eq("salon_id", salonId)
      .is("deleted_at", null)
      .order("starts_at", { ascending: true }),
  ]);

  const members: StaffMember[] = (membersRes.data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name?.trim() || "Dipendente",
    role: row.role as MembershipRole,
    isActive: row.is_active,
    colorIndex: row.color_index,
  }));

  const memberIds = new Set(members.map((member) => member.id));

  const schedules: StaffScheduleSlot[] = (schedulesRes.data ?? [])
    .filter((row) => memberIds.has(row.membership_id))
    .map((row) => ({
      id: row.id,
      membershipId: row.membership_id,
      dayOfWeek: row.day_of_week,
      startMinute: row.start_minute,
      endMinute: row.end_minute,
      isActive: row.is_active,
    }));

  const timeOff: StaffTimeOff[] = (timeOffRes.data ?? [])
    .filter((row) => memberIds.has(row.membership_id))
    .map((row) => ({
      id: row.id,
      membershipId: row.membership_id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      reason: row.reason,
      createdAt: row.created_at,
    }));

  return { members, schedules, timeOff };
}
