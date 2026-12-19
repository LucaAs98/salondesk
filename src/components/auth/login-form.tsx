"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { loginAction } from "@/lib/auth/actions";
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

interface LoginFormProps {
  callbackError?: boolean;
}

export function LoginForm({ callbackError = false }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_AUTH_STATE
  );

  const bannerMessage =
    state.status !== "idle" && state.message
      ? { status: state.status, message: state.message }
      : callbackError
        ? {
            status: "error" as const,
            message:
              "Il link di verifica non è valido o è scaduto. Effettua nuovamente l'accesso o richiedi un nuovo link.",
          }
        : null;

  return (
    <Card className="w-full shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-bold tracking-tight">
          Accedi a SalonDesk
        </CardTitle>
        <CardDescription>
          Inserisci le tue credenziali per accedere al tuo salone.
        </CardDescription>
      </CardHeader>

      <form action={formAction} noValidate>
        <CardContent className="space-y-4">
          {bannerMessage ? (
            <AuthAlert
              status={bannerMessage.status}
              message={bannerMessage.message}
            />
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

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Password dimenticata?
              </Link>
            </div>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              required
              disabled={isPending}
              aria-invalid={Boolean(state.fieldErrors?.password)}
              className="h-10"
            />
            {state.fieldErrors?.password ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.password}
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
                Accesso in corso...
              </>
            ) : (
              "Accedi"
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Non hai ancora un account?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Registrati
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
