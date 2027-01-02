# Decisione: eliminazione logica (soft delete) per i dati con storico

**Data:** 2027-01-02  
**Stato:** Adottata

## Contesto

Le eliminazioni fisiche (`DELETE`) di clienti, servizi, saloni e membership possono entrare in
conflitto con lo storico degli appuntamenti e rendono impossibile un eventuale ripristino o audit.
Con la crescita del gestionale serve conservare la traccia storica di ciò che è stato rimosso.

## Decisione

1. **Colonna `deleted_at`** (`timestamptz`, nullable) su `customers`, `services`, `salons` e
   `memberships` (migration `20270102140000_soft_delete.sql`) e su `time_off` (migration
   `20270102160000_time_off_soft_delete.sql`, aggiunta con la sezione Dipendenti).
2. **Eliminazione logica dalle azioni applicative**:
   - clienti: `deleted_at = now()`;
   - servizi: `deleted_at = now()` e `is_active = false`;
   - membership (pannello admin): `deleted_at = now()` e `is_active = false`; una nuova assegnazione
     dello stesso utente allo stesso salone riattiva la riga azzerando `deleted_at`;
   - saloni (super admin): `admin_delete_salon` aggiorna `deleted_at` su salone, membership, servizi
     e clienti collegati, disattivando membership e servizi.
3. **Query e azioni** filtrano sempre `deleted_at IS NULL` per liste, selezioni operative e
   aggiornamenti; gli helper RLS (`is_salon_member`, `has_salon_role`, `can_manage_membership`)
   ignorano membership e saloni eliminati.
4. **Dati storici**: appuntamenti, `appointment_services` e join storiche con clienti/membership
   restano leggibili perché le righe non vengono cancellate fisicamente.
5. **UI**: i Dialog di eliminazione parlano di rimozione dall'anagrafica/listino e non mostrano più
   errori FK `23503`, perché l'operazione logica non li genera.

## Conseguenze

- Le FK `ON DELETE RESTRICT` restano nello schema come ulteriore protezione contro cancellazioni
  fisiche accidentali.
- I dati eliminati occupano spazio finché non verrà eventualmente introdotta una politica di purge
  o una UI di ripristino (fuori da questa fase).
- Il seed locale continua a ricreare il salone demo con cancellazioni fisiche limitate al solo
  salone demo.
- `time_off` è stata aggiunta in un secondo momento (sezione Dipendenti): le assenze eliminate sono
  marcate con `deleted_at` e ignorate da agenda, controlli di sovrapposizione e liste. Restano
  invece fisiche le cancellazioni di `staff_schedules`, che sono un semplice ricambio delle fasce
  orarie settimanali, e degli `appointments`, che hanno una gestione di stato dedicata.

## File correlati

- `supabase/migrations/20270102140000_soft_delete.sql`
- `src/lib/{customers,services,admin,salon}/actions.ts`
- `src/lib/{customers,services,appointments}/queries.ts`
- `src/lib/dashboard/{context,actions}.ts`
- `src/lib/appointments/{actions,context,queries}.ts`
- `src/app/dashboard/admin/{page.tsx,AdminPanel.tsx}`
- `src/components/{customers,services}/…-workspace.tsx`
