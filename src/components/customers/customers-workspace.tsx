"use client";

import * as React from "react";
import { useTransition } from "react";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale/it";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AuthAlert } from "@/components/auth/auth-alert";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createCustomerAction,
  deleteCustomerAction,
  updateCustomerAction,
} from "@/lib/customers/actions";
import { type Customer } from "@/lib/customers/types";
import { INITIAL_CUSTOMER_STATE, type CustomerActionState } from "@/lib/customers/validation";

type SortKey = "firstName" | "lastName" | "phone" | "email" | "notes" | "createdAt";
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

function getCustomerName(customer: Customer): string {
  return [customer.firstName, customer.lastName].filter(Boolean).join(" ");
}

function getSortValue(customer: Customer, key: SortKey): string {
  switch (key) {
    case "firstName":
      return customer.firstName;
    case "lastName":
      return customer.lastName ?? "";
    case "phone":
      return customer.phone ?? "";
    case "email":
      return customer.email ?? "";
    case "notes":
      return customer.notes ?? "";
    case "createdAt":
      return customer.createdAt;
  }
}

function compareCustomers(a: Customer, b: Customer, sort: SortState): number {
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

  const result =
    sort.key === "createdAt" ? aValue.localeCompare(bValue) : collator.compare(aValue, bValue);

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

function CustomerFormSheet({
  customer,
  onClose,
}: {
  customer: Customer | null;
  onClose: () => void;
}) {
  const isEdit = customer !== null;
  const [state, setState] = React.useState<CustomerActionState>(INITIAL_CUSTOMER_STATE);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_CUSTOMER_STATE);

    startTransition(async () => {
      const result = isEdit
        ? await updateCustomerAction(INITIAL_CUSTOMER_STATE, formData)
        : await createCustomerAction(INITIAL_CUSTOMER_STATE, formData);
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
          <SheetTitle>{isEdit ? "Modifica cliente" : "Nuovo cliente"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Aggiorna i dati anagrafici del cliente."
              : "Aggiungi una persona all'anagrafica del salone."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {isEdit ? <input type="hidden" name="customerId" value={customer.id} /> : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            {state.status !== "idle" && state.message ? (
              <AuthAlert
                status={state.status === "success" ? "success" : "error"}
                message={state.message}
              />
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="customer-first-name">Nome</Label>
                <Input
                  id="customer-first-name"
                  name="firstName"
                  placeholder="Antioco"
                  defaultValue={customer?.firstName ?? ""}
                  required
                  autoFocus
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.firstName} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-last-name">Cognome</Label>
                <Input
                  id="customer-last-name"
                  name="lastName"
                  placeholder="Piras"
                  defaultValue={customer?.lastName ?? ""}
                  disabled={isPending}
                  className={inputClassName}
                />
                <FieldError message={state.fieldErrors?.lastName} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-phone">Telefono (opzionale)</Label>
              <Input
                id="customer-phone"
                name="phone"
                type="tel"
                placeholder="+39 333 123 4567"
                defaultValue={customer?.phone ?? ""}
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-email">Email (opzionale)</Label>
              <Input
                id="customer-email"
                name="email"
                type="email"
                placeholder="cliente@example.it"
                defaultValue={customer?.email ?? ""}
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.email} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-notes">Note (opzionale)</Label>
              <Textarea
                id="customer-notes"
                name="notes"
                placeholder="Preferenze, allergie, storico trattamenti..."
                defaultValue={customer?.notes ?? ""}
                rows={4}
                disabled={isPending}
                className="min-h-24"
              />
              <FieldError message={state.fieldErrors?.notes} />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : isEdit ? <Pencil /> : <Plus />}
              {isEdit ? "Salva modifiche" : "Crea cliente"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function DeleteCustomerDialog({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await deleteCustomerAction(INITIAL_CUSTOMER_STATE, formData);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile eliminare il cliente.");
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
          <DialogTitle>Eliminare il cliente?</DialogTitle>
          <DialogDescription>
            Il cliente{" "}
            <span className="font-medium text-foreground">{getCustomerName(customer)}</span> verrà
            rimosso dall&apos;anagrafica del salone. Gli appuntamenti storici restano conservati.
          </DialogDescription>
        </DialogHeader>

        {error ? <AuthAlert status="error" message={error} /> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Annulla
          </Button>
          <form onSubmit={handleSubmit}>
            <input type="hidden" name="customerId" value={customer.id} />
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Elimina cliente
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CustomersWorkspace({
  customers,
  salonName,
}: {
  customers: Customer[];
  salonName: string;
}) {
  const [sheet, setSheet] = React.useState<
    { mode: "create" } | { mode: "edit"; customerId: string } | null
  >(null);
  const [deletingCustomerId, setDeletingCustomerId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<SortState>({
    key: "lastName",
    direction: "asc",
  });

  const filteredCustomers = React.useMemo(() => {
    const query = normalizeText(search);
    const base = query
      ? customers.filter((customer) =>
          normalizeText(
            [customer.firstName, customer.lastName, customer.phone, customer.email, customer.notes]
              .filter(Boolean)
              .join(" "),
          ).includes(query),
        )
      : customers;

    return [...base].sort((a, b) => compareCustomers(a, b, sort));
  }, [customers, search, sort]);

  const editingCustomer =
    sheet?.mode === "edit"
      ? (customers.find((customer) => customer.id === sheet.customerId) ?? null)
      : null;
  const deletingCustomer = deletingCustomerId
    ? (customers.find((customer) => customer.id === deletingCustomerId) ?? null)
    : null;

  function handleSort(key: SortKey) {
    setSort((current) => {
      if (current.key === key) {
        return { key, direction: current.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: key === "createdAt" ? "desc" : "asc" };
    });
  }

  const hasSearch = search.trim().length > 0;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Clienti</h1>
          <p className="text-sm text-muted-foreground">
            Anagrafica dei clienti associati a {salonName}.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cerca nome, telefono, email..."
              aria-label="Cerca cliente"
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
          <Button
            type="button"
            size="sm"
            className="h-8 shrink-0"
            onClick={() => setSheet({ mode: "create" })}
          >
            <UserPlus />
            Nuovo cliente
          </Button>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-start justify-center p-1">
          <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Nessun cliente registrato</p>
              <p className="text-sm text-muted-foreground">
                Aggiungi il primo cliente per iniziare a gestire l&apos;anagrafica del salone.
              </p>
            </div>
            <Button type="button" size="sm" onClick={() => setSheet({ mode: "create" })}>
              <Plus />
              Aggiungi cliente
            </Button>
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          <Table containerClassName="overflow-visible">
            <TableHeader className="sticky top-0 z-10 bg-background">
              <TableRow className="hover:bg-transparent">
                <SortableHead
                  label="Nome"
                  sortKey="firstName"
                  sort={sort}
                  onSort={handleSort}
                  className="pl-4"
                />
                <SortableHead label="Cognome" sortKey="lastName" sort={sort} onSort={handleSort} />
                <SortableHead label="Telefono" sortKey="phone" sort={sort} onSort={handleSort} />
                <SortableHead label="Email" sortKey="email" sort={sort} onSort={handleSort} />
                <SortableHead label="Note" sortKey="notes" sort={sort} onSort={handleSort} />
                <SortableHead
                  label="Aggiunto il"
                  sortKey="createdAt"
                  sort={sort}
                  onSort={handleSort}
                />
                <TableHead className="pr-4 text-right">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nessun cliente trovato con questa ricerca.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="pl-4 font-medium">{customer.firstName}</TableCell>
                    <TableCell>{customer.lastName || "—"}</TableCell>
                    <TableCell className="tabular-nums">
                      {customer.phone || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {customer.email ? (
                        <span className="break-all">{customer.email}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-64 whitespace-normal">
                      {customer.notes ? (
                        <p
                          className="line-clamp-2 text-xs text-muted-foreground"
                          title={customer.notes}
                        >
                          {customer.notes}
                        </p>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(parseISO(customer.createdAt), "d MMM yyyy", { locale: it })}
                    </TableCell>
                    <TableCell className="pr-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSheet({ mode: "edit", customerId: customer.id })}
                        >
                          <Pencil />
                          Modifica
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                          onClick={() => setDeletingCustomerId(customer.id)}
                        >
                          <Trash2 />
                          Elimina
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {sheet?.mode === "create" ? (
        <CustomerFormSheet key="create" customer={null} onClose={() => setSheet(null)} />
      ) : null}

      {sheet?.mode === "edit" && editingCustomer ? (
        <CustomerFormSheet
          key={editingCustomer.id}
          customer={editingCustomer}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {deletingCustomer ? (
        <DeleteCustomerDialog
          key={deletingCustomer.id}
          customer={deletingCustomer}
          onClose={() => setDeletingCustomerId(null)}
        />
      ) : null}
    </div>
  );
}
