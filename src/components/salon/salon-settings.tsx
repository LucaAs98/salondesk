"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateCurrentSalonAction } from "@/lib/salon/actions";
import {
  INITIAL_SALON_SETTINGS_STATE,
  type SalonSettingsActionState,
} from "@/lib/salon/validation";

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-xs text-destructive">{message}</p>;
}

export function SalonSettings({
  salon,
}: {
  salon: {
    name: string;
    address: string | null;
    phone: string | null;
    email: string | null;
    timezone: string;
  };
}) {
  const router = useRouter();
  const [state, setState] = React.useState<SalonSettingsActionState>(INITIAL_SALON_SETTINGS_STATE);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_SALON_SETTINGS_STATE);

    startTransition(async () => {
      const result = await updateCurrentSalonAction(INITIAL_SALON_SETTINGS_STATE, formData);
      setState(result);
      if (result.status === "success") {
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-3">
      <div className="shrink-0">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Salone</h1>
        <p className="text-sm text-muted-foreground">
          Gestisci i dati del salone attivo. Visibile a titolari e admin.
        </p>
      </div>

      <div className="-m-1 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
        <Card>
          <CardHeader>
            <CardTitle>Dati del salone</CardTitle>
            <CardDescription>
              Queste informazioni sono mostrate nella sidebar e usate nel gestionale.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {state.status !== "idle" && state.message ? (
                <AuthAlert
                  status={state.status === "success" ? "success" : "error"}
                  message={state.message}
                />
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="salon-settings-name">Nome salone</Label>
                <Input
                  id="salon-settings-name"
                  name="name"
                  defaultValue={salon.name}
                  required
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="salon-settings-address">Indirizzo (opzionale)</Label>
                <Input
                  id="salon-settings-address"
                  name="address"
                  placeholder="Via Roma 1, 09100 Cagliari (CA)"
                  defaultValue={salon.address ?? ""}
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.address} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="salon-settings-phone">Telefono (opzionale)</Label>
                  <Input
                    id="salon-settings-phone"
                    name="phone"
                    type="tel"
                    placeholder="+39 333 123 4567"
                    defaultValue={salon.phone ?? ""}
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={state.fieldErrors?.phone} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="salon-settings-email">Email (opzionale)</Label>
                  <Input
                    id="salon-settings-email"
                    name="email"
                    type="email"
                    placeholder="info@salone.it"
                    defaultValue={salon.email ?? ""}
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={state.fieldErrors?.email} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="salon-settings-timezone">Fuso orario</Label>
                <Input
                  id="salon-settings-timezone"
                  value={salon.timezone}
                  disabled
                  readOnly
                  className={inputClassName}
                />
                <p className="text-xs text-muted-foreground">
                  Il fuso orario è fisso su Europe/Rome per tutti i saloni.
                </p>
              </div>

              <div className="flex justify-end border-t pt-4">
                <Button type="submit" disabled={isPending}>
                  {isPending ? <Loader2 className="animate-spin" /> : <Save />}
                  Salva modifiche
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
