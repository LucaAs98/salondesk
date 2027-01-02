"use client";

import * as React from "react";
import { useTransition } from "react";
import { CalendarDays, Clock, Loader2, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getLocalDateKey, getLocalTimeValue } from "@/lib/appointments/date";
import {
  createTimeOffAction,
  deleteTimeOffAction,
  saveStaffScheduleAction,
  updateTimeOffAction,
} from "@/lib/staff/actions";
import { type StaffMember, type StaffScheduleSlot, type StaffTimeOff } from "@/lib/staff/types";
import {
  INITIAL_STAFF_ACTION_STATE,
  WEEK_DAY_LABELS,
  WEEK_DAY_ORDER,
  WEEK_DAY_SHORT_LABELS,
  type StaffActionState,
  minutesToTime,
  timeToMinutes,
} from "@/lib/staff/validation";

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const selectClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const ROLE_LABELS: Record<StaffMember["role"], string> = {
  OWNER: "Titolare",
  ADMIN: "Admin",
  STAFF: "Staff",
};

const DAY_ORDER: number[] = [...WEEK_DAY_ORDER];

const collator = new Intl.Collator("it-IT", { sensitivity: "base", numeric: true });

interface DraftSlot {
  key: string;
  dayOfWeek: number;
  start: string;
  end: string;
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-xs text-destructive">{message}</p>;
}

function sortMembers(members: StaffMember[], currentMembershipId: string): StaffMember[] {
  return [...members].sort((a, b) => {
    if (a.id === currentMembershipId && b.id !== currentMembershipId) {
      return -1;
    }
    if (b.id === currentMembershipId && a.id !== currentMembershipId) {
      return 1;
    }
    return collator.compare(a.fullName, b.fullName);
  });
}

function formatScheduleSummary(slots: StaffScheduleSlot[]): { day: number; text: string }[] {
  const byDay = new Map<number, StaffScheduleSlot[]>();

  for (const slot of slots) {
    const list = byDay.get(slot.dayOfWeek) ?? [];
    list.push(slot);
    byDay.set(slot.dayOfWeek, list);
  }

  return DAY_ORDER.filter((day) => byDay.has(day)).map((day) => {
    const daySlots = [...(byDay.get(day) ?? [])].sort((a, b) => a.startMinute - b.startMinute);
    return {
      day,
      text: daySlots
        .map((slot) => `${minutesToTime(slot.startMinute)}–${minutesToTime(slot.endMinute)}`)
        .join(", "),
    };
  });
}

function formatAbsencePeriod(item: StaffTimeOff, timezone: string, compact = false): string {
  const dateFormatter = new Intl.DateTimeFormat("it-IT", {
    timeZone: timezone,
    day: "2-digit",
    month: "short",
    year: compact ? undefined : "numeric",
  });
  const start = new Date(item.startsAt);
  const end = new Date(item.endsAt);
  const startDate = dateFormatter.format(start);
  const endDate = dateFormatter.format(end);
  const startTime = getLocalTimeValue(start, timezone);
  const endTime = getLocalTimeValue(end, timezone);
  const allDay = startTime === "00:00" && endTime === "23:59";

  if (allDay) {
    return startDate === endDate
      ? `${startDate} · Giornata intera`
      : `${startDate} – ${endDate} · Giornata intera`;
  }

  if (startDate === endDate) {
    return `${startDate} · ${startTime}–${endTime}`;
  }

  return `${startDate} ${startTime} – ${endDate} ${endTime}`;
}

function createDraftSlots(slots: StaffScheduleSlot[]): DraftSlot[] {
  return [...slots]
    .sort((a, b) => {
      const dayDiff = DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek);
      if (dayDiff !== 0) {
        return dayDiff;
      }
      return a.startMinute - b.startMinute;
    })
    .map((slot) => ({
      key: slot.id,
      dayOfWeek: slot.dayOfWeek,
      start: minutesToTime(slot.startMinute),
      end: minutesToTime(slot.endMinute),
    }));
}

