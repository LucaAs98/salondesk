import { type Customer } from "@/lib/customers/types";
import { createClient } from "@/lib/supabase/server";

export async function getCustomers(salonId: string): Promise<Customer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("id, first_name, last_name, phone, email, notes, created_at, updated_at")
    .eq("salon_id", salonId)
    .is("deleted_at", null)
    .order("last_name", { ascending: true, nullsFirst: false })
    .order("first_name", { ascending: true });

  if (error) {
    throw new Error("Impossibile caricare i clienti del salone.");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
