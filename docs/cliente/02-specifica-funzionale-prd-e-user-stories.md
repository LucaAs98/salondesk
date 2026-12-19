# SalonDesk — Specifica Funzionale (PRD) & User Stories

> **Documento per il cliente** | Base funzionale per lo sviluppo dei moduli  
> **Allineato allo schema dati attuale:** `salons`, `memberships`, `customers`, `services`, `appointments`, `appointment_services`, `staff_schedules`, `time_off`

---

## 1. Ruoli e Permessi nel Salone

Ogni utente autenticato appartiene a uno o più saloni tramite una *membership* con stato attivo/disattivo e uno dei tre ruoli previsti dal sistema:

| Ruolo | Profilo tipico | Permessi principali |
| :--- | :--- | :--- |
| **`OWNER`** (Proprietario) | Titolare del salone | Controllo completo: impostazioni ed eliminazione salone, gestione team (inclusi `ADMIN` e `OWNER`), catalogo servizi, clienti, agenda, orari e assenze di tutto il team. |
| **`ADMIN`** (Responsabile / Reception) | Store manager o receptionist | Gestione operativa completa: modifica dati salone, gestione collaboratori (`STAFF` e `ADMIN`), catalogo servizi, clienti, agenda, orari e assenze di tutto il team. |
| **`STAFF`** (Collaboratore) | Barbiere / Parrucchiere | Operatività quotidiana: consultazione dati del salone e servizi, gestione clienti e appuntamenti, gestione dei **propri** orari e delle **proprie** assenze. |

---

## 2. Moduli Funzionali e User Stories

### Modulo 1 — Autenticazione e Accesso
*Stato: già implementato nell'applicazione.*

- **US-1.1 (Registrazione)**: Come nuovo titolare, voglio registrarmi con nome, email e password così da avere un account personale sicuro su SalonDesk.
- **US-1.2 (Accesso)**: Come utente registrato, voglio accedere con email e password per entrare nella mia area riservata.
- **US-1.3 (Recupero password)**: Come utente che ha dimenticato la password, voglio ricevere un link via email per impostarne una nuova in autonomia.
- **US-1.4 (Protezione sessione e Logout)**: Come utente, voglio che le pagine private siano accessibili solo previa autenticazione e poter effettuare il logout in qualsiasi momento.

**Criteri di accettazione:**
- Validazione form lato client e server con messaggi chiari in italiano.
- Reindirizzamento automatico verso `/login` per utenti non autenticati e verso `/dashboard` per utenti già autenticati.

---

### Modulo 2 — Onboarding e Gestione Salone
*Base dati: `salons`, `memberships`.*

- **US-2.1 (Creazione primo salone)**: Come utente autenticato senza ancora un salone, voglio creare il mio salone inserendo nome, indirizzo, telefono, email e fuso orario (default `Europe/Rome`), diventando automaticamente `OWNER`.
- **US-2.2 (Modifica impostazioni salone)**: Come `OWNER` o `ADMIN`, voglio aggiornare i recapiti e i dati anagrafici del salone.
- **US-2.3 (Identificativo univoco)**: Come sistema, voglio associare al salone uno `slug` univoco così da supportare future funzioni dedicate (es. link pubblico del salone).

**Criteri di accettazione:**
- Alla creazione del salone, l'utente creatore riceve automaticamente una membership con ruolo `OWNER`.
- Solo `OWNER` e `ADMIN` possono modificare i dati del salone; solo `OWNER` può eliminarlo.

---

### Modulo 3 — Agenda e Appuntamenti
*Base dati: `appointments`, `appointment_services`.*

- **US-3.1 (Consultazione agenda)**: Come membro del salone, voglio visualizzare gli appuntamenti per giorno o settimana, filtrando per collaboratore e stato, per organizzare il lavoro in poltrona.
- **US-3.2 (Nuovo appuntamento multi-servizio)**: Come membro del salone, voglio creare un appuntamento scegliendo cliente, collaboratore assegnato, data/ora di inizio e uno o più servizi dal catalogo, calcolando automaticamente durata totale e orario di fine (`ends_at > starts_at`).
- **US-3.3 (Storicizzazione listino)**: Come titolare, voglio che ogni riga servizio salvata nell'appuntamento conservi nome, prezzo unitario e durata al momento della prenotazione, così che future modifiche al listino non alterino gli appuntamenti già registrati.
- **US-3.4 (Gestione ciclo di vita appuntamento)**: Come membro del salone, voglio aggiornare lo stato dell'appuntamento tra:
  - `SCHEDULED` (Programmato)
  - `CONFIRMED` (Confermato)
  - `COMPLETED` (Completato)
  - `CANCELLED` (Annullato)
  - `NO_SHOW` (Non presentato)
