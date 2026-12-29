import { CalendarDays, Scissors, ShieldCheck, Users } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

interface AuthShellProps {
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: CalendarDays,
    title: "Agenda intelligente",
    description: "Gestisci appuntamenti, postazioni e turni senza sovrapposizioni.",
  },
  {
    icon: Users,
    title: "Clienti e storico servizi",
    description: "Tieni traccia di preferenze, trattamenti e frequenza di visita.",
  },
  {
    icon: ShieldCheck,
    title: "Accesso sicuro multi-salone",
    description: "Sessioni protette e dati isolati per ogni salone e collaboratore.",
  },
];

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div aria-hidden="true" className="auth-shell-glow pointer-events-none absolute inset-0" />

        <div className="relative flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary/15 text-sidebar-primary ring-1 ring-sidebar-primary/25">
            <Scissors className="size-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight">SalonDesk</span>
        </div>

        <div className="relative max-w-md space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-medium tracking-widest text-sidebar-primary/90 uppercase">
              Gestionale SaaS per Saloni
            </p>
            <h1 className="font-heading text-3xl leading-tight font-semibold tracking-tight text-sidebar-foreground">
              Il controllo completo per barbieri e parrucchieri moderni.
            </h1>
            <p className="text-sm leading-relaxed text-sidebar-foreground/70">
              Organizza la giornata in poltrona, riduci i no-show e offri
              un&apos;esperienza impeccabile ai tuoi clienti.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-foreground/5 text-sidebar-foreground/85 ring-1 ring-sidebar-foreground/10">
                    <Icon className="size-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-sidebar-foreground/90">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-sidebar-foreground/70">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs text-sidebar-foreground/50">
          SalonDesk — Piattaforma gestionale per barbieri e parrucchieri.
        </p>
      </aside>

      <main className="relative flex flex-col items-center justify-center bg-muted/30 px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Scissors className="size-4" />
          </div>
          <span className="text-lg font-bold tracking-tight">SalonDesk</span>
        </div>

        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