function ScheduleSheet({
  member,
  slots,
  canManage,
  onClose,
}: {
  member: StaffMember;
  slots: StaffScheduleSlot[];
  canManage: boolean;
  onClose: () => void;
}) {
  const [state, setState] = React.useState<StaffActionState>(INITIAL_STAFF_ACTION_STATE);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [draftSlots, setDraftSlots] = React.useState<DraftSlot[]>(() => createDraftSlots(slots));
  const [isPending, startTransition] = useTransition();

  function addSlot(day: number) {
    setLocalError(null);
    setDraftSlots((current) => {
      const existing = current.filter((slot) => slot.dayOfWeek === day);
      const defaults =
        existing.length === 0 ? { start: "09:00", end: "13:00" } : { start: "14:30", end: "19:30" };
      return [
        ...current,
        {
          key: `new-${day}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          dayOfWeek: day,
          start: defaults.start,
          end: defaults.end,
        },
      ];
    });
  }

  function updateSlot(key: string, field: "start" | "end", value: string) {
    setDraftSlots((current) =>
      current.map((slot) => (slot.key === key ? { ...slot, [field]: value } : slot)),
    );
  }

  function removeSlot(key: string) {
    setDraftSlots((current) => current.filter((slot) => slot.key !== key));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState(INITIAL_STAFF_ACTION_STATE);
    setLocalError(null);

    const parsed: { dayOfWeek: number; startMinute: number; endMinute: number }[] = [];
    const byDay = new Map<number, { startMinute: number; endMinute: number }[]>();

    for (const slot of draftSlots) {
      const startMinute = timeToMinutes(slot.start);
      const endMinute = timeToMinutes(slot.end);

      if (startMinute === null || endMinute === null) {
        setLocalError("Inserisci orari validi per tutte le fasce.");
        return;
      }
      if (endMinute <= startMinute) {
        setLocalError(
          `La fascia di ${WEEK_DAY_LABELS[slot.dayOfWeek].toLowerCase()} deve terminare dopo l'inizio.`,
        );
        return;
      }

      parsed.push({ dayOfWeek: slot.dayOfWeek, startMinute, endMinute });
      const list = byDay.get(slot.dayOfWeek) ?? [];
      list.push({ startMinute, endMinute });
      byDay.set(slot.dayOfWeek, list);
    }

    for (const [day, daySlots] of byDay) {
      daySlots.sort((a, b) => a.startMinute - b.startMinute);
      for (let index = 1; index < daySlots.length; index += 1) {
        if (daySlots[index].startMinute < daySlots[index - 1].endMinute) {
          setLocalError(`Le fasce di ${WEEK_DAY_LABELS[day].toLowerCase()} si sovrappongono.`);
          return;
        }
      }
    }

    const formData = new FormData();
    formData.set("membershipId", member.id);
    formData.set("slots", JSON.stringify(parsed));

    startTransition(async () => {
      const result = await saveStaffScheduleAction(INITIAL_STAFF_ACTION_STATE, formData);
      setState(result);
      if (result.status === "success") {
        onClose();
      }
    });
  }

  return (
    <Sheet
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onClose();
        }
      }}
    >
      <SheetContent className="w-full gap-0 overflow-hidden sm:max-w-md">
        <SheetHeader className="shrink-0 border-b">
          <SheetTitle>Orari di {member.fullName}</SheetTitle>
          <SheetDescription>
            {canManage
              ? "Imposta le fasce orarie settimanali del dipendente. Puoi aggiungere più fasce nello stesso giorno."
              : "Orario settimanale del collaboratore (sola lettura)."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
            {localError ? <AuthAlert status="error" message={localError} /> : null}
            {state.status === "error" && state.message ? (
              <AuthAlert status="error" message={state.message} />
            ) : null}
            <FieldError message={state.fieldErrors?.slots} />

            {DAY_ORDER.map((day) => {
              const daySlots = draftSlots
                .filter((slot) => slot.dayOfWeek === day)
                .sort((a, b) => (timeToMinutes(a.start) ?? 0) - (timeToMinutes(b.start) ?? 0));

              return (
                <div key={day} className="space-y-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{WEEK_DAY_LABELS[day]}</span>
                    {canManage ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7"
                        onClick={() => addSlot(day)}
                        disabled={isPending}
                      >
                        <Plus />
                        Fascia
                      </Button>
                    ) : null}
                  </div>

                  {daySlots.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Non lavora</p>
                  ) : canManage ? (
                    <div className="space-y-2">
                      {daySlots.map((slot) => (
                        <div key={slot.key} className="flex items-center gap-2">
                          <Input
                            type="time"
                            value={slot.start}
                            onChange={(event) => updateSlot(slot.key, "start", event.target.value)}
                            disabled={isPending}
                            aria-label={`Inizio ${WEEK_DAY_LABELS[day]}`}
                            className="h-8 w-28"
                          />
                          <span className="text-sm text-muted-foreground">–</span>
                          <Input
                            type="time"
                            value={slot.end}
                            onChange={(event) => updateSlot(slot.key, "end", event.target.value)}
                            disabled={isPending}
                            aria-label={`Fine ${WEEK_DAY_LABELS[day]}`}
                            className="h-8 w-28"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => removeSlot(slot.key)}
                            disabled={isPending}
                            aria-label="Rimuovi fascia"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {daySlots.map((slot) => (
                        <Badge key={slot.key} variant="secondary" className="font-normal">
                          {slot.start}–{slot.end}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              {canManage ? "Annulla" : "Chiudi"}
            </Button>
            {canManage ? (
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="animate-spin" /> : <Clock />}
                Salva orari
              </Button>
            ) : null}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function AbsenceFormSheet({
  members,
  absence,
  timezone,
  onClose,
}: {
  members: StaffMember[];
  absence: StaffTimeOff | null;
  timezone: string;
  onClose: () => void;
}) {
  const isEdit = absence !== null;
  const [state, setState] = React.useState<StaffActionState>(INITIAL_STAFF_ACTION_STATE);
  const [isPending, startTransition] = useTransition();

  const defaultDate = getLocalDateKey(new Date(), timezone);
  const startDate = absence ? getLocalDateKey(new Date(absence.startsAt), timezone) : defaultDate;
  const endDate = absence ? getLocalDateKey(new Date(absence.endsAt), timezone) : defaultDate;
  const startTime = absence ? getLocalTimeValue(new Date(absence.startsAt), timezone) : "09:00";
  const endTime = absence ? getLocalTimeValue(new Date(absence.endsAt), timezone) : "13:00";
  const initialAllDay = absence ? startTime === "00:00" && endTime === "23:59" : true;

  const [allDay, setAllDay] = React.useState(initialAllDay);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_STAFF_ACTION_STATE);

    startTransition(async () => {
      const result = isEdit
        ? await updateTimeOffAction(INITIAL_STAFF_ACTION_STATE, formData)
        : await createTimeOffAction(INITIAL_STAFF_ACTION_STATE, formData);
      setState(result);
      if (result.status === "success") {
        onClose();
      }
    });
  }

  return (
    <Sheet
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onClose();
        }
      }}
    >
      <SheetContent className="w-full gap-0 overflow-hidden sm:max-w-md">
        <SheetHeader className="shrink-0 border-b">
          <SheetTitle>{isEdit ? "Modifica assenza" : "Nuova assenza"}</SheetTitle>
          <SheetDescription>
            Registra ferie, permessi o altre assenze. Puoi indicare una giornata intera oppure una
            fascia oraria parziale.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {isEdit ? <input type="hidden" name="timeOffId" value={absence.id} /> : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            {state.status !== "idle" && state.message ? (
              <AuthAlert
                status={state.status === "success" ? "success" : "error"}
                message={state.message}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="absence-member">Dipendente</Label>
              <select
                id="absence-member"
                name="membershipId"
                defaultValue={absence?.membershipId ?? members[0]?.id ?? ""}
                required
                disabled={isPending}
                className={selectClassName}
              >
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName} · {ROLE_LABELS[member.role]}
                  </option>
                ))}
              </select>
              <FieldError message={state.fieldErrors?.membershipId} />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="absence-all-day">Giornata intera</Label>
                <p className="text-xs text-muted-foreground">
                  Disattiva per inserire solo alcune ore di assenza.
                </p>
              </div>
              <input type="hidden" name="allDay" value={allDay ? "true" : "false"} />
              <Switch
                id="absence-all-day"
                checked={allDay}
                onCheckedChange={(checked) => setAllDay(checked)}
                disabled={isPending}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="absence-start-date">Dal</Label>
                <Input
                  id="absence-start-date"
                  name="startDate"
                  type="date"
                  defaultValue={startDate}
                  required
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.startDate} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="absence-end-date">Al</Label>
                <Input
                  id="absence-end-date"
                  name="endDate"
                  type="date"
                  defaultValue={endDate}
                  required
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.endDate} />
              </div>
            </div>

            {!allDay ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="absence-start-time">Ora inizio</Label>
                  <Input
                    id="absence-start-time"
                    name="startTime"
                    type="time"
                    defaultValue={startTime}
                    required
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={state.fieldErrors?.startTime} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="absence-end-time">Ora fine</Label>
                  <Input
                    id="absence-end-time"
                    name="endTime"
                    type="time"
                    defaultValue={endTime}
                    required
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={state.fieldErrors?.endTime} />
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="absence-reason">Motivo (opzionale)</Label>
              <Textarea
                id="absence-reason"
                name="reason"
                placeholder="Ferie, permesso personale, malattia..."
                defaultValue={absence?.reason ?? ""}
                rows={3}
                disabled={isPending}
                className="min-h-20"
              />
              <FieldError message={state.fieldErrors?.reason} />
              <FieldError message={state.fieldErrors?.form} />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : isEdit ? <Pencil /> : <Plus />}
              {isEdit ? "Salva modifiche" : "Registra assenza"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function DeleteAbsenceDialog({
  absence,
  memberName,
  timezone,
  onClose,
}: {
  absence: StaffTimeOff;
  memberName: string;
  timezone: string;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await deleteTimeOffAction(INITIAL_STAFF_ACTION_STATE, formData);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile eliminare l'assenza.");
      } else {
        onClose();
      }
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminare l&apos;assenza?</DialogTitle>
          <DialogDescription>
            L&apos;assenza di <span className="font-medium text-foreground">{memberName}</span> (
            {formatAbsencePeriod(absence, timezone, true)}) verrà rimossa dall&apos;elenco e il
            dipendente tornerà disponibile in questa fascia. Lo storico resta conservato.
          </DialogDescription>
        </DialogHeader>

        {error ? <AuthAlert status="error" message={error} /> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Annulla
          </Button>
          <form onSubmit={handleSubmit}>
            <input type="hidden" name="timeOffId" value={absence.id} />
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Elimina assenza
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StaffWorkspace({
  members,
  schedules,
  timeOff,
  currentMembershipId,
  canManage,
  timezone,
  salonName,
  nowIso,
}: {
  members: StaffMember[];
  schedules: StaffScheduleSlot[];
  timeOff: StaffTimeOff[];
  currentMembershipId: string;
  canManage: boolean;
  timezone: string;
  salonName: string;
  nowIso: string;
}) {
  const [tab, setTab] = React.useState<"schedules" | "timeOff">("schedules");
  const [scheduleMemberId, setScheduleMemberId] = React.useState<string | null>(null);
  const [absenceSheet, setAbsenceSheet] = React.useState<
    { mode: "create" } | { mode: "edit"; timeOffId: string } | null
  >(null);
  const [deletingAbsenceId, setDeletingAbsenceId] = React.useState<string | null>(null);

  const orderedMembers = React.useMemo(
    () => sortMembers(members, currentMembershipId),
    [members, currentMembershipId],
  );

  const memberById = React.useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  const schedulesByMember = React.useMemo(() => {
    const map = new Map<string, StaffScheduleSlot[]>();
    for (const slot of schedules) {
      const list = map.get(slot.membershipId) ?? [];
      list.push(slot);
      map.set(slot.membershipId, list);
    }
    return map;
  }, [schedules]);

  const orderedTimeOff = React.useMemo(() => {
    const now = new Date(nowIso).getTime();
    const upcoming = timeOff
      .filter((item) => new Date(item.endsAt).getTime() >= now)
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    const past = timeOff
      .filter((item) => new Date(item.endsAt).getTime() < now)
      .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return [...upcoming, ...past];
  }, [timeOff, nowIso]);

  const scheduleMember = scheduleMemberId ? (memberById.get(scheduleMemberId) ?? null) : null;
  const editingAbsence =
    absenceSheet?.mode === "edit"
      ? (timeOff.find((item) => item.id === absenceSheet.timeOffId) ?? null)
      : null;
  const deletingAbsence = deletingAbsenceId
    ? (timeOff.find((item) => item.id === deletingAbsenceId) ?? null)
    : null;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Dipendenti</h1>
          <p className="text-sm text-muted-foreground">
            Orari e assenze dei collaboratori di {salonName}. I dipendenti si aggiungono dal
            pannello Amministrazione.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="inline-flex h-9 items-center gap-0.5 rounded-lg border bg-card p-0.5">
          <button
            type="button"
            onClick={() => setTab("schedules")}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
              tab === "schedules"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Clock className="size-3.5" />
            Orari
          </button>
          <button
            type="button"
            onClick={() => setTab("timeOff")}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
              tab === "timeOff"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="size-3.5" />
            Assenze
          </button>
        </div>

        {tab === "timeOff" && canManage ? (
          <Button
            type="button"
            size="sm"
            className="h-8 shrink-0"
            disabled={members.length === 0}
            onClick={() => setAbsenceSheet({ mode: "create" })}
          >
            <Plus />
            Nuova assenza
          </Button>
        ) : !canManage ? (
          <Badge variant="secondary" className="h-8 shrink-0">
            Sola lettura
          </Badge>
        ) : null}
      </div>

      {tab === "schedules" ? (
        members.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-start justify-center p-1">
            <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <UserRound className="size-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Nessun dipendente nel salone</p>
                <p className="text-sm text-muted-foreground">
                  I dipendenti vengono aggiunti dal super amministratore nel pannello
                  Amministrazione.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
            <Table containerClassName="overflow-visible">
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Dipendente</TableHead>
                  <TableHead>Ruolo</TableHead>
                  <TableHead>Turni settimanali</TableHead>
                  <TableHead className="pr-4 text-right">Orari</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderedMembers.map((member) => {
                  const memberSlots = schedulesByMember.get(member.id) ?? [];
                  const summary = formatScheduleSummary(memberSlots);
                  const isSelf = member.id === currentMembershipId;

                  return (
                    <TableRow key={member.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{member.fullName}</span>
                          {isSelf ? <Badge variant="secondary">Tu</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{ROLE_LABELS[member.role]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-xl whitespace-normal">
                        {summary.length === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            Nessun orario impostato
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {summary.map((entry) => (
                              <Badge
                                key={entry.day}
                                variant="secondary"
                                className="font-normal"
                                title={`${WEEK_DAY_LABELS[entry.day]}: ${entry.text}`}
                              >
                                {WEEK_DAY_SHORT_LABELS[entry.day]} {entry.text}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setScheduleMemberId(member.id)}
                          >
                            {canManage ? <Pencil /> : <Clock />}
                            {canManage ? "Modifica orari" : "Vedi orari"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )
      ) : (
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          <Table containerClassName="overflow-visible">
            <TableHeader className="sticky top-0 z-10 bg-background">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Dipendente</TableHead>
                <TableHead>Periodo</TableHead>
                <TableHead>Motivo</TableHead>
                {canManage ? <TableHead className="pr-4 text-right">Azioni</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderedTimeOff.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={canManage ? 4 : 3}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nessuna assenza registrata.
                  </TableCell>
                </TableRow>
              ) : (
                orderedTimeOff.map((absence) => {
                  const member = memberById.get(absence.membershipId);
                  const isSelf = absence.membershipId === currentMembershipId;

                  return (
                    <TableRow key={absence.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{member?.fullName ?? "Dipendente"}</span>
                          {isSelf ? <Badge variant="secondary">Tu</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatAbsencePeriod(absence, timezone)}
                      </TableCell>
                      <TableCell className="max-w-md whitespace-normal">
                        {absence.reason ? (
                          <p className="line-clamp-2 text-sm" title={absence.reason}>
                            {absence.reason}
                          </p>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="pr-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setAbsenceSheet({ mode: "edit", timeOffId: absence.id })
                              }
                            >
                              <Pencil />
                              Modifica
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                              onClick={() => setDeletingAbsenceId(absence.id)}
                            >
                              <Trash2 />
                              Elimina
                            </Button>
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {scheduleMember ? (
        <ScheduleSheet
          key={scheduleMember.id}
          member={scheduleMember}
          slots={schedulesByMember.get(scheduleMember.id) ?? []}
          canManage={canManage}
          onClose={() => setScheduleMemberId(null)}
        />
      ) : null}

      {canManage && absenceSheet?.mode === "create" ? (
        <AbsenceFormSheet
          key="create"
          members={orderedMembers}
          absence={null}
          timezone={timezone}
          onClose={() => setAbsenceSheet(null)}
        />
      ) : null}

      {canManage && absenceSheet?.mode === "edit" && editingAbsence ? (
        <AbsenceFormSheet
          key={editingAbsence.id}
          members={orderedMembers}
          absence={editingAbsence}
          timezone={timezone}
          onClose={() => setAbsenceSheet(null)}
        />
      ) : null}

      {canManage && deletingAbsence ? (
        <DeleteAbsenceDialog
          key={deletingAbsence.id}
          absence={deletingAbsence}
          memberName={memberById.get(deletingAbsence.membershipId)?.fullName ?? "Dipendente"}
          timezone={timezone}
          onClose={() => setDeletingAbsenceId(null)}
        />
      ) : null}
    </div>
  );
}
