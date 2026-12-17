import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Accedi | SalonDesk",
  description: "Accedi al tuo account SalonDesk.",
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackError = params.error === "auth_callback_error";

  return <LoginForm callbackError={callbackError} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
