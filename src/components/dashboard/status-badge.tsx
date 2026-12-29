import { Badge } from "@/components/ui/badge";
import { type AppointmentStatus } from "@/lib/domain/types";

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  SCHEDULED: {
    label: "Programmato",
    className: "border-warning/30 bg-warning/10 text-warning",
  },
  CONFIRMED: {
    label: "Confermato",
    className: "border-success/30 bg-success/10 text-success",
  },
  COMPLETED: {
    label: "Completato",
    className: "border-info/30 bg-info/10 text-info",
  },
  CANCELLED: {
    label: "Annullato",
    className: "border-border bg-muted text-muted-foreground",
  },
  NO_SHOW: {
    label: "Assente",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentStatus;
}) {
  const config = STATUS_CONFIG[status];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}

