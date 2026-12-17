import { AlertCircle, CheckCircle2 } from "lucide-react";

interface AuthAlertProps {
  status: "error" | "success";
  message: string;
}

export function AuthAlert({ status, message }: AuthAlertProps) {
  const isError = status === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={
        isError
          ? "flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          : "flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
      }
    >
      {isError ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      )}
      <p className="leading-relaxed">{message}</p>
    </div>
  );
}
