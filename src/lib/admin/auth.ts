import { cache } from "react";
import { type User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface AdminSession {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: User;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data, error } = await supabase.rpc("is_super_admin");
  if (error || data !== true) {
    return null;
  }

  return { supabase, user };
}

export const isSuperAdmin = cache(async (): Promise<boolean> => {
  const session = await getAdminSession();
  return session !== null;
});