- **US-3.5 (Note operative)**: Come membro del salone, voglio aggiungere note all'appuntamento (es. richiesta specifica per l'evento, prodotto da preparare).

**Criteri di accettazione:**
- Un appuntamento appartiene sempre a un cliente e a un salone coerenti; l'eventuale collaboratore assegnato appartiene allo stesso salone.
- Non è possibile salvare un appuntamento con ora di fine precedente o uguale all'ora di inizio.
- In fase di creazione/modifica viene segnalata eventuale sovrapposizione con altri appuntamenti o con ferie/chiusure del collaboratore.

---

### Modulo 4 — Anagrafica Clienti
*Base dati: `customers`.*

- **US-4.1 (Lista e ricerca clienti)**: Come membro del salone, voglio cercare rapidamente un cliente per nome, cognome o numero di telefono.
- **US-4.2 (Creazione e modifica cliente)**: Come membro del salone, voglio registrare un nuovo cliente con nome (obbligatorio), cognome, telefono, email e note tecniche.
- **US-4.3 (Storico e preferenze)**: Come barbiere/parrucchiere, voglio aprire la scheda di un cliente e leggere subito le sue note (es. formula colore, tipo di sfumatura, sensibilità cutanea) e gli appuntamenti passati/futuri.

**Criteri di accettazione:**
- L'anagrafica clienti è isolata per salone.
- Non è possibile eliminare un cliente che ha appuntamenti collegati senza gestire prima gli appuntamenti (vincolo di integrità `ON DELETE RESTRICT`).

---

### Modulo 5 — Catalogo Servizi
*Base dati: `services`.*

- **US-5.1 (Consultazione listino)**: Come membro del salone, voglio vedere l'elenco dei servizi disponibili con durata in minuti e prezzo.
- **US-5.2 (Gestione servizi)**: Come `OWNER` o `ADMIN`, voglio creare, modificare o disattivare (`is_active = false`) un servizio specificando nome, descrizione, durata (> 0 minuti) e prezzo (≥ 0).
- **US-5.3 (Disattivazione sicura)**: Come `OWNER` o `ADMIN`, voglio poter disattivare un servizio non più offerto senza perdere lo storico degli appuntamenti passati in cui era stato usato.

**Criteri di accettazione:**
- Solo `OWNER` e `ADMIN` possono creare, modificare o eliminare servizi; lo `STAFF` ha accesso in sola lettura.

---

### Modulo 6 — Collaboratori, Orari Settimanali e Assenze
*Base dati: `memberships`, `staff_schedules`, `time_off`.*

- **US-6.1 (Gestione collaboratori)**: Come `OWNER` o `ADMIN`, voglio visualizzare il team del salone, attivare/disattivare un collaboratore e gestirne il ruolo (`ADMIN` o `STAFF`; la promozione/gestione di `OWNER` è riservata a `OWNER`).
- **US-6.2 (Orari settimanali)**: Come `OWNER`/`ADMIN` (per tutto il team) o `STAFF` (per il proprio profilo), voglio impostare le fasce orarie lavorative per ciascun giorno della settimana (`0 = Domenica` ... `6 = Sabato`), anche spezzate (es. mattina `09:00–13:00` e pomeriggio `14:30–19:30`).
- **US-6.3 (Assenze, permessi e ferie)**: Come `OWNER`/`ADMIN` (per tutto il team) o `STAFF` (per il proprio profilo), voglio registrare periodi di assenza (`starts_at`, `ends_at`, motivo) per bloccare la disponibilità in agenda.

**Criteri di accettazione:**
- Gli orari rispettano i vincoli di validità (`start_minute` tra 0 e 1439, `end_minute` tra 1 e 1440, `end_minute > start_minute`).
- Le assenze hanno sempre data/ora di fine successiva a quella di inizio (`ends_at > starts_at`).
- I permessi di modifica rispettano `can_manage_membership`: `OWNER`/`ADMIN` per tutto il team, `STAFF` solo per la propria membership.
