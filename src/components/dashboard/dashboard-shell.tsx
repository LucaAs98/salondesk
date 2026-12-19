"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Clock,
  LayoutDashboard,
  LogOut,
  Scissors,
  Sparkles,
  Users,
} from "lucide-react";
import { logoutAction } from "@/lib/auth/actions";
import { type MembershipRole } from "@/lib/dashboard/queries";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

interface DashboardShellProps {
  salonName: string | null;
  role: MembershipRole | null;
  userDisplayName: string;
  userEmail: string | null;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: "Titolare",
  ADMIN: "Admin",
  STAFF: "Staff",
};

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

const NAV_ITEMS = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    ready: true,
  },
  {
    title: "Agenda",
    href: "/dashboard/appointments",
    icon: CalendarDays,
    ready: false,
  },
  {
    title: "Clienti",
    href: "/dashboard/customers",
    icon: Users,
    ready: false,
  },
  {
    title: "Servizi",
    href: "/dashboard/services",
    icon: Sparkles,
    ready: false,
  },
  {
    title: "Orari & Assenze",
    href: "/dashboard/schedules",
    icon: Clock,
    ready: false,
  },
];

export function DashboardShell({
  salonName,
  role,
  userDisplayName,
  userEmail,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const initials = getInitials(userDisplayName);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-xs">
              <Scissors className="size-4" />
            </div>
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-bold tracking-tight text-sidebar-foreground">
                SalonDesk
              </p>
              <p className="truncate text-xs text-sidebar-foreground/70">
                {salonName ?? "Nessun salone attivo"}
              </p>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Gestionale</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <SidebarMenuItem key={item.title}>
                      {item.ready ? (
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.title}
                          render={<Link href={item.href} />}
                        >
                          <Icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      ) : (
                        <>
                          <SidebarMenuButton
                            disabled
                            tooltip={`${item.title} (in arrivo)`}
                            className="cursor-not-allowed opacity-60"
                          >
                            <Icon />
                            <span>{item.title}</span>
                          </SidebarMenuButton>
                          <SidebarMenuBadge className="text-[10px] text-sidebar-foreground/60">
                            Presto
                          </SidebarMenuBadge>
                        </>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-semibold text-sidebar-foreground">
                {userDisplayName}
              </p>
              {userEmail ? (
                <p className="truncate text-xs text-sidebar-foreground/65">
                  {userEmail}
                </p>
              ) : null}
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:px-6">
          <div className="flex items-center gap-2.5">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-4" />
            <span className="text-sm font-medium">Dashboard</span>
            {role ? (
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {ROLE_LABELS[role]}
              </Badge>
            ) : null}
          </div>

          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="size-3.5" />
              Esci
            </Button>
          </form>
        </header>

        <div className="flex-1 bg-muted/30 p-4 sm:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
