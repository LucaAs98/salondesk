"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, Loader2, Plus, Pencil, Save, Trash2, Settings, CalendarDays } from "lucide-react";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { getLocalDateKey, getLocalTimeValue } from "@/lib/appointments/date";
import { updateCurrentSalonAction } from "@/lib/salon/actions";
import {
  createSalonClosureAction,
  deleteSalonClosureAction,
  updateSalonClosureAction,
} from "@/lib/salon/closures-actions";
import {
  INITIAL_CLOSURE_ACTION_STATE,
  type ClosureActionState,
} from "@/lib/salon/closures-validation";
import { type SalonClosure } from "@/lib/salon/closures-types";
import {
  INITIAL_SALON_SETTINGS_STATE,
  type SalonSettingsActionState,
} from "@/lib/salon/validation";

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-xs text-destructive">{message}</p>;
}

function ClosureDialog({
  closure,
  timezone,
  onClose,
}: {
  closure: SalonClosure | null;
  timezone: string;
  onClose: () => void;
}) {
  const isEdit = closure !== null;
  const [state, setState] = React.useState<ClosureActionState>(INITIAL_CLOSURE_ACTION_STATE);
  const [isPending, startTransition] = useTransition();

  const defaultDate = getLocalDateKey(new Date(), timezone);
  const startDate = closure ? getLocalDateKey(new Date(closure.startsAt), timezone) : defaultDate;
  const endDate = closure ? getLocalDateKey(new Date(closure.endsAt), timezone) : defaultDate;
  const startTime = closure ? getLocalTimeValue(new Date(closure.startsAt), timezone) : "00:00";
  const endTime = closure ? getLocalTimeValue(new Date(closure.endsAt), timezone) : "23:59";
  const initialAllDay = closure ? startTime === "00:00" && endTime === "23:59" : true;
  const initialRecurring = closure?.isRecurring ?? false;
  const initialRecurrenceRule = closure?.recurrenceRule ?? "";

  const [allDay, setAllDay] = React.useState(initialAllDay);
  const [isRecurring, setIsRecurring] = React.useState(initialRecurring);
  const [recurrenceRule, setRecurrenceRule] = React.useState(initialRecurrenceRule);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_CLOSURE_ACTION_STATE);

    startTransition(async () => {
      const result = isEdit
        ? await updateSalonClosureAction(INITIAL_CLOSURE_ACTION_STATE, formData)
        : await createSalonClosureAction(INITIAL_CLOSURE_ACTION_STATE, formData);
      setState(result);
      if (result.status === "success") {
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Modifica chiusura" : "Nuova chiusura"}</DialogTitle>
          <DialogDescription>
            Programma una chiusura del salone (ferie, festività, ecc.). Gli appuntamenti esistenti
            in questa fascia impediranno la creazione.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isEdit ? <input type="hidden" name="closureId" value={closure.id} /> : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            {state.status !== "idle" && state.message ? (
              <AuthAlert
                status={state.status === "success" ? "success" : "error"}
                message={state.message}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="closure-name">Nome</Label>
              <Input
                id="closure-name"
                name="name"
                placeholder="es. Ferie estive, Natale, Inventario"
                defaultValue={closure?.name ?? ""}
                required
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.name} />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="closure-all-day">Giornata intera</Label>
                <p className="text-xs text-muted-foreground">
                  Disattiva per inserire una fascia oraria.
                </p>
              </div>
              <input type="hidden" name="allDay" value={allDay ? "true" : "false"} />
              <Switch
                id="closure-all-day"
                checked={allDay}
                onCheckedChange={(checked) => setAllDay(checked)}
                disabled={isPending}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="closure-start-date">Dal</Label>
                <Input
                  id="closure-start-date"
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
                <Label htmlFor="closure-end-date">Al</Label>
                <Input
                  id="closure-end-date"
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
                  <Label htmlFor="closure-start-time">Ora inizio</Label>
                  <Input
                    id="closure-start-time"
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
                  <Label htmlFor="closure-end-time">Ora fine</Label>
                  <Input
                    id="closure-end-time"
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

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="closure-recurring">Chiusura ricorrente</Label>
                <p className="text-xs text-muted-foreground">
                  Usa regole rrule (es. FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25 per Natale).
                </p>
              </div>
              <input type="hidden" name="isRecurring" value={isRecurring ? "true" : "false"} />
              <Switch
                id="closure-recurring"
                checked={isRecurring}
                onCheckedChange={(checked) => setIsRecurring(checked)}
                disabled={isPending}
              />
            </div>

            {isRecurring ? (
              <div className="space-y-1.5">
                <Label htmlFor="closure-recurrence-rule">Regola di ricorrenza (rrule)</Label>
                <Input
                  id="closure-recurrence-rule"
                  name="recurrenceRule"
                  placeholder="FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25"
                  defaultValue={recurrenceRule}
                  required
                  disabled={isPending}
                  className={inputClassName}
                  onChange={(e) => setRecurrenceRule(e.target.value)}
                />
                <FieldError message={state.fieldErrors?.recurrenceRule} />
              </div>
            ) : null}

            <FieldError message={state.fieldErrors?.form} />
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : isEdit ? <Pencil /> : <Plus />}
              {isEdit ? "Salva modifiche" : "Crea chiusura"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteClosureDialog({
  closure,
  onClose,
}: {
  closure: SalonClosure;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await deleteSalonClosureAction(INITIAL_CLOSURE_ACTION_STATE, formData);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile eliminare la chiusura.");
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
          <DialogTitle>Eliminare la chiusura?</DialogTitle>
          <DialogDescription>
            La chiusura <span className="font-medium text-foreground">{closure.name}</span> verrà
            rimossa. Il salone tornerà disponibile in questa fascia.
          </DialogDescription>
        </DialogHeader>

        {error ? <AuthAlert status="error" message={error} /> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Annulla
          </Button>
          <form onSubmit={handleSubmit}>
            <input type="hidden" name="closureId" value={closure.id} />
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Elimina chiusura
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SalonSettings({
  salon,
  timezone,
  initialClosures,
}: {
  salon: {
    name: string;
    address: string | null;
    phone: string | null;
    email: string | null;
  };
  timezone: string;
  initialClosures: SalonClosure[];
}) {
  const router = useRouter();
  const [salonState, setSalonState] = React.useState<SalonSettingsActionState>(
    INITIAL_SALON_SETTINGS_STATE,
  );
  const [isPending, startTransition] = useTransition();
  const [closures] = React.useState<SalonClosure[]>(initialClosures);
  const [creatingClosure, setCreatingClosure] = React.useState(false);
  const [editingClosure, setEditingClosure] = React.useState<SalonClosure | null>(null);
  const [deletingClosure, setDeletingClosure] = React.useState<SalonClosure | null>(null);

  function handleSalonSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSalonState(INITIAL_SALON_SETTINGS_STATE);

    startTransition(async () => {
      const result = await updateCurrentSalonAction(INITIAL_SALON_SETTINGS_STATE, formData);
      setSalonState(result);
      if (result.status === "success") {
        router.refresh();
      }
    });
  }

  const [tab, setTab] = React.useState<"salon" | "closures">("salon");

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Salone</h1>
          <p className="text-sm text-muted-foreground">Gestisci i dati e le chiusure del salone attivo.</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="inline-flex h-9 items-center gap-0.5 rounded-lg border bg-card p-0.5">
          <button
            type="button"
            onClick={() => setTab("salon")}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
              tab === "salon"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings className="size-3.5" />
            Dati salone
          </button>
          <button
            type="button"
            onClick={() => setTab("closures")}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
              tab === "closures"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="size-3.5" />
            Chiusure
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
        {tab === "salon" ? (
          <Card>
            <CardHeader>
              <CardTitle>Dati del salone</CardTitle>
              <CardDescription>
                Queste informazioni sono mostrate nella sidebar e usate nel gestionale.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSalonSubmit} className="space-y-4">
                {salonState.status !== "idle" && salonState.message ? (
                  <AuthAlert
                    status={salonState.status === "success" ? "success" : "error"}
                    message={salonState.message}
                  />
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="salon-settings-name">Nome salone</Label>
                  <Input
                    id="salon-settings-name"
                    name="name"
                    defaultValue={salon.name}
                    required
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={salonState.fieldErrors?.name} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="salon-settings-address">Indirizzo (opzionale)</Label>
                  <Input
                    id="salon-settings-address"
                    name="address"
                    placeholder="Via Roma 1, 09100 Cagliari (CA)"
                    defaultValue={salon.address ?? ""}
                    disabled={isPending}
                    className={inputClassName}
                  />
                  <FieldError message={salonState.fieldErrors?.address} />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="salon-settings-phone">Telefono (opzionale)</Label>
                    <Input
                      id="salon-settings-phone"
                      name="phone"
                      type="tel"
                      placeholder="+39 333 123 4567"
                      defaultValue={salon.phone ?? ""}
                      disabled={isPending}
                      className={inputClassName}
                    />
                    <FieldError message={salonState.fieldErrors?.phone} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="salon-settings-email">Email (opzionale)</Label>
                    <Input
                      id="salon-settings-email"
                      name="email"
                      type="email"
                      placeholder="info@salone.it"
                      defaultValue={salon.email ?? ""}
                      disabled={isPending}
                      className={inputClassName}
                    />
                    <FieldError message={salonState.fieldErrors?.email} />
                  </div>
                </div>

                <div className="flex justify-end border-t pt-4">
                  <Button type="submit" disabled={isPending}>
                    {isPending ? <Loader2 className="animate-spin" /> : <Save />}
                    Salva modifiche
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Chiusure programmate</CardTitle>
                <CardDescription>
                  Gestisci le chiusure del salone (ferie, festività, inventario). Gli appuntamenti
                  esistenti in queste fasce bloccano la creazione.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setCreatingClosure(true)}>
                <Plus className="size-3.5 mr-1.5" />
                Nuova chiusura
              </Button>
            </CardHeader>
            <CardContent>
              {closures.length === 0 ? (
                <div className="rounded-lg border border-dashed px-4 py-8 text-center">
                  <CalendarX className="size-8 mx-auto text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">Nessuna chiusura programmata</p>
                  <p className="text-xs text-muted-foreground">
                    Il salone è sempre aperto secondo gli orari dei dipendenti.
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {closures.map((closure) => (
                    <div
                      key={closure.id}
                      className="flex items-center justify-between gap-3 px-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{closure.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {new Date(closure.startsAt).toLocaleString("it-IT", {
                            timeZone: timezone,
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          –{" "}
                          {new Date(closure.endsAt).toLocaleString("it-IT", {
                            timeZone: timezone,
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {closure.isRecurring && (
                            <Badge variant="secondary" className="ml-2">
                              Ricorrente
                            </Badge>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setEditingClosure(closure)}
                          aria-label={`Modifica ${closure.name}`}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                          onClick={() => setDeletingClosure(closure)}
                          aria-label={`Elimina ${closure.name}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {creatingClosure ? (
        <ClosureDialog
          key="create"
          closure={null}
          timezone={timezone}
          onClose={() => setCreatingClosure(false)}
        />
      ) : null}

      {editingClosure ? (
        <ClosureDialog
          key={editingClosure.id}
          closure={editingClosure}
          timezone={timezone}
          onClose={() => setEditingClosure(null)}
        />
      ) : null}

      {deletingClosure ? (
        <DeleteClosureDialog
          key={deletingClosure.id}
          closure={deletingClosure}
          onClose={() => setDeletingClosure(null)}
        />
      ) : null}
    </div>
  );
}
