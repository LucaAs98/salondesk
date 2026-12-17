import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Recupera password | SalonDesk",
  description: "Richiedi il reset della password per il tuo account SalonDesk.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
