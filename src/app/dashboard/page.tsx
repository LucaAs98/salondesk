import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarDays, LogOut, Scissors, ShieldCheck, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/lib/auth/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Dashboard | SalonDesk",
  description: "Area riservata SalonDesk.",
};

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const fullName =
    typeof user.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim().length > 0
      ? user.user_metadata.full_name.trim()
      : null;

  const displayName = fullName ?? user.email ?? "Utente";
  const initials = getInitials(displayName);

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Scissors className="size-4" />
            </div>
            <span className="font-semibold tracking-tight">SalonDesk</span>
            <Badge variant="secondary" className="hidden sm:inline-flex">
              Area riservata
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 text-right sm:flex">
              <div className="leading-tight">
                <p className="text-sm font-medium">{displayName}</p>
                {fullName && user.email ? (
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                ) : null}
              </div>
              <Avatar className="size-8">
                <AvatarFallback className="text-xs font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>

            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="size-3.5" />
                Esci
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            Benvenuto, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Questa è la dashboard provvisoria di SalonDesk. Il tuo account è
            autenticato e pronto per i prossimi moduli del gestionale.
          </p>
        </div>

        <Separator />

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Sessione autenticata
                </CardTitle>
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <CardDescription>Verifica lato server attiva</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1 text-xs text-muted-foreground">
              <p className="truncate font-mono text-foreground">{user.email}</p>
              <p>Identità verificata tramite Supabase SSR.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Configurazione salone
                </CardTitle>
                <Store className="size-4 text-muted-foreground" />
              </div>
              <CardDescription>Prossimo step</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              La creazione del salone e l&apos;associazione tramite membership
              verranno integrate nei prossimi passaggi.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Agenda e appuntamenti
                </CardTitle>
                <CalendarDays className="size-4 text-muted-foreground" />
              </div>
              <CardDescription>In preparazione</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Calendario poltrone, servizi e gestione clienti saranno disponibili
              qui.
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
