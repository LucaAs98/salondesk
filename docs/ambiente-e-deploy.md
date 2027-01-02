## Ambienti e database (locale vs prod)

Il progetto usa **un solo set di variabili** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
Quale DB usa l'app dipende SOLO da questi valori.

| Ambiente            | File/luogo                             | Punta a                                                               | Uso                                          |
| ------------------- | -------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| Sviluppo locale     | `.env.local`                           | Supabase **locale** (`http://127.0.0.1:54321`)                        | `npm run dev` (sicuro, non tocca dati reali) |
| Produzione (Vercel) | Environment Variables su Vercel        | Supabase **hosted/prod** (`https://ypzadwdtenvpojbrytnv.supabase.co`) | deploy Vercel                                |
| Riferimento remoto  | `.env.remote` (locale, NON committato) | Supabase **hosted/prod**                                              | solo copia/incolla valori su Vercel          |

> Nota: `.env.remote` contiene le chiavi del progetto remoto ed è ignorato da git. `.env.local` è ignorato da git.

### Sviluppo locale (consigliato)

Prerequisito: Docker Desktop avviato.

```bash
npx supabase start          # avvia Supabase locale
npx supabase db reset       # applica migration + seed (supabase/seed.sql)
npm run dev                 # avvia l'app su http://localhost:3000
```

La configurazione locale è in `supabase/config.jsonc`. Le migration sono in `supabase/migrations/`
(ultima: `20270102140000_soft_delete.sql`).

### Dati demo (locale e remoto)

`supabase/seed.sql` crea il salone demo **Atelier Brera Barber & Hair** con 30 clienti, 9 servizi,
3 operatori con nomi realistici, orari settimanali, assenze e un calendario fitto (~300
appuntamenti tra -14 e +21 giorni, generati solo nei giorni/orari di apertura e senza
sovrapposizioni). Il seed ricrea da zero solo il salone demo (id `...0001`): eventuali dati creati
a mano su quel salone vengono sostituiti.

- **Locale**: `npm run seed` (equivale a `npx supabase db query -f supabase/seed.sql`). Non tocca
  gli utenti Auth: usa gli utenti esistenti e, se manca, imposta il loro `full_name` nei metadata.
  Dopo `npx supabase db reset` registra almeno un utente locale e poi esegui `npm run seed`.
- **Remoto**: prima applica la migration con `npx supabase db push --remote --yes` (attenzione:
  nella CLI v3 `db push` senza `--remote` agisce in locale), poi esegui
  `npx supabase db query --remote --yes -f supabase/seed.sql` (servono almeno un utente Auth e il
  progetto Supabase raggiungibile). Il seed non crea utenti Auth.
- I nomi degli operatori sono salvati in `memberships.full_name`, così sono visibili a tutti i
  membri del salone; il nome dell'utente loggato usa `user_metadata.full_name` con fallback sulla
  membership.
- Oltre al salone del seed, i database locale e remoto attuali contengono i saloni **Salone Luca**,
  **Salone Gabry** e **Salone Luca 2** con 15 clienti sardi e 9 servizi ciascuno (dati inseriti
  manualmente, non rigenerati dal seed; UUID deterministici: clienti `c1000001…`/`c2000002…`/
  `c3000003…`, servizi `51000001…`/`52000002…`/`53000003…`). Sono presenti anche orari settimanali
  standard per i membri attivi e appuntamenti demo dal 2 gennaio al 13 marzo 2027 per ciascun salone
  (1.660 appuntamenti per ambiente: 829 Salone Gabry, 609 Salone Luca, 222 Salone Luca 2). Un
  `npx supabase db reset` locale elimina questi saloni e ripristina solo il salone demo del seed; gli
  appuntamenti demo non sono rigenerati dal seed.

### Stato delle funzionalità

| Area                 | Stato        | Note                                                                                |
| -------------------- | ------------ | ----------------------------------------------------------------------------------- |
| Autenticazione       | Implementata | Login, registrazione, recupero password e callback Auth.                            |
| Dashboard            | Implementata | Riepilogo e collegamenti rapidi.                                                    |
| Agenda               | Implementata | Appuntamenti per operatore, creazione/modifica, stati e controllo sovrapposizioni.  |
| Clienti              | Implementata | `/dashboard/customers`: ricerca, ordinamento, CRUD completo sul salone attivo.      |
| Servizi              | Implementata | `/dashboard/services`: listino con ricerca, ordinamento e CRUD; storico preservato. |
| Salone               | Implementata | `/dashboard/salon` (solo OWNER/ADMIN): dati del salone attivo (nome, contatti).     |
| Multi-salone         | Implementata | Selezione salone nella sidebar, salvata nel cookie `salondesk_active_salon`.        |
| Amministrazione      | Implementata | `/dashboard/admin` solo per super admin: saloni, contatti, membri e ruoli.          |
| Dipendenti           | Implementata | `/dashboard/staff`: orari settimanali e assenze/permessi dei dipendenti.            |
| Prodotti/Statistiche | Da fare      | Non ancora previste nell'interfaccia.                                               |

