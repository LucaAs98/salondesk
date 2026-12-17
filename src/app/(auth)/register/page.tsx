import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Registrati | SalonDesk",
  description: "Crea un nuovo account SalonDesk per il tuo salone.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
