"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { normalizeUuid } from "@/lib/appointments/validation";
import { ACTIVE_SALON_COOKIE } from "@/lib/dashboard/selection";
import { createClient } from "@/lib/supabase/server";

export async function selectSalonAction(formData: FormData): Promise<void> {
  const salonId = normalizeUuid(formData.get("salonId"));
  if (!salonId) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return;
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("id")
    .eq("user_id", user.id)
    .eq("salon_id", salonId)
    .eq("is_active", true)
    .maybeSingle();

  if (!membership) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_SALON_COOKIE, salonId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/dashboard", "layout");
}
