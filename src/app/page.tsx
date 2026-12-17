import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function HomeRedirect() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return redirect("/dashboard");
  }

  return redirect("/login");
}

export default function HomePage() {
  return (
    <Suspense>
      <HomeRedirect />
    </Suspense>
  );
}
