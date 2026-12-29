"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale/it";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { AgendaDayView } from "@/components/appointments/agenda-day-view";
import { AgendaWeekView } from "@/components/appointments/agenda-week-view";
import { AppointmentEditorDialog } from "@/components/appointments/appointment-editor-dialog";
import { type AgendaView } from "@/lib/appointments/date";
import {
  type AgendaAppointment,
  type AgendaCustomerOption,
  type AgendaServiceOption,
  type AgendaStaff,
  type AgendaTimeOff,
} from "@/lib/appointments/queries";
import { APPOINTMENT_STATUSES, STATUS_LABELS } from "@/lib/appointments/validation";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";

interface AppointmentsWorkspaceProps {
  appointments: AgendaAppointment[];
  timeOff: AgendaTimeOff[];
  staff: AgendaStaff[];
  customers: AgendaCustomerOption[];
  services: AgendaServiceOption[];
  dateKey: string;
  startKey: string;
  endKey: string;
  view: AgendaView;
  timeZone: string;
  prevHref: string;
  nextHref: string;
  todayHref: string;
  dayHref: string;
  weekHref: string;
  displayRange: string;
  staffFilter: string;
  statusFilter: string;
}

const statusFilterOptions: SearchableSelectOption[] = APPOINTMENT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

function buildHref(date: string, view: AgendaView, staff: string, status: string): string {
  const params = new URLSearchParams({ date, view });
  if (staff) params.set("staff", staff);
  if (status) params.set("status", status);
  return `/dashboard/appointments?${params.toString()}`;
}

export function AppointmentsWorkspace({
  appointments,
  timeOff,
  staff,
  customers,
  services,
  dateKey,
  startKey,
  endKey,
  view,
  timeZone,
  prevHref,
  nextHref,
  todayHref,
  dayHref,
  weekHref,
  displayRange,
  staffFilter,
  statusFilter,
}: AppointmentsWorkspaceProps) {
  const router = useRouter();
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<AgendaAppointment | null>(null);

  function openCreate() {
    setSelected(null);
    setMode("create");
    setDialogOpen(true);
  }

  function openEdit(appointment: AgendaAppointment) {
    setSelected(appointment);
    setMode("edit");
    setDialogOpen(true);
  }

  function onFilterChange(next: { staff?: string; status?: string }) {
    router.push(buildHref(dateKey, view, next.staff ?? staffFilter, next.status ?? statusFilter));
  }

  function onDatePick(date: Date | undefined) {
    if (!date) return;
    const nextKey = format(date, "yyyy-MM-dd");
    setCalendarOpen(false);
    router.push(buildHref(nextKey, view, staffFilter, statusFilter));
  }

  const hasFilters = Boolean(staffFilter || statusFilter);
  const selectedDate = parseISO(dateKey);
  const staffOptions: SearchableSelectOption[] = staff.map((member) => ({
    value: member.id,
    label: member.label,
  }));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="shrink-0 rounded-xl border bg-card p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border bg-background">
              <Link
                href={prevHref}
                className="inline-flex size-8 items-center justify-center rounded-l-lg hover:bg-muted"
                aria-label="Periodo precedente"
              >
                <ChevronLeft className="size-4" />
              </Link>
              <Link
                href={todayHref}
                className="border-x px-3 py-1.5 text-sm font-medium hover:bg-muted"
              >
                Oggi
              </Link>
              <Link
                href={nextHref}
                className="inline-flex size-8 items-center justify-center rounded-r-lg hover:bg-muted"
                aria-label="Periodo successivo"
              >
                <ChevronRight className="size-4" />
              </Link>
            </div>

            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger
                render={
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs" />
                }
              >
                <CalendarDays className="size-3.5" />
                <span className="hidden sm:inline">Calendario</span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  defaultMonth={selectedDate}
                  onSelect={onDatePick}
                  locale={it}
                />
              </PopoverContent>
            </Popover>

            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
              <Link
                href={dayHref}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  view === "day"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Giorno
              </Link>
              <Link
                href={weekHref}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  view === "week"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Settimana
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <SlidersHorizontal className="size-3.5" />
            </span>

            <label className="sr-only" htmlFor="ws-staff">
              Operatore
            </label>
            <SearchableSelect
              id="ws-staff"
              size="sm"
              options={staffOptions}
              value={staffFilter || null}
              onValueChange={(value) => onFilterChange({ staff: value ?? "" })}
              placeholder="Tutti gli operatori"
              emptyMessage="Nessun operatore trovato"
              className="w-40"
            />

            <label className="sr-only" htmlFor="ws-status">
              Stato
            </label>
            <SearchableSelect
              id="ws-status"
              size="sm"
              options={statusFilterOptions}
              value={statusFilter || null}
              onValueChange={(value) => onFilterChange({ status: value ?? "" })}
              placeholder="Tutti gli stati"
              emptyMessage="Nessuno stato trovato"
              className="w-36"
            />

            {hasFilters ? (
              <Button
                type="button"
                variant="link"
                size="xs"
                onClick={() => router.push(buildHref(dateKey, view, "", ""))}
                className="h-auto px-0 text-xs text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            ) : null}

            <Button
              type="button"
              size="default"
              onClick={openCreate}
              className="h-8 shrink-0 gap-1.5 px-3 text-xs sm:h-9 sm:text-sm"
            >
              <CalendarPlus className="size-4" />
              Nuovo
            </Button>
          </div>
        </div>
      </div>

      {view === "week" ? (
        <AgendaWeekView
          appointments={appointments}
          timeOff={timeOff}
          staff={staff}
          startKey={startKey}
          endKey={endKey}
          timeZone={timeZone}
          caption={displayRange}
          onSelectAppointment={openEdit}
        />
      ) : (
        <AgendaDayView
          appointments={appointments}
          timeOff={timeOff}
          staff={staff}
          dateKey={dateKey}
          timeZone={timeZone}
          caption={displayRange}
          onSelectAppointment={openEdit}
        />
      )}

      <AppointmentEditorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={mode}
        appointment={selected}
        dateKey={mode === "edit" && selected ? undefined : dateKey}
        customers={customers}
        services={services}
        staff={staff}
        defaultStaffId={staffFilter || undefined}
        timeZone={timeZone}
      />
    </div>
  );
}
