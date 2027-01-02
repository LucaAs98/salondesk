import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isSuperAdmin } from "@/lib/admin/auth";
import { getDashboardContext } from "@/lib/dashboard/context";

async function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  await io();

  const context = await getDashboardContext();
  if (!context) {
    redirect("/login");
  }

  const superAdmin = await isSuperAdmin();

  return (
    <TooltipProvider>
      <DashboardShell
        salonName={context.salon?.name ?? null}
        salonAddress={context.salon?.address ?? null}
        salonPhone={context.salon?.phone ?? null}
        salonTimezone={context.salon?.timezone}
        role={context.role}
        salonOptions={context.salons}
        activeSalonId={context.salon?.id ?? null}
        userDisplayName={context.displayName}
        userEmail={context.userEmail}
        isSuperAdmin={superAdmin}
      >
        {children}
      </DashboardShell>
    </TooltipProvider>
  );
}

function DashboardLayoutFallback() {
  return (
    <div className="flex h-svh min-h-0 w-full overflow-hidden">
      <aside className="hidden w-64 shrink-0 flex-col gap-4 bg-sidebar p-4 md:flex">
        <Skeleton className="h-9 w-36 bg-sidebar-accent" />
        <Skeleton className="h-4 w-full bg-sidebar-accent" />
        <div className="mt-auto space-y-2">
          <Skeleton className="h-8 w-full bg-sidebar-accent" />
          <Skeleton className="h-8 w-full bg-sidebar-accent" />
        </div>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="h-14 shrink-0 border-b bg-background" />
        <div className="min-h-0 flex-1 bg-muted/30 p-4 sm:p-6">
          <Skeleton className="h-full w-full rounded-xl" />
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardLayoutFallback />}>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
