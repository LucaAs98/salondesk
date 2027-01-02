"use client";

import * as React from "react";
import { useTransition } from "react";
import {
  Info,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  assignMemberToSalonAction,
  createSalonAction,
  deleteSalonAction,
  removeMemberFromSalonAction,
  updateMemberNameAction,
  updateSalonAction,
} from "@/lib/admin/actions";
import { type AdminMembership, type AdminSalon, type AdminUser } from "@/lib/admin/types";
import {
  ADMIN_ROLES,
  INITIAL_ADMIN_ACTION_STATE,
  type AdminActionState,
} from "@/lib/admin/validation";
import { type MembershipRole } from "@/lib/domain/types";
import { AuthAlert } from "@/components/auth/auth-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SearchableSelect } from "@/components/ui/searchable-select";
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

const ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: "Titolare",
  ADMIN: "Admin",
  STAFF: "Staff",
};

const ROLE_DESCRIPTIONS: Record<MembershipRole, string> = {
  OWNER:
    "Accesso completo: modifica ed elimina il salone, gestisce membri, servizi, orari e assenze di tutti.",
  ADMIN:
    "Gestisce i dati del salone (senza eliminarlo), i membri (ma non può assegnare il ruolo Titolare), i servizi e gli orari di tutti.",
  STAFF:
    "Operatore del salone: gestisce agenda, appuntamenti e clienti; può modificare solo i propri orari e le proprie assenze.",
};

const ROLE_SHORT_DESCRIPTIONS: Record<MembershipRole, string> = {
  OWNER: "Controllo completo sul salone",
  ADMIN: "Gestione operativa, senza eliminare il salone",
  STAFF: "Operatore: agenda e appuntamenti",
};

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-xs text-destructive">{message}</p>;
}

function getMembershipLabel(membership: AdminMembership, user: AdminUser | undefined): string {
  return (
    user?.fullName ||
    membership.fullName ||
    user?.email ||
    `Utente ${membership.userId.slice(0, 8)}`
  );
}

