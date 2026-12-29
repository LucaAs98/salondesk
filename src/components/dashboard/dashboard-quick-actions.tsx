"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, UserPlus } from "lucide-react";
import { AppointmentEditorDialog } from "@/components/appointments/appointment-editor-dialog";
import { CustomerQuickCreateDialog } from "@/components/customers/customer-quick-create-dialog";
import { Button } from "@/components/ui/button";
import {
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
} from "@/lib/appointments/queries";

interface DashboardQuickActionsProps {
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  staff: AgendaStaff[];
  dateKey: string;
  timeZone: string;
}

export function DashboardQuickActions({
  customers,
  services,
  staff,
  dateKey,
  timeZone,
}: DashboardQuickActionsProps) {
  const router = useRouter();
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={() => setAppointmentOpen(true)}>
        <CalendarPlus />
        Aggiungi nuovo appuntamento
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setCustomerOpen(true)}
      >
        <UserPlus />
        Nuovo cliente
      </Button>

      <AppointmentEditorDialog
        open={appointmentOpen}
        onOpenChange={setAppointmentOpen}
        mode="create"
        appointment={null}
        dateKey={dateKey}
        customers={customers}
        services={services}
        staff={staff}
        timeZone={timeZone}
      />
      <CustomerQuickCreateDialog
        open={customerOpen}
        onOpenChange={setCustomerOpen}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}
