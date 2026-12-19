# SalonDesk — Manuale Utente e Guida Rapida

> **Documento per il cliente** | Guida operativa per Titolare (`OWNER`), Responsabile (`ADMIN`) e Collaboratori (`STAFF`)

---

## 1. Primo accesso al gestionale

### 1.1 Registrazione di un nuovo account
1. Apri l'indirizzo dell'applicazione SalonDesk dal browser (PC, tablet o smartphone).
2. Nella schermata di accesso, clicca su **Registrati** (percorso `/register`).
3. Inserisci:
   - **Nome e cognome**
   - **Email** professionale o personale
   - **Password** (almeno 8 caratteri) e **Conferma password**
4. Clicca su **Crea account**.
5. Se è attiva la verifica email, apri la tua casella di posta e clicca sul link di conferma ricevuto per attivare l'account.

### 1.2 Accesso (Login) e Uscita (Logout)
- **Accesso**: vai su `/login`, inserisci email e password e clicca su **Accedi**. Verrai portato automaticamente alla tua **Dashboard** (`/dashboard`).
- **Uscita**: clicca sul pulsante **Esci** nella barra superiore destra della dashboard per chiudere in sicurezza la sessione.

### 1.3 Recupero password dimenticata
1. Dalla schermata `/login`, clicca su **Password dimenticata?** (`/forgot-password`).
2. Inserisci l'indirizzo email del tuo account e clicca su **Invia link di recupero**.
3. Apri l'email ricevuta e clicca sul link: verrai indirizzato alla pagina di impostazione nuova password (`/reset-password`).
4. Inserisci e conferma la nuova password (almeno 8 caratteri) e clicca su **Aggiorna password**.

---

## 2. Guida rapida per il Titolare (`OWNER`) e Responsabile (`ADMIN`)

> Questa sezione descrive i flussi operativi completi previsti dalla soluzione finale per avviare e gestire il salone giorno per giorno.

### 2.1 Configurazione iniziale del salone (al primo avvio)
1. **Crea il salone**: inserisci nome commerciale, indirizzo, telefono, email e fuso orario (predefinito `Europe/Rome`).
2. **Imposta il catalogo servizi**: aggiungi i trattamenti offerti (es. *Taglio Uomo Classico — 30 min — €25*, *Colore — 60 min — €55*). Verifica che durate e prezzi siano corretti.
3. **Configura il team e gli orari**:
   - Assicurati che ogni collaboratore abbia il proprio ruolo (`ADMIN` per chi gestisce agenda/listino/team, `STAFF` per chi opera in poltrona).
   - Imposta per ciascun collaboratore i giorni di apertura e le fasce orarie (es. mattina e pomeriggio).
4. **Carica i clienti abituali**: inserisci nome, cognome, telefono, email e le note tecniche principali (preferenze di taglio, formule colore, allergie).

### 2.2 Gestione quotidiana consigliata
- **Mattina (apertura)**: controlla l'agenda del giorno, verifica gli appuntamenti in stato `SCHEDULED` (Programmato) e passa a `CONFIRMED` (Confermato) quelli confermati dal cliente.
- **Durante la giornata**:
  - Per un nuovo cliente telefonico o walk-in, aggiungi prima la scheda in **Clienti** (basta anche solo il nome e il telefono) e poi crea l'appuntamento.
  - Se un cliente richiede più trattamenti nella stessa seduta (es. *Taglio* + *Trattamento Cute*), seleziona entrambi i servizi nell'appuntamento: durata e importo verranno sommati automaticamente.
- **A fine servizio**: segna l'appuntamento come `COMPLETED` (Completato). Se il cliente ha disdetto in anticipo usa `CANCELLED` (Annullato); se non si è presentato usa `NO_SHOW` (Assente), utile per tenere traccia dell'affidabilità.
- **Pianificazione ferie e permessi**: registra in anticipo le assenze in **Assenze / Ferie** indicando inizio, fine e motivo, così l'agenda segnali la non disponibilità del collaboratore.

---

## 3. Guida rapida per lo Staff (`STAFF`)

1. **Accedi** con le tue credenziali personali.
2. **Consulta la tua agenda**: verifica gli appuntamenti assegnati a te per la giornata, gli orari e gli eventuali servizi multipli previsti.
3. **Controlla le note cliente**: prima di iniziare il servizio, apri la scheda del cliente per verificare preferenze storiche o note tecniche lasciate nelle visite precedenti.
4. **Aggiorna lo stato degli appuntamenti**: al termine del trattamento, aggiorna lo stato in `COMPLETED` (o `NO_SHOW` / `CANCELLED` se necessario) e aggiungi eventuali note utili per la visita successiva.
5. **Gestisci i tuoi orari e permessi**: puoi aggiornare la tua disponibilità settimanale o inserire una richiesta/segnalazione di assenza personale direttamente sul tuo profilo.

---

## 4. Buone pratiche e sicurezza

- **Account personali**: ogni collaboratore deve accedere con la propria email e password; evita di condividere le credenziali del titolare (`OWNER`).
- **Disattivazione invece di eliminazione**: se un servizio esce dal listino o un collaboratore lascia il salone, disattivalo (`is_active = false`) invece di eliminarlo, così da preservare tutto lo storico degli appuntamenti passati.
- **Dispositivi condivisi**: se usi SalonDesk da un tablet o PC in reception condiviso tra più persone, usa il pulsante **Esci** a fine turno.
