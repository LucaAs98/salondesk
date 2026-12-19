"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { forgotPasswordAction } from "@/lib/auth/actions";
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

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    INITIAL_AUTH_STATE
  );

  return (
    <Card className="w-full shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-bold tracking-tight">
          Recupera la password
        </CardTitle>
        <CardDescription>
          Inserisci l&apos;email associata al tuo account e ti invieremo un link
          per impostare una nuova password.
        </CardDescription>
      </CardHeader>

      <form action={formAction} noValidate>
        <CardContent className="space-y-4">
          {state.status !== "idle" && state.message ? (
            <AuthAlert status={state.status} message={state.message} />
          ) : null}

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

          <Button
            type="submit"
            size="lg"
            className="h-10 w-full"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" />
                Invio in corso...
              </>
            ) : (
              "Invia link di recupero"
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          Torna al login
        </Link>
      </CardFooter>
    </Card>
  );
}
