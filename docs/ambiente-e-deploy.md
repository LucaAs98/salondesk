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
3 operatori con nomi realistici, orari settimanali, assenze e un calendario fitto (~350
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

### Super admin e pannello amministrazione

La pagina `/dashboard/admin` (voce di menu "Amministrazione") è visibile e utilizzabile solo dagli
utenti presenti nella tabella `public.super_admins` (confronto per email, case-insensitive, con
email confermata in Auth). Permette di:

- vedere tutti i saloni;
- creare un nuovo salone;
- eliminare un salone e tutti i suoi dati (clienti, servizi, appuntamenti, membership, ecc.);
- assegnare/rimuovere utenti ai saloni con ruolo OWNER, ADMIN o STAFF.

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
- [ ] Funzionalità ancora fuori dall'MVP demo (es. gestione servizi/clienti, multi-salone, onboarding): da valutare prima della pubblicazione "completa".
