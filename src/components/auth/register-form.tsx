"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { registerAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/validation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthAlert } from "@/components/auth/auth-alert";
import { PasswordInput } from "@/components/auth/password-input";

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_AUTH_STATE
  );

  return (
    <Card className="w-full shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-bold tracking-tight">
          Crea il tuo account
        </CardTitle>
        <CardDescription>
          Inizia a gestire il tuo salone o barbershop con SalonDesk.
        </CardDescription>
      </CardHeader>

      <form action={formAction} noValidate>
        <CardContent className="space-y-4">
          {state.status !== "idle" && state.message ? (
            <AuthAlert status={state.status} message={state.message} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="fullName">Nome e cognome</Label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Mario Rossi"
              required
              disabled={isPending}
              aria-invalid={Boolean(state.fieldErrors?.fullName)}
              className="h-10"
            />
            {state.fieldErrors?.fullName ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nome@salone.it"
              required
              disabled={isPending}
              aria-invalid={Boolean(state.fieldErrors?.email)}
              className="h-10"
            />
            {state.fieldErrors?.email ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="Almeno 8 caratteri"
              required
              disabled={isPending}
              aria-invalid={Boolean(state.fieldErrors?.password)}
              className="h-10"
            />
            {state.fieldErrors?.password ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.password}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Usa almeno 8 caratteri per proteggere il tuo account.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Conferma password</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Ripeti la password"
              required
              disabled={isPending}
              aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
              className="h-10"
            />
            {state.fieldErrors?.confirmPassword ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-10 w-full"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" />
                Registrazione in corso...
              </>
            ) : (
              "Crea account"
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Hai già un account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Accedi
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
