import { createClient } from "@/lib/supabase/server";
import { type SalonClosure } from "./closures-types";

export async function getSalonClosures(salonId: string): Promise<SalonClosure[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("salon_closures")
    .select(
      "id, salon_id, name, starts_at, ends_at, is_recurring, recurrence_rule, created_at, updated_at",
    )
    .eq("salon_id", salonId)
    .order("starts_at", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    salonId: row.salon_id,
    name: row.name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    isRecurring: row.is_recurring,
    recurrenceRule: row.recurrence_rule,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
