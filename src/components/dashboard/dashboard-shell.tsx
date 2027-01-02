"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronsUpDown,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { logoutAction } from "@/lib/auth/actions";
import { DEFAULT_TIMEZONE } from "@/lib/config";
import { selectSalonAction } from "@/lib/dashboard/actions";
import { type SalonSwitchOption } from "@/lib/dashboard/selection";
import { type MembershipRole } from "@/lib/domain/types";
import { LiveClock } from "@/components/dashboard/live-clock";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  salonAddress?: string | null;
  salonPhone?: string | null;
  salonTimezone?: string;
  role: MembershipRole | null;
  salonOptions?: SalonSwitchOption[];
  activeSalonId?: string | null;
  userDisplayName: string;
  userEmail: string | null;
  isSuperAdmin?: boolean;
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
    ready: true,
  },
  {
    title: "Clienti",
    href: "/dashboard/customers",
    icon: Users,
    ready: true,
  },
  {
    title: "Servizi",
    href: "/dashboard/services",
    icon: Sparkles,
    ready: true,
  },
  {
    title: "Orari & Assenze",
    href: "/dashboard/schedules",
    icon: Clock,
    ready: false,
  },
  {
    title: "Salone",
    href: "/dashboard/salon",
    icon: Store,
    ready: true,
    ownerAdminOnly: true,
  },
  {
    title: "Amministrazione",
    href: "/dashboard/admin",
    icon: ShieldCheck,
    ready: true,
    superAdminOnly: true,
  },
];

export function DashboardShell({
  salonName,
  salonAddress,
  salonPhone,
  salonTimezone = DEFAULT_TIMEZONE,
  role,
  salonOptions = [],
  activeSalonId = null,
  userDisplayName,
  userEmail,
  isSuperAdmin = false,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const initials = getInitials(userDisplayName);
  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if ("superAdminOnly" in item && item.superAdminOnly && !isSuperAdmin) {
      return false;
    }
    if ("ownerAdminOnly" in item && item.ownerAdminOnly && role !== "OWNER" && role !== "ADMIN") {
      return false;
    }
    return true;
  });
  const currentNav =
    visibleNavItems.find((item) => item.href === pathname) ??
    visibleNavItems.find((item) => pathname.startsWith(`${item.href}/`)) ??
    visibleNavItems[0];
  const title = currentNav.title;

  return (
    <SidebarProvider className="h-svh min-h-0 overflow-hidden">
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
              {salonOptions.length > 1 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="mt-1 flex w-full cursor-pointer items-center justify-between gap-1.5 rounded-md border border-sidebar-border bg-sidebar-accent/60 px-2 py-1 text-left text-xs font-medium text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                      />
                    }
                  >
                    <span className="truncate">{salonName ?? "Nessun salone attivo"}</span>
                    <ChevronsUpDown className="size-3.5 shrink-0 opacity-80" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="min-w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>I tuoi saloni</DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    {salonOptions.map((option) => (
                      <form key={option.salonId} action={selectSalonAction}>
                        <input type="hidden" name="salonId" value={option.salonId} />
                        <DropdownMenuItem
                          nativeButton
                          render={<button type="submit" className="w-full cursor-pointer" />}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {option.salonId === activeSalonId ? (
                              <Check className="size-3.5 shrink-0" />
                            ) : null}
                            <span className="truncate">{option.salonName}</span>
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            {ROLE_LABELS[option.role]}
                          </Badge>
                        </DropdownMenuItem>
                      </form>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <p className="truncate text-xs text-sidebar-foreground/75">
                  {salonName ?? "Nessun salone attivo"}
                </p>
              )}
            </div>
          </div>

          {salonAddress || salonPhone ? (
            <div className="mt-2 space-y-1 border-t border-sidebar-border/70 pt-2 text-[11px] text-sidebar-foreground/65 group-data-[collapsible=icon]:hidden">
              {salonAddress ? (
                <p className="flex items-start gap-1.5 leading-snug">
                  <MapPin className="mt-0.5 size-3 shrink-0" />
                  <span className="line-clamp-2">{salonAddress}</span>
                </p>
              ) : null}
              {salonPhone ? (
                <p className="flex items-center gap-1.5">
                  <Phone className="size-3 shrink-0" />
                  <span className="truncate">{salonPhone}</span>
                </p>
              ) : null}
            </div>
          ) : null}
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Gestionale</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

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

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <SidebarMenuButton
                      size="lg"
                      tooltip={userDisplayName}
                      className="data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
                    />
                  }
                >
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 text-left group-data-[collapsible=icon]:hidden">
                    <p className="truncate text-sm font-semibold text-sidebar-foreground">
                      {userDisplayName}
                    </p>
                    {userEmail ? (
                      <p className="truncate text-xs text-sidebar-foreground/65">{userEmail}</p>
                    ) : null}
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 shrink-0 text-sidebar-foreground/65 group-data-[collapsible=icon]:hidden" />
                </DropdownMenuTrigger>

                <DropdownMenuContent side="top" align="end" sideOffset={8} className="min-w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-0.5">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {userDisplayName}
                        </p>
                        {userEmail ? (
                          <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
                        ) : null}
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <form action={logoutAction}>
                    <DropdownMenuItem
                      variant="destructive"
                      nativeButton
                      render={<button type="submit" className="w-full cursor-pointer" />}
                    >
                      <LogOut className="size-4" />
                      <span>Esci</span>
                    </DropdownMenuItem>
                  </form>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="h-full min-h-0 min-w-0 overflow-hidden">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <SidebarTrigger className="shrink-0" />
            <Separator orientation="vertical" className="h-4 shrink-0" />
            <span className="truncate text-sm font-semibold">{title}</span>
            {role ? (
              <Badge variant="secondary" className="shrink-0">
                {ROLE_LABELS[role]}
              </Badge>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <LiveClock timeZone={salonTimezone} />
          </div>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/30 p-4 sm:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