### Multi-salone e selezione del salone

Un utente può essere associato a più saloni, anche con ruoli diversi (`OWNER`, `ADMIN`, `STAFF`).
Se il menu "Salone" nella sidebar ha più opzioni, il salone attivo si seleziona da lì; la scelta
viene salvata nel cookie `salondesk_active_salon`. Contesto, ruolo e dati mostrati nelle pagine
(compresa l'anagrafica clienti) sono sempre quelli del salone attivo, con fallback al primo salone
attivo dell'utente.

### Clienti

La pagina `/dashboard/customers` mostra i clienti del salone attivo in una tabella con:

- ricerca su nome, cognome, telefono, email e note;
- ordinamento cliccando su Nome, Cognome, Telefono, Email, Note e Aggiunto il;
- creazione e modifica in Sheet con tutti i campi presenti a DB (nome obbligatorio, cognome,
  telefono, email e note facoltativi);
- eliminazione con Dialog di conferma (soft delete): il cliente viene nascosto dall'anagrafica
  tramite `deleted_at`, senza cancellare la riga, così gli appuntamenti storici e i relativi
  riferimenti restano intatti.

L'header della pagina e l'intestazione della tabella restano fissi; scorre solo il corpo della
tabella.

### Servizi

La pagina `/dashboard/services` gestisce il listino del salone attivo con la stessa impostazione
dei Clienti: header con ricerca e pulsante "Nuovo servizio", tabella ordinabile (Nome, Descrizione,
Durata, Prezzo, Stato), Sheet di creazione/modifica, Dialog di eliminazione. I membri `STAFF`
vedono il listino in sola lettura; `OWNER` e `ADMIN` possono modificarlo.

Campi: nome (obbligatorio), descrizione (facoltativa), durata in minuti (> 0), prezzo (≥ 0),
servizio attivo/non attivo. La categoria non è prevista (non presente a DB).

Regole sugli appuntamenti esistenti:

- **Modifica di nome/prezzo/durata**: vale solo per le nuove prenotazioni; gli appuntamenti già
  registrati mantengono nome, prezzo e durata memorizzati in `appointment_services`.
- **Disattivazione**: il servizio non è più selezionabile nei nuovi appuntamenti, ma resta nello
  storico e negli appuntamenti esistenti. È il modo consigliato per rimuovere un servizio non più
  offerto.
- **Eliminazione** (soft delete): il servizio viene nascosto dal listino e disattivato tramite
  `deleted_at`, senza cancellare la riga. Gli appuntamenti esistenti e lo storico restano intatti;
  la FK `ON DELETE RESTRICT` continua a proteggere i dati da cancellazioni fisiche.

Per rimuovere un servizio non più offerto si può quindi usare sia la disattivazione sia
l'eliminazione logica: in entrambi i casi non sarà più selezionabile nei nuovi appuntamenti, ma
resterà leggibile nello storico. Dettagli e motivazioni sono nei record di decisione
[`docs/decisioni/2027-01-02-gestione-servizi.md`](decisioni/2027-01-02-gestione-servizi.md) e
[`docs/decisioni/2027-01-02-soft-delete.md`](decisioni/2027-01-02-soft-delete.md).

### Salone

La pagina `/dashboard/salon` (voce di menu "Salone", visibile solo a `OWNER` e `ADMIN`) permette di
aggiornare i dati del salone attivo: nome, indirizzo, telefono ed email. Il fuso orario non è
mostrato perché fisso su `Europe/Rome` per tutti i saloni. La Server Action ricontrolla il ruolo
lato server; i membri `STAFF` non vedono la voce e vengono rediretti alla dashboard se aprono
l'URL.

### Dipendenti, orari e assenze

La pagina `/dashboard/staff` (voce di menu "Dipendenti") gestisce orari e assenze dei membri del
salone attivo. I dipendenti non si creano da questa pagina: sono le `memberships` del salone,
assegnate dal super admin nel pannello Amministrazione. Il soft delete di una membership la nasconde
anche da questa pagina e dagli appuntamenti futuri.

- **Orari**: tabella con tutti i dipendenti attivi e riepilogo dei turni settimanali; lo Sheet di
  modifica consente più fasce nello stesso giorno (es. 09:00–13:00 e 14:30–19:30) con controllo
  sovrapposizioni. Le fasce sono salvate in `staff_schedules`.
- **Assenze e permessi**: elenco ordinato (prossime prima, poi passate) con creazione, modifica ed
  eliminazione; ogni assenza può essere di giornata intera oppure di ore parziali su una o più
  giornate. Le assenze sono salvate in `time_off` e vengono considerate dal controllo
  sovrapposizioni/servizi dell'agenda. Il motivo è facoltativo.
- **Ruoli**: `OWNER` e `ADMIN` possono modificare orari e assenze. I membri `STAFF` vedono in sola
  lettura gli orari e le assenze di tutti i colleghi, con il proprio profilo in primo piano ("Tu").
  Le policy RLS (`20270102150000_staff_management_rls.sql`) consentono scrittura solo a
  `OWNER`/`ADMIN` e lettura a tutti i membri del salone.
- **Nessun calcolo automatico di maturati/ferie**: il MVP registra solo le assenze inserite
  manualmente dall'admin; eventuali saldi contrattuali sono gestiti in altro software.

Dettagli e motivazioni in
[`docs/decisioni/2027-01-02-dipendenti.md`](decisioni/2027-01-02-dipendenti.md).

### Eliminazione logica (soft delete)

Tutti i dati con storico (`customers`, `services`, `salons`, `memberships`, `time_off`) non vengono
più cancellati fisicamente: le migration `20270102140000_soft_delete.sql` e
`20270102160000_time_off_soft_delete.sql` aggiungono `deleted_at` e le query/azioni applicative
filtrano `deleted_at IS NULL`. Gli helper RLS (`is_salon_member`, `has_salon_role`,
`can_manage_membership`) ignorano membership e saloni eliminati.

- Clienti e servizi eliminati spariscono dalle rispettive liste e non sono più selezionabili nei
  nuovi appuntamenti; gli appuntamenti storici restano collegati (snapshot in
  `appointment_services`, join su `customers`).
- Membership eliminate vengono anche disattivate (`is_active = false`) e possono essere riattivate
  dal pannello admin (l'upsert azzera `deleted_at`).
- `admin_delete_salon` esegue una disattivazione logica di salone, membership, servizi e clienti
  collegati; appuntamenti e storico restano nel database per audit/ripristino.
- Le assenze (`time_off`) eliminate dalla sezione Dipendenti vengono marcate con `deleted_at`:
  spariscono dall'elenco e non bloccano più la disponibilità, ma restano a DB.
- Gli appuntamenti non sono stati modificati: restano cancellabili solo dove previsto.

### Slug, fuso orario e contatti del salone

- Lo `slug` è stato rimosso dalla tabella `public.salons` (migration
  `20270102130000_remove_salon_slug.sql`): l'identificativo univoco del salone è l'`id` UUID.
- Il fuso orario è fisso `Europe/Rome` per tutti i saloni e non è modificabile dalla UI.
- I contatti del salone (`phone`, `email`) si gestiscono dal pannello di amministrazione.

### Super admin e pannello amministrazione

La pagina `/dashboard/admin` (voce di menu "Amministrazione") è visibile e utilizzabile solo dagli
utenti presenti nella tabella `public.super_admins` (confronto per email, case-insensitive, con
email confermata in Auth). Permette di:

- vedere tutti i saloni;
- creare e modificare un salone (nome, indirizzo, telefono, email);
- eliminare logicamente un salone e i suoi dati (clienti, servizi, membership) tramite `deleted_at`,
  conservando lo storico degli appuntamenti;
- assegnare/rimuovere utenti ai saloni con ruolo OWNER, ADMIN o STAFF dalla Sheet membri;
- consultare la descrizione dei ruoli dal popover "Info ruoli".

Di default la migration abilita `luca@test.com` e `luca@test.it`. Per cambiare gli amministratori
(es. per lasciare solo `luca@test.com`) eseguire la query sul DB interessato:

```sql
DELETE FROM public.super_admins WHERE email = 'luca@test.it'; -- rimuove
INSERT INTO public.super_admins (email) VALUES ('luca@test.com')
  ON CONFLICT (email) DO NOTHING;                             -- aggiunge
```

La migration va applicata sia in locale (`npx supabase migration up`) sia in remoto
(`npx supabase db push --remote --yes`).

### Produzione / Vercel

1. Su Vercel > Project > Settings > Environment Variables imposta:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://ypzadwdtenvpojbrytnv.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = (la publishable/anon key del progetto, vedi `.env.remote`)
2. Deploy. Nessuna altra variabile richiesta.
3. Su Supabase (progetto hosted) imposta Auth > URL Configuration:
   - Site URL = `https://<tuo-dominio-vercel>`
   - Redirect URLs = `https://<tuo-dominio-vercel>/**` (serve per il callback auth)

### Schema/migrazioni

- Schema versionato in `supabase/migrations/` (fonte di verità).
- Per verificare l'allineamento locale/remoto: `npx supabase migration list --remote`.
- Per applicare nuove migration al remote: `npx supabase db push --remote --yes` (da fare con attenzione).

### Nota sui documenti in `docs/cliente`

I quattro documenti in `docs/cliente/` sono le specifiche funzionali di riferimento del prodotto
(usano il nome storico **BarberDesk** e includono funzionalità future/roadmap). Lo stato reale
dell'implementazione è quello descritto in questo documento: in caso di scostamento (es. telefono
cliente facoltativo, multi-salone già attivo, categoria servizio non prevista) fa fede
l'applicazione.

### Nota importante

Prima di questo fix `.env.local` puntava al DB remoto: lo sviluppo locale scriveva sui dati "prod".
Ora `.env.local` punta al DB locale. Se vuoi lavorare contro il remoto, copia i valori da `.env.remote`
in `.env.local` (sconsigliato).

## Comandi di sviluppo

- `npm run dev` — sviluppo **locale** (usa `.env.local`, che punta al Supabase locale `http://127.0.0.1:54321`).
- `npm run col` — sviluppo contro **remoto** (legge `.env.remote` e avvia Next sovrascrivendo le env Supabase per quel processo). Utile per testare contro il DB hosted.

> `npm run col` non modifica `.env.local`: l'override vale solo per quel processo.

## Tema / branding

Il tema è centralizzato in `src/app/globals.css` (token CSS usati da Tailwind v4 e shadcn/ui):

- palette neutra nero/grigio scuro (nessuna tinta marrone di sfondo); il tema predefinito è `dark`
  (`src/components/theme-provider.tsx`) e resta commutabile chiaro/scuro dal toggle in sidebar;
- `--brand` / `--brand-foreground` e `--primary` / `--primary-foreground` — colori principali
  (accento oro mantenuto come colore di brand);
- `--radius` — arrotondamento globale;
- `--sidebar*` — colori della barra laterale (nero/grigio scuro);
- `.dark` — valori per la modalità scura;
- `--chart-*` — colori dei grafici.

I font sono caricati in `src/app/layout.tsx` tramite `next/font/google`: Plus Jakarta Sans
(`--font-sans`, usato anche per `--font-heading`) e Geist Mono (`--font-geist-mono`).
Per cambiare font basta sostituire i loader nel layout; i token sono in `src/app/globals.css`.

I colori dei blocchi appuntamento per operatore sono invece in `STAFF_COLORS`
(`src/lib/appointments/calendar.ts`). Locale, valuta e fuso orario di default sono in
`src/lib/config.ts` (`APP_LOCALE`, `APP_CURRENCY`, `DEFAULT_TIMEZONE`).

## Checklist pre-pubblicazione (Vercel)

- [x] Build di produzione: `npm run build` (verificare anche `npx tsc --noEmit` e `npm run lint`).
- [x] Env vars Vercel: solo `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (da `.env.remote`).
- [x] Supabase Auth: Site URL e Redirect URLs impostati sul dominio Vercel.
- [x] `.env.local` / `.env.remote` ignorati da git; solo `.env.example` versionato.
- [x] Migration allineate tra locale e remote (`npx supabase migration list --remote` + `npx supabase db push --remote --yes`).
- [x] Gestione clienti, servizi, salone, soft delete, multi-salone e pannello super admin implementati e documentati.
- [ ] Funzionalità ancora da completare (es. orari & assenze/dipendenti, onboarding): da valutare prima della pubblicazione "completa".
