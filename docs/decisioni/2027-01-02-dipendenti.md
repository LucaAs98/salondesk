# Decisione: sezione Dipendenti, orari e assenze

**Data:** 2027-01-02  
**Stato:** Adottata

## Contesto

La voce di menu "Orari & Assenze" era presente ma non implementata. Serve una sezione per gestire
la disponibilità dei collaboratori del salone: chi lavora e quando, e quali assenze/permessi sono
registrati. Il gestionale non deve calcolare contratti, maturati o saldi ferie: quelli restano in
un software esterno. A SalonDesk interessa solo la disponibilità effettiva.

## Decisione

1. **Nome e posizione**: la voce si chiama **Dipendenti** (`/dashboard/staff`) e contiene due tab:
   **Orari** e **Assenze**. Sostituisce "Orari & Assenze".
2. **Anagrafica dipendenti = `memberships`**: non si creano dipendenti da questa sezione. I
   dipendenti sono utenti già registrati assegnati al salone dal super admin nel pannello
   Amministrazione; in questa fase non esistono dipendenti senza account di login.
3. **Orari settimanali** (`staff_schedules`): griglia per giorno con più fasce nello stesso giorno
   (es. 09:00–13:00 e 14:30–19:30), controllo sovrapposizioni lato client e server. Il salvataggio
   sostituisce le fasce del dipendente. Non è uno storico: le fasce rappresentano l'orario corrente.
4. **Assenze e permessi** (`time_off`): inserimento, modifica ed eliminazione manuale da parte di
   `OWNER`/`ADMIN`; nessun calcolo automatico di maturati, ferie o ROL. Ogni assenza può coprire
   una giornata intera oppure ore parziali anche su più giorni; il motivo è facoltativo e il
   controllo sovrapposizioni impedisce assenze sovrapposte per lo stesso dipendente.
5. **Soft delete delle assenze**: l'eliminazione di un'assenza imposta `deleted_at` (migration
   `20270102140000_soft_delete.sql` per lo schema generale,
   `20270102160000_time_off_soft_delete.sql` per `time_off`). Agenda e controlli di disponibilità
   ignorano le assenze eliminate.
6. **Ruoli e visibilità**:
   - `OWNER` e `ADMIN` vedono e modificano orari e assenze di tutti i dipendenti;
   - `STAFF` vede in sola lettura orari e assenze di tutti i colleghi, con il proprio profilo in
     primo piano (badge "Tu");
   - la migration `20270102150000_staff_management_rls.sql` restringe INSERT/UPDATE/DELETE su
     `staff_schedules` e `time_off` a `OWNER`/`ADMIN`; la lettura resta consentita a tutti i membri
     del salone.
7. **Disponibilità e appuntamenti**: il controllo sovrapposizioni dell'agenda considera già
   `time_off`; gli orari settimanali sono la base per i turni demo e per le prossime verifiche di
   disponibilità in fase di prenotazione. I dipendenti eliminati logicamente spariscono dalla
   sezione e non sono più selezionabili per nuovi appuntamenti, mentre lo storico resta leggibile.

## Conseguenze

- Non essendoci dipendenti senza account, l'aggiunta/rimozione dei dipendenti resta centralizzata
  nel pannello Amministrazione del super admin.
- La gestione dei contratti di lavoro (maturati, ferie, ROL) è esplicitamente fuori perimetro.
- Le fasce orarie sono uno stato corrente, non uno storico: modificare l'orario non riscrive gli
  appuntamenti già registrati.
- In futuro si potranno aggiungere richieste di assenza inviate dallo `STAFF` con approvazione di
  `OWNER`/`ADMIN`, e il blocco/riassegnazione degli appuntamenti futuri in caso di assenza o
  disattivazione di un dipendente.

## File correlati

- `supabase/migrations/20270102150000_staff_management_rls.sql`
- `supabase/migrations/20270102160000_time_off_soft_delete.sql`
- `src/app/dashboard/staff/page.tsx`
- `src/components/staff/staff-workspace.tsx`
- `src/lib/staff/{types,validation,queries,actions}.ts`
- `src/lib/appointments/{queries,actions}.ts`
- `docs/ambiente-e-deploy.md`
