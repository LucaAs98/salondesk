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
(ultima: `20270102130000_remove_salon_slug.sql`).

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
  **Salone Gabry** e **Salone Luca 2** con 15 clienti sardi ciascuno (dati inseriti manualmente,
  non rigenerati dal seed). Un `npx supabase db reset` locale elimina questi saloni e ripristina
  solo il salone demo del seed.

### Stato delle funzionalità

| Area                 | Stato        | Note                                                                                |
| -------------------- | ------------ | ----------------------------------------------------------------------------------- |
| Autenticazione       | Implementata | Login, registrazione, recupero password e callback Auth.                            |
| Dashboard            | Implementata | Riepilogo e collegamenti rapidi.                                                    |
| Agenda               | Implementata | Appuntamenti per operatore, creazione/modifica, stati e controllo sovrapposizioni.  |
| Clienti              | Implementata | `/dashboard/customers`: ricerca, ordinamento, CRUD completo sul salone attivo.      |
| Servizi              | Implementata | `/dashboard/services`: listino con ricerca, ordinamento e CRUD; storico preservato. |
| Multi-salone         | Implementata | Selezione salone nella sidebar, salvata nel cookie `salondesk_active_salon`.        |
| Amministrazione      | Implementata | `/dashboard/admin` solo per super admin: saloni, contatti, membri e ruoli.          |
| Orari & Assenze      | Da fare      | Voce di menu presente ma disabilitata (`ready: false`).                             |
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
- eliminazione con Dialog di conferma. Se il cliente ha appuntamenti associati la cancellazione
  viene bloccata dalla FK `appointments_customer_same_salon` (`ON DELETE RESTRICT`) e l'utente vede
  un messaggio chiaro.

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
- **Eliminazione**: consentita solo se il servizio non è mai stato usato in un appuntamento. In caso
  contrario la FK `ON DELETE RESTRICT` blocca l'operazione e la UI invita a disattivarlo.

Dettagli e motivazioni sono nel record di decisione
[`docs/decisioni/2027-01-02-gestione-servizi.md`](decisioni/2027-01-02-gestione-servizi.md).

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
- eliminare un salone e tutti i suoi dati (clienti, servizi, appuntamenti, membership, ecc.);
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

- `--brand` / `--brand-foreground` e `--primary` / `--primary-foreground` — colori principali;
- `--radius` — arrotondamento globale;
- `--sidebar*` — colori della barra laterale;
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
- [x] Gestione clienti, servizi, multi-salone e pannello super admin implementati e documentati.
- [ ] Funzionalità ancora da completare (es. orari & assenze, onboarding): da valutare prima della pubblicazione "completa".
