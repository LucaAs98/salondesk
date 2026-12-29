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
          : "flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success"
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
