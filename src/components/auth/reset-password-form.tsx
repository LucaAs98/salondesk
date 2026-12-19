"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { resetPasswordAction } from "@/lib/auth/actions";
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
import { Label } from "@/components/ui/label";
import { AuthAlert } from "@/components/auth/auth-alert";
import { PasswordInput } from "@/components/auth/password-input";

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    INITIAL_AUTH_STATE
  );

  return (
    <Card className="w-full shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-bold tracking-tight">
          Imposta nuova password
        </CardTitle>
        <CardDescription>
          Scegli una nuova password sicura per il tuo account SalonDesk.
        </CardDescription>
      </CardHeader>

      <form action={formAction} noValidate>
        <CardContent className="space-y-4">
          {state.status !== "idle" && state.message ? (
            <AuthAlert status={state.status} message={state.message} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="password">Nuova password</Label>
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
                Usa almeno 8 caratteri.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Conferma nuova password</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Ripeti la nuova password"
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
                Aggiornamento in corso...
              </>
            ) : (
              "Aggiorna password"
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          Vai alla dashboard
        </Link>
      </CardFooter>
    </Card>
  );
}
