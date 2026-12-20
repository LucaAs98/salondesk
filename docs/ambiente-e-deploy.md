## Ambienti e database (locale vs prod)

Il progetto usa **un solo set di variabili** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
Quale DB usa l'app dipende SOLO da questi valori.

| Ambiente | File/luogo | Punta a | Uso |
|---|---|---|---|
| Sviluppo locale | `.env.local` | Supabase **locale** (`http://127.0.0.1:54321`) | `npm run dev` (sicuro, non tocca dati reali) |
| Produzione (Vercel) | Environment Variables su Vercel | Supabase **hosted/prod** (`https://ypzadwdtenvpojbrytnv.supabase.co`) | deploy Vercel |
| Riferimento remoto | `.env.remote` (locale, NON committato) | Supabase **hosted/prod** | solo copia/incolla valori su Vercel |

> Nota: `.env.remote` contiene le chiavi del progetto remoto ed è ignorato da git. `.env.local` è ignorato da git.

### Sviluppo locale (consigliato)
Prerequisito: Docker Desktop avviato.

```bash
npx supabase start          # avvia Supabase locale
npx supabase db reset       # applica migration + seed (supabase/seed.sql)
npm run dev                 # avvia l'app su http://localhost:3000
```

La configurazione locale è in `supabase/config.jsonc`. La migration è in `supabase/migrations/`
(attualmente 1 sola: `20261216224917_initial_schema.sql`, allineata al remote).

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
- Remote già allineato (stessa migration). Per verificare: `npx supabase migration list --linked`.
- Per applicare nuove migration al remote: `npx supabase db push` (da fare con attenzione).

### Nota importante
Prima di questo fix `.env.local` puntava al DB remoto: lo sviluppo locale scriveva sui dati "prod".
Ora `.env.local` punta al DB locale. Se vuoi lavorare contro il remoto, copia i valori da `.env.remote`
in `.env.local` (sconsigliato).
## Comandi di sviluppo

- `npm run dev` — sviluppo **locale** (usa `.env.local`, che punta al Supabase locale `http://127.0.0.1:54321`).
- `npm run col` — sviluppo contro **remoto** (legge `.env.remote` e avvia Next sovrascrivendo le env Supabase per quel processo). Utile per testare contro il DB hosted.

> `npm run col` non modifica `.env.local`: l'override vale solo per quel processo.
