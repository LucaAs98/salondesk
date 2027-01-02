# SalonDesk

Gestionale web multi-salone per saloni di parrucchieri e barber shop: agenda appuntamenti, anagrafica clienti, gestione servizi, personale e amministrazione dei saloni.

## Funzionalità implementate

- **Autenticazione** con Supabase Auth (login, registrazione, recupero/password).
- **Dashboard** con riepilogo e collegamenti rapidi.
- **Agenda** appuntamenti per operatore, con creazione/modifica, stati e gestione conflitti.
- **Clienti** (`/dashboard/customers`): elenco del salone attivo con ricerca, ordinamento per colonna, creazione, modifica ed eliminazione logica con conferma.
- **Servizi** (`/dashboard/services`): listino del salone con ricerca, ordinamento, creazione, modifica, disattivazione ed eliminazione logica, preservando lo storico delle prenotazioni.
- **Salone** (`/dashboard/salon`, solo `OWNER`/`ADMIN`): modifica di nome, indirizzo, telefono ed email del salone attivo.
- **Dipendenti** (`/dashboard/staff`): orari settimanali a fasce multiple e assenze/permessi (giornata intera o ore parziali). I dipendenti vengono aggiunti dal super admin; `OWNER`/`ADMIN` gestiscono orari e assenze, `STAFF` consulta in sola lettura tutti i colleghi con il proprio profilo in primo piano.
- **Multi-salone**: un utente può appartenere a più saloni con ruoli diversi; il salone attivo si seleziona dalla sidebar e viene salvato nel cookie `salondesk_active_salon`.
- **Amministrazione** (`/dashboard/admin`, solo super admin): gestione saloni, contatti del salone (telefono/email), creazione, modifica ed eliminazione logica di saloni, membri e ruoli `OWNER`/`ADMIN`/`STAFF`.
- **Soft delete**: clienti, servizi, saloni e membership eliminati vengono marcati con `deleted_at` e nascosti dalle liste operative, senza perdere lo storico degli appuntamenti.
- **Tema**: palette nero/grigio scuro predefinita (con accento oro), commutabile chiaro/scuro dalla sidebar.
- **Fuso orario** `Europe/Rome` per tutti i saloni (fisso, non mostrato nelle impostazioni); l'identificativo del salone è l'UUID (nessuno slug).

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components/PPR)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (base-ui)
- [Supabase](https://supabase.com) (Postgres, Auth, RLS)

## Avvio locale

Prerequisiti: Node.js, Docker Desktop e Supabase CLI (installata tra le devDependencies).

```bash
npx supabase start      # avvia Supabase locale (http://127.0.0.1:54321)
npx supabase db reset   # applica migration + seed demo
npm run dev             # app su http://localhost:3000
```

La configurazione locale usa `.env.local`, che punta al database Supabase locale.
Per lavorare contro il progetto remoto senza modificare `.env.local` si può usare `npm run col` (legge `.env.remote`).

## Script

| Comando                | Descrizione                        |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Sviluppo locale                    |
| `npm run col`          | Sviluppo contro il Supabase remoto |
| `npm run build`        | Build di produzione                |
| `npm run lint`         | Lint ESLint                        |
| `npm run format`       | Formattazione Prettier             |
| `npm run format:check` | Verifica formattazione             |
| `npm run seed`         | Replica il seed demo sul DB locale |

## Struttura

- `src/app` — pagine e layout Next.js (dashboard, auth, admin).
- `src/components` — componenti UI e feature (agenda, clienti, dashboard, admin).
- `src/lib` — query, Server Actions, validazioni, tipi e contesto salone.
- `supabase/migrations` — schema versionato (fonte di verità).
- `supabase/seed.sql` — dati demo per il salone di esempio.
- `docs/` — documentazione operativa e specifiche funzionali.

## Documentazione

- [Ambienti, deploy e stato implementazione](docs/ambiente-e-deploy.md)
- [Decisione: gestione servizi](docs/decisioni/2027-01-02-gestione-servizi.md)
- [Decisione: soft delete](docs/decisioni/2027-01-02-soft-delete.md)
- [Decisione: dipendenti, orari e assenze](docs/decisioni/2027-01-02-dipendenti.md)
- [Analisi funzionale](docs/cliente/1.%20analisi-funzionale.md)
- [Roadmap di sviluppo](docs/cliente/2.%20roadmap-di-sviluppo.md)
- [Specifiche dei processi](docs/cliente/3.%20specifiche-dei-processi.md)
- [Regole di business](docs/cliente/4.%20regole-di-business.md)
