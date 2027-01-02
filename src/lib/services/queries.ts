import { type Service } from "@/lib/services/types";
import { createClient } from "@/lib/supabase/server";

export async function getServices(salonId: string): Promise<Service[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, description, duration_minutes, price, is_active, created_at, updated_at")
    .eq("salon_id", salonId)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (error) {
    throw new Error("Impossibile caricare i servizi del salone.");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    durationMinutes: row.duration_minutes,
    price: Number(row.price),
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
