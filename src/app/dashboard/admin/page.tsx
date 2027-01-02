import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import AdminPanel from "@/app/dashboard/admin/AdminPanel";
import { isSuperAdmin } from "@/lib/admin/auth";
import { type AdminMembership, type AdminSalon, type AdminUser } from "@/lib/admin/types";
import { isMembershipRole } from "@/lib/appointments/validation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { createClient } from "@/lib/supabase/server";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Amministrazione | SalonDesk",
  description: "Gestione saloni e membri per i super amministratori.",
};

async function AdminContent() {
  await io();

  const context = await getDashboardContext();
  if (!context) {
    redirect("/login");
  }

  if (!(await isSuperAdmin())) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const [salonsRes, membershipsRes, usersRes] = await Promise.all([
    supabase
      .from("salons")
      .select("id, name, address, phone, email, created_at")
      .is("deleted_at", null)
      .order("name", { ascending: true }),
    supabase
      .from("memberships")
      .select("id, salon_id, user_id, role, is_active, full_name")
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase.rpc("admin_list_users"),
  ]);

  if (salonsRes.error || membershipsRes.error || usersRes.error) {
    throw new Error("Impossibile caricare i dati di amministrazione.");
  }

  const salons: AdminSalon[] = (salonsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    address: row.address,
    phone: row.phone,
    email: row.email,
    createdAt: row.created_at,
  }));

  const memberships: AdminMembership[] = (membershipsRes.data ?? [])
    .filter((row) => isMembershipRole(row.role))
    .map((row) => ({
      id: row.id,
      salonId: row.salon_id,
      userId: row.user_id,
      role: row.role,
      isActive: row.is_active,
      fullName: row.full_name,
    }));

  const users: AdminUser[] = (usersRes.data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
  }));

  return (
    <AdminPanel
      currentUserEmail={context.userEmail ?? ""}
      salons={salons}
      users={users}
      memberships={memberships}
    />
  );
}

function AdminFallback() {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-4">
      <Skeleton className="h-12 w-72 shrink-0" />
      <div className="grid shrink-0 grid-cols-3 gap-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminFallback />}>
      <AdminContent />
    </Suspense>
  );
}
