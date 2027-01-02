"use client";

import * as React from "react";
import { useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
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
import { formatCurrency } from "@/lib/appointments/format";
import {
  createServiceAction,
  deleteServiceAction,
  updateServiceAction,
} from "@/lib/services/actions";
import { type Service } from "@/lib/services/types";
import { INITIAL_SERVICE_STATE, type ServiceActionState } from "@/lib/services/validation";

type SortKey = "name" | "description" | "durationMinutes" | "price" | "isActive";
type SortDirection = "asc" | "desc";

interface SortState {
  key: SortKey;
  direction: SortDirection;
}

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const collator = new Intl.Collator("it-IT", { sensitivity: "base", numeric: true });

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getSortValue(service: Service, key: SortKey): string {
  switch (key) {
    case "name":
      return service.name;
    case "description":
      return service.description ?? "";
    case "isActive":
      return service.isActive ? "Attivo" : "Non attivo";
    case "durationMinutes":
      return String(service.durationMinutes);
    case "price":
      return String(service.price);
  }
}

function compareServices(a: Service, b: Service, sort: SortState): number {
  if (sort.key === "durationMinutes" || sort.key === "price") {
    const diff = (a[sort.key] - b[sort.key]) * (sort.direction === "asc" ? 1 : -1);
    if (diff !== 0) {
      return diff;
    }
    return collator.compare(a.name, b.name);
  }

  const aValue = getSortValue(a, sort.key).trim();
  const bValue = getSortValue(b, sort.key).trim();

  if (!aValue && !bValue) {
    return collator.compare(a.id, b.id);
  }
  if (!aValue) {
    return 1;
  }
  if (!bValue) {
    return -1;
  }

  const result = collator.compare(aValue, bValue);
  if (result !== 0) {
    return sort.direction === "asc" ? result : -result;
  }

  return collator.compare(a.id, b.id);
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-xs text-destructive">{message}</p>;
}

function SortableHead({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const isActive = sort.key === sortKey;
  const Icon = !isActive ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;

  return (
    <TableHead
      className={className}
      aria-sort={isActive ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex cursor-pointer items-center gap-1 rounded text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
      >
        {label}
        <Icon
          className={isActive ? "size-3.5 text-foreground" : "size-3.5 text-muted-foreground/60"}
        />
      </button>
    </TableHead>
  );
}

function ServiceFormSheet({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const isEdit = service !== null;
  const [state, setState] = React.useState<ServiceActionState>(INITIAL_SERVICE_STATE);
  const [isActive, setIsActive] = React.useState(service?.isActive ?? true);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_SERVICE_STATE);

    startTransition(async () => {
      const result = isEdit
        ? await updateServiceAction(INITIAL_SERVICE_STATE, formData)
        : await createServiceAction(INITIAL_SERVICE_STATE, formData);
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
          <SheetTitle>{isEdit ? "Modifica servizio" : "Nuovo servizio"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Aggiorna i dati del servizio nel listino."
              : "Aggiungi una prestazione al listino del salone."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {isEdit ? <input type="hidden" name="serviceId" value={service.id} /> : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            {state.status !== "idle" && state.message ? (
              <AuthAlert
                status={state.status === "success" ? "success" : "error"}
                message={state.message}
              />
            ) : null}

            {isEdit ? (
              <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Le modifiche valgono solo per le nuove prenotazioni: gli appuntamenti esistenti
                mantengono nome, prezzo e durata originali.
              </p>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="service-name">Nome</Label>
              <Input
                id="service-name"
                name="name"
                placeholder="Taglio Uomo Classico"
                defaultValue={service?.name ?? ""}
                required
                autoFocus
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="service-description">Descrizione (opzionale)</Label>
              <Textarea
                id="service-description"
                name="description"
                placeholder="Consulenza, shampoo, taglio e styling finale..."
                defaultValue={service?.description ?? ""}
                rows={3}
                disabled={isPending}
                className="min-h-20"
              />
              <FieldError message={state.fieldErrors?.description} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="service-duration">Durata (minuti)</Label>
                <Input
                  id="service-duration"
                  name="durationMinutes"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="30"
                  defaultValue={service?.durationMinutes ?? ""}
                  required
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.durationMinutes} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="service-price">Prezzo (€)</Label>
                <Input
                  id="service-price"
                  name="price"
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="25.00"
                  defaultValue={service ? service.price.toFixed(2) : ""}
                  required
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.price} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="service-active">Servizio attivo</Label>
                <p className="text-xs text-muted-foreground">
                  Se disattivato non sarà selezionabile nei nuovi appuntamenti.
                </p>
              </div>
              <input type="hidden" name="isActive" value={isActive ? "true" : "false"} />
              <Switch
                id="service-active"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked)}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : isEdit ? <Pencil /> : <Plus />}
              {isEdit ? "Salva modifiche" : "Crea servizio"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function DeleteServiceDialog({ service, onClose }: { service: Service; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await deleteServiceAction(INITIAL_SERVICE_STATE, formData);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile eliminare il servizio.");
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
          <DialogTitle>Eliminare il servizio?</DialogTitle>
          <DialogDescription>
            Il servizio <span className="font-medium text-foreground">{service.name}</span> verrà
            eliminato definitivamente dal listino. Se è già stato usato in un appuntamento
            l&apos;operazione verrà bloccata: in quel caso disattivalo invece di eliminarlo.
          </DialogDescription>
        </DialogHeader>

        {error ? <AuthAlert status="error" message={error} /> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Annulla
          </Button>
          <form onSubmit={handleSubmit}>
            <input type="hidden" name="serviceId" value={service.id} />
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Elimina servizio
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ServicesWorkspace({
  services,
  salonName,
  canManage,
}: {
  services: Service[];
  salonName: string;
  canManage: boolean;
}) {
  const [sheet, setSheet] = React.useState<
    { mode: "create" } | { mode: "edit"; serviceId: string } | null
  >(null);
  const [deletingServiceId, setDeletingServiceId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<SortState>({
    key: "name",
    direction: "asc",
  });

  const filteredServices = React.useMemo(() => {
    const query = normalizeText(search);
    const base = query
      ? services.filter((service) =>
          normalizeText([service.name, service.description].filter(Boolean).join(" ")).includes(
            query,
          ),
        )
      : services;

    return [...base].sort((a, b) => compareServices(a, b, sort));
  }, [services, search, sort]);

  const editingService =
    sheet?.mode === "edit"
      ? (services.find((service) => service.id === sheet.serviceId) ?? null)
      : null;
  const deletingService = deletingServiceId
    ? (services.find((service) => service.id === deletingServiceId) ?? null)
    : null;

  function handleSort(key: SortKey) {
    setSort((current) => {
      if (current.key === key) {
        return { key, direction: current.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  }

  const hasSearch = search.trim().length > 0;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Servizi</h1>
          <p className="text-sm text-muted-foreground">
            Listino dei servizi associati a {salonName}.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cerca nome o descrizione..."
              aria-label="Cerca servizio"
              className="h-8 pr-8 pl-8 text-sm"
            />
            {hasSearch ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Cancella ricerca"
                className="absolute top-1/2 right-1.5 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          {canManage ? (
            <Button
              type="button"
              size="sm"
              className="h-8 shrink-0"
              onClick={() => setSheet({ mode: "create" })}
            >
              <Plus />
              Nuovo servizio
            </Button>
          ) : (
            <Badge variant="secondary" className="h-8 shrink-0">
              Sola lettura
            </Badge>
          )}
        </div>
      </div>

      {services.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-start justify-center p-1">
          <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Sparkles className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Nessun servizio registrato</p>
              <p className="text-sm text-muted-foreground">
                Aggiungi il primo servizio per iniziare a comporre il listino del salone.
              </p>
            </div>
            {canManage ? (
              <Button type="button" size="sm" onClick={() => setSheet({ mode: "create" })}>
                <Plus />
                Aggiungi servizio
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          <Table containerClassName="overflow-visible">
            <TableHeader className="sticky top-0 z-10 bg-background">
              <TableRow className="hover:bg-transparent">
                <SortableHead
                  label="Nome"
                  sortKey="name"
                  sort={sort}
                  onSort={handleSort}
                  className="pl-4"
                />
                <SortableHead
                  label="Descrizione"
                  sortKey="description"
                  sort={sort}
                  onSort={handleSort}
                />
                <SortableHead
                  label="Durata"
                  sortKey="durationMinutes"
                  sort={sort}
                  onSort={handleSort}
                />
                <SortableHead label="Prezzo" sortKey="price" sort={sort} onSort={handleSort} />
                <SortableHead label="Stato" sortKey="isActive" sort={sort} onSort={handleSort} />
                {canManage ? <TableHead className="pr-4 text-right">Azioni</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredServices.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={canManage ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nessun servizio trovato con questa ricerca.
                  </TableCell>
                </TableRow>
              ) : (
                filteredServices.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="pl-4 font-medium">{service.name}</TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      {service.description ? (
                        <p
                          className="line-clamp-2 text-xs text-muted-foreground"
                          title={service.description}
                        >
                          {service.description}
                        </p>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">{service.durationMinutes} min</TableCell>
                    <TableCell className="tabular-nums">{formatCurrency(service.price)}</TableCell>
                    <TableCell>
                      <Badge variant={service.isActive ? "default" : "secondary"}>
                        {service.isActive ? "Attivo" : "Non attivo"}
                      </Badge>
                    </TableCell>
                    {canManage ? (
                      <TableCell className="pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSheet({ mode: "edit", serviceId: service.id })}
                          >
                            <Pencil />
                            Modifica
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                            onClick={() => setDeletingServiceId(service.id)}
                          >
                            <Trash2 />
                            Elimina
                          </Button>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {canManage && sheet?.mode === "create" ? (
        <ServiceFormSheet key="create" service={null} onClose={() => setSheet(null)} />
      ) : null}

      {canManage && sheet?.mode === "edit" && editingService ? (
        <ServiceFormSheet
          key={editingService.id}
          service={editingService}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {canManage && deletingService ? (
        <DeleteServiceDialog
          key={deletingService.id}
          service={deletingService}
          onClose={() => setDeletingServiceId(null)}
        />
      ) : null}
    </div>
  );
}