function SalonFormSheet({ salon, onClose }: { salon: AdminSalon | null; onClose: () => void }) {
  const isEdit = salon !== null;
  const [state, setState] = React.useState<AdminActionState>(INITIAL_ADMIN_ACTION_STATE);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_ADMIN_ACTION_STATE);

    startTransition(async () => {
      const result = isEdit
        ? await updateSalonAction(INITIAL_ADMIN_ACTION_STATE, formData)
        : await createSalonAction(INITIAL_ADMIN_ACTION_STATE, formData);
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
          <SheetTitle>{isEdit ? "Modifica salone" : "Nuovo salone"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Aggiorna i dati anagrafici del salone."
              : "Crea un nuovo salone e assegna poi i membri."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {isEdit ? <input type="hidden" name="salonId" value={salon.id} /> : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            {state.status !== "idle" && state.message ? (
              <AuthAlert
                status={state.status === "success" ? "success" : "error"}
                message={state.message}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="admin-salon-name">Nome</Label>
              <Input
                id="admin-salon-name"
                name="name"
                placeholder="Salone Centro"
                defaultValue={salon?.name ?? ""}
                required
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-salon-address">Indirizzo (opzionale)</Label>
              <Input
                id="admin-salon-address"
                name="address"
                placeholder="Via Roma 1, Milano"
                defaultValue={salon?.address ?? ""}
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.address} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-salon-phone">Telefono (opzionale)</Label>
              <Input
                id="admin-salon-phone"
                name="phone"
                type="tel"
                placeholder="+39 02 0000 0000"
                defaultValue={salon?.phone ?? ""}
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-salon-email">Email (opzionale)</Label>
              <Input
                id="admin-salon-email"
                name="email"
                type="email"
                placeholder="info@salone.it"
                defaultValue={salon?.email ?? ""}
                disabled={isPending}
                className={inputClassName}
              />
              <FieldError message={state.fieldErrors?.email} />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background p-4">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Annulla
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : isEdit ? <Pencil /> : <Plus />}
              {isEdit ? "Salva modifiche" : "Crea salone"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function MembersSheet({
  salon,
  memberships,
  users,
  onClose,
}: {
  salon: AdminSalon;
  memberships: AdminMembership[];
  users: AdminUser[];
  onClose: () => void;
}) {
  const [state, setState] = React.useState<AdminActionState>(INITIAL_ADMIN_ACTION_STATE);
  const [isPending, startTransition] = useTransition();
  const [formResetKey, setFormResetKey] = React.useState(0);
  const [removingId, setRemovingId] = React.useState<string | null>(null);
  const [removeError, setRemoveError] = React.useState<string | null>(null);

  const usersById = new Map(users.map((user) => [user.id, user]));
  const memberUserIds = new Set(memberships.map((membership) => membership.userId));
  const sortedMemberships = [...memberships].sort(
    (a, b) => ADMIN_ROLES.indexOf(a.role) - ADMIN_ROLES.indexOf(b.role),
  );

  const userOptions = users.map((user) => ({
    value: user.id,
    label: user.fullName ? `${user.fullName} — ${user.email}` : user.email,
    description: memberUserIds.has(user.id)
      ? `${user.email} · già nel salone (aggiorna ruolo)`
      : user.email,
  }));
  const roleOptions = ADMIN_ROLES.map((role) => ({
    value: role,
    label: ROLE_LABELS[role],
    description: ROLE_SHORT_DESCRIPTIONS[role],
  }));

  const formDisabled = isPending || users.length === 0;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(INITIAL_ADMIN_ACTION_STATE);
    setRemoveError(null);

    startTransition(async () => {
      const result = await assignMemberToSalonAction(INITIAL_ADMIN_ACTION_STATE, formData);
      setState(result);
      if (result.status === "success") {
        setFormResetKey((value) => value + 1);
      }
    });
  }

  function handleRemove(membershipId: string) {
    const formData = new FormData();
    formData.set("membershipId", membershipId);
    setRemoveError(null);
    setState(INITIAL_ADMIN_ACTION_STATE);
    setRemovingId(membershipId);

    startTransition(async () => {
      const result = await removeMemberFromSalonAction(INITIAL_ADMIN_ACTION_STATE, formData);
      if (result.status === "error") {
        setRemoveError(result.message ?? "Impossibile rimuovere il membro.");
      }
      setRemovingId(null);
    });
  }

  function handleEditName(membershipId: string, currentName: string) {
    const newName = window.prompt("Modifica il nome visualizzato:", currentName);
    if (newName === null || newName.trim() === currentName.trim()) {
      return;
    }
    const trimmedName = newName.trim();
    const formData = new FormData();
    formData.set("membershipId", membershipId);
    formData.set("fullName", trimmedName);
    setState(INITIAL_ADMIN_ACTION_STATE);

    startTransition(async () => {
      const result = await updateMemberNameAction(INITIAL_ADMIN_ACTION_STATE, formData);
      setState(result);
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
      <SheetContent className="w-full gap-0 overflow-hidden sm:max-w-lg">
        <SheetHeader className="shrink-0 border-b">
          <SheetTitle>Membri · {salon.name}</SheetTitle>
          <SheetDescription>
            Aggiungi o rimuovi gli utenti che possono accedere a questo salone.
          </SheetDescription>
        </SheetHeader>

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 px-4 pt-4 pb-2">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Membri attuali ({memberships.length})
            </h3>
          </div>

          {removeError ? (
            <div className="shrink-0 px-4 pb-2">
              <AuthAlert status="error" message={removeError} />
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {sortedMemberships.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
                Nessun membro assegnato a questo salone.
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {sortedMemberships.map((membership) => {
                  const user = usersById.get(membership.userId);
                  const label = getMembershipLabel(membership, user);
                  const isRemoving = isPending && removingId === membership.id;

                  return (
                    <div
                      key={membership.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{label}</p>
                        {user?.email && user.email !== label ? (
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="outline">{ROLE_LABELS[membership.role]}</Badge>
                        {!membership.isActive ? <Badge variant="secondary">Inattivo</Badge> : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          title="Modifica nome"
                          aria-label={`Modifica nome di ${label}`}
                          disabled={isPending}
                          onClick={() => handleEditName(membership.id, label)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          title="Rimuovi dal salone"
                          aria-label={`Rimuovi ${label} da ${salon.name}`}
                          disabled={isPending}
                          onClick={() => handleRemove(membership.id)}
                        >
                          {isRemoving ? <Loader2 className="animate-spin" /> : <X />}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="shrink-0 space-y-3 border-t bg-background p-4">
          <div>
            <h3 className="text-sm font-medium">Aggiungi membro</h3>
            <p className="text-xs text-muted-foreground">
              Seleziona un utente e un ruolo. Se l&apos;utente è già nel salone, il ruolo viene
              aggiornato.
            </p>
          </div>

          {state.status !== "idle" && state.message ? (
            <AuthAlert
              status={state.status === "success" ? "success" : "error"}
              message={state.message}
            />
          ) : null}

          {users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nessun utente registrato disponibile.</p>
          ) : (
            <form key={formResetKey} onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input type="hidden" name="salonId" value={salon.id} />

              <div className="space-y-1.5">
                <Label htmlFor="admin-member-user">Utente</Label>
                <SearchableSelect
                  id="admin-member-user"
                  name="userId"
                  options={userOptions}
                  defaultValue={users[0]?.id ?? null}
                  placeholder="Cerca utente..."
                  emptyMessage="Nessun utente trovato"
                  disabled={formDisabled}
                />
                <FieldError message={state.fieldErrors?.userId} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="admin-member-role">Ruolo</Label>
                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="gap-1 px-1.5 text-xs text-muted-foreground"
                        />
                      }
                    >
                      <Info className="size-3.5" />
                      Info ruoli
                    </PopoverTrigger>
                    <PopoverContent
                      align="end"
                      side="top"
                      className="w-80 max-w-[calc(100vw-2rem)]"
                    >
                      <PopoverHeader>
                        <PopoverTitle>Differenza tra i ruoli</PopoverTitle>
                      </PopoverHeader>
                      <div className="space-y-2 text-xs text-muted-foreground">
                        {ADMIN_ROLES.map((role) => (
                          <p key={role}>
                            <span className="font-medium text-foreground">
                              {ROLE_LABELS[role]}:
                            </span>{" "}
                            {ROLE_DESCRIPTIONS[role]}
                          </p>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <SearchableSelect
                  id="admin-member-role"
                  name="role"
                  options={roleOptions}
                  defaultValue="STAFF"
                  disabled={formDisabled}
                />
                <FieldError message={state.fieldErrors?.role} />
              </div>

              <Button type="submit" disabled={formDisabled}>
                {isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}
                Aggiungi membro
              </Button>
            </form>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}

function DeleteSalonDialog({ salon, onClose }: { salon: AdminSalon; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await deleteSalonAction(INITIAL_ADMIN_ACTION_STATE, formData);
      if (result.status === "error") {
        setError(result.message ?? "Impossibile eliminare il salone.");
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
          <DialogTitle>Eliminare il salone?</DialogTitle>
          <DialogDescription>
            Il salone <span className="font-medium text-foreground">{salon.name}</span> e i suoi
            dati (membri, clienti, servizi) verranno rimossi dall&apos;applicazione. Lo storico
            degli appuntamenti resta conservato.
          </DialogDescription>
        </DialogHeader>

        {error ? <AuthAlert status="error" message={error} /> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
            Annulla
          </Button>
          <form onSubmit={handleSubmit}>
            <input type="hidden" name="salonId" value={salon.id} />
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Elimina salone
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminPanel({
  currentUserEmail,
  salons,
  users,
  memberships,
}: {
  currentUserEmail: string;
  salons: AdminSalon[];
  users: AdminUser[];
  memberships: AdminMembership[];
}) {
  const [salonSheet, setSalonSheet] = React.useState<
    { mode: "create" } | { mode: "edit"; salonId: string } | null
  >(null);
  const [membersSalonId, setMembersSalonId] = React.useState<string | null>(null);
  const [deletingSalonId, setDeletingSalonId] = React.useState<string | null>(null);

  const membershipsBySalon = new Map<string, AdminMembership[]>();

  for (const membership of memberships) {
    const list = membershipsBySalon.get(membership.salonId) ?? [];
    list.push(membership);
    membershipsBySalon.set(membership.salonId, list);
  }

  const editingSalon =
    salonSheet?.mode === "edit"
      ? (salons.find((salon) => salon.id === salonSheet.salonId) ?? null)
      : null;
  const membersSalon = membersSalonId
    ? (salons.find((salon) => salon.id === membersSalonId) ?? null)
    : null;
  const deletingSalon = deletingSalonId
    ? (salons.find((salon) => salon.id === deletingSalonId) ?? null)
    : null;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Pannello di amministrazione
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestisci saloni, utenti e assegnazioni dei membri.
          </p>
        </div>
        <Badge variant="secondary" className="gap-1.5">
          <ShieldCheck className="size-3.5" />
          Super admin · {currentUserEmail}
        </Badge>
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
        <Card size="sm" className="min-w-0 py-0">
          <CardContent className="flex items-center gap-2.5 px-3 py-2.5">
            <Store className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">Saloni</p>
              <p className="text-sm font-semibold tabular-nums">{salons.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm" className="min-w-0 py-0">
          <CardContent className="flex items-center gap-2.5 px-3 py-2.5">
            <Users className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">Utenti registrati</p>
              <p className="text-sm font-semibold tabular-nums">{users.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm" className="min-w-0 py-0">
          <CardContent className="flex items-center gap-2.5 px-3 py-2.5">
            <UserPlus className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">Membership attive</p>
              <p className="text-sm font-semibold tabular-nums">
                {memberships.filter((membership) => membership.isActive).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="-m-1 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Saloni</CardTitle>
                <CardDescription>
                  {salons.length === 0
                    ? "Nessun salone creato."
                    : "Elenco completo dei saloni. Usa i pulsanti per modificare le info o gestire i membri."}
                </CardDescription>
              </div>
              <Button type="button" size="sm" onClick={() => setSalonSheet({ mode: "create" })}>
                <Plus />
                Aggiungi salone
              </Button>
            </div>
          </CardHeader>

          <CardContent className={salons.length === 0 ? undefined : "px-0"}>
            {salons.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Crea il primo salone usando il pulsante &quot;Aggiungi salone&quot;.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Salone</TableHead>
                    <TableHead>Contatti</TableHead>
                    <TableHead>Membri</TableHead>
                    <TableHead className="pr-4 text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salons.map((salon) => {
                    const salonMemberships = membershipsBySalon.get(salon.id) ?? [];

                    return (
                      <TableRow key={salon.id}>
                        <TableCell className="pl-4 whitespace-normal">
                          <p className="font-medium">{salon.name}</p>
                          {salon.address ? (
                            <p className="text-xs text-muted-foreground">{salon.address}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {salon.phone || salon.email ? (
                            <div className="space-y-0.5 text-xs text-muted-foreground">
                              {salon.phone ? (
                                <p className="flex items-center gap-1.5">
                                  <Phone className="size-3 shrink-0" />
                                  <span>{salon.phone}</span>
                                </p>
                              ) : null}
                              {salon.email ? (
                                <p className="flex items-center gap-1.5">
                                  <Mail className="size-3 shrink-0" />
                                  <span className="break-all">{salon.email}</span>
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Users className="size-3.5 text-muted-foreground" />
                            {salonMemberships.length}
                          </span>
                        </TableCell>
                        <TableCell className="pr-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSalonSheet({ mode: "edit", salonId: salon.id })}
                            >
                              <Pencil />
                              Modifica
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setMembersSalonId(salon.id)}
                            >
                              <Users />
                              Membri
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                              onClick={() => setDeletingSalonId(salon.id)}
                            >
                              <Trash2 />
                              Elimina
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {salonSheet?.mode === "create" ? (
        <SalonFormSheet key="create" salon={null} onClose={() => setSalonSheet(null)} />
      ) : null}

      {salonSheet?.mode === "edit" && editingSalon ? (
        <SalonFormSheet
          key={editingSalon.id}
          salon={editingSalon}
          onClose={() => setSalonSheet(null)}
        />
      ) : null}

      {membersSalon ? (
        <MembersSheet
          key={membersSalon.id}
          salon={membersSalon}
          memberships={membershipsBySalon.get(membersSalon.id) ?? []}
          users={users}
          onClose={() => setMembersSalonId(null)}
        />
      ) : null}

      {deletingSalon ? (
        <DeleteSalonDialog
          key={deletingSalon.id}
          salon={deletingSalon}
          onClose={() => setDeletingSalonId(null)}
        />
      ) : null}
    </div>
  );
}
