"use client";

import * as React from "react";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { createCustomerAction } from "@/lib/customers/actions";
import { INITIAL_CUSTOMER_STATE } from "@/lib/customers/validation";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface CustomerQuickCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

const inputClassName = "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function CustomerQuickCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: CustomerQuickCreateDialogProps) {
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError(null);

    startTransition(async () => {
      const result = await createCustomerAction(INITIAL_CUSTOMER_STATE, formData);
      if (result.status === "success") {
        form.reset();
        onOpenChange(false);
        onCreated?.();
      } else {
        setError(result.message ?? "Impossibile salvare il cliente.");
      }
    });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setError(null);
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Nuovo cliente</SheetTitle>
          <SheetDescription>
            Aggiungi una persona all&apos;anagrafica del salone.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-4">
          {error ? <AuthAlert status="error" message={error} /> : null}

          <div className="space-y-1.5">
            <Label htmlFor="new-customer-first-name">Nome</Label>
            <Input
              id="new-customer-first-name"
              name="firstName"
              placeholder="Mario"
              required
              autoFocus
              disabled={isPending}
              className={inputClassName}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-customer-last-name">Cognome</Label>
            <Input
              id="new-customer-last-name"
              name="lastName"
              placeholder="Rossi"
              disabled={isPending}
              className={inputClassName}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-customer-phone">Telefono</Label>
            <Input
              id="new-customer-phone"
              name="phone"
              type="tel"
              placeholder="+39 333 123 4567"
              disabled={isPending}
              className={inputClassName}
            />
          </div>

          <SheetFooter>
            <SheetClose render={<Button variant="outline" type="button" />}>
              Chiudi
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : null}
              Salva
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
