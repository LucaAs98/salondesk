# SalonDesk — Product Overview, Vision & Scope

> **Documento per il cliente** | Base di riferimento per la soluzione finale  
> **Prodotto:** SalonDesk — Gestionale SaaS per Barbieri e Parrucchieri

---

## 1. Cos'è SalonDesk

**SalonDesk** è una piattaforma web SaaS progettata specificamente per **barber shop, parrucchieri e saloni di bellezza**. Nasce per sostituire agende cartacee, fogli sparsi e chat disordinate con un unico spazio di lavoro digitale, veloce da usare sia da computer in reception sia da smartphone in poltrona.

L'architettura è **multi-salone (multi-tenant)** e basata su ruoli: ogni salone opera in un ambiente isolato e sicuro, in cui titolare e collaboratori accedono con il proprio account personale vedendo esclusivamente i dati del proprio salone e operando secondo i permessi assegnati.

---

## 2. Visione e obiettivi del gestionale

### Visione
Offrire ai saloni indipendenti e ai team strutturati uno strumento moderno, essenziale e affidabile che riduca il lavoro amministrativo quotidiano e migliori l'esperienza del cliente finale.

### Obiettivi principali
1. **Centralizzare l'agenda**: avere sempre sotto controllo appuntamenti, durata dei trattamenti, poltrone/collaboratori occupati e stati di avanzamento.
2. **Valorizzare la relazione con il cliente**: conservare in modo ordinato anagrafica, preferenze di taglio/colore, allergie o note tecniche e storico delle visite.
3. **Standardizzare servizi, tempi e listini**: definire con precisione durata e prezzo di ogni trattamento, mantenendo lo storico corretto negli appuntamenti anche se il listino cambia nel tempo.
4. **Coordinare il team**: gestire turni settimanali, fasce orarie, permessi e ferie dei collaboratori evitando sovrapposizioni.
5. **Garantire sicurezza e continuità**: accesso protetto, dati isolati per salone a livello di database (Row Level Security) e disponibilità da qualsiasi dispositivo tramite browser.

---

## 3. Target di riferimento

- **Barber Shop (1–5 poltrone)**: attività focalizzate su taglio uomo, barba, rasatura tradizionale e servizi rapidi ad alta rotazione.
- **Saloni di Parrucchiere (unisex o donna)**: attività con trattamenti a durata variabile (taglio, piega, colore, balayage, trattamenti cute) e combinazioni di più servizi nello stesso appuntamento.
- **Saloni con più collaboratori**: realtà che necessitano di distinguere tra titolare (`OWNER`), responsabili/receptionist (`ADMIN`) e operatori in poltrona (`STAFF`).

---

## 4. Perimetro della versione MVP vs Sviluppi futuri

Per garantire un rilascio rapido, affidabile e aderente ai bisogni reali del salone, il progetto è suddiviso in **Versione MVP (Core Gestionale)** e **Evoluzioni Future**.

### 4.1 Perimetro MVP (Core Gestionale)

| Area | Funzionalità incluse nell'MVP | Stato attuale nel repository |
| :--- | :--- | :--- |
| **Accesso & Sicurezza** | Registrazione, login, logout, recupero e reimpostazione password, protezione rotte lato server | **Implementato** |
| **Onboarding Salone** | Creazione del salone (nome, contatti, indirizzo, fuso orario) e associazione automatica del titolare (`OWNER`) | Previsto su schema già pronto |
| **Dashboard Operativa** | Riepilogo giornata, appuntamenti imminenti, stato postazioni e accesso rapido alle sezioni | Provvisoria (da completare) |
| **Agenda Appuntamenti** | Vista giornaliera/settimanale per collaboratore, creazione/modifica appuntamenti multi-servizio, gestione stati (`SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`) | Previsto su schema già pronto |
| **Anagrafica Clienti** | Elenco ricercabile, scheda cliente con contatti e note tecniche/preferenze | Previsto su schema già pronto |
| **Catalogo Servizi** | Gestione listino servizi con descrizione, durata in minuti, prezzo e attivazione/disattivazione | Previsto su schema già pronto |
| **Team, Orari & Assenze** | Gestione collaboratori (`OWNER`, `ADMIN`, `STAFF`), orari settimanali ricorrenti e periodi di ferie/permessi | Previsto su schema già pronto |

### 4.2 Fuori perimetro MVP (Sviluppi futuri)

Le seguenti funzionalità non rientrano nella prima consegna operativa e potranno essere pianificate nelle fasi successive:
- **Booking online pubblico** per prenotazioni autonome dei clienti tramite link/pagina dedicata del salone.
- **Notifiche automatiche** di conferma e promemoria appuntamento via WhatsApp, SMS o Email.
- **Gestione cassa, pagamenti e fatturazione** (incassi POS/contanti, ricevute, pacchetti prepagati/abbonamenti).
- **Magazzino e vendita prodotti** (inventario retail, scarico automatico).
- **Reportistica avanzata e KPI** (fatturato per collaboratore, tasso di no-show, fidelizzazione, fasce orarie più richieste).
- **Gestione multi-sede avanzata** per gruppi con più saloni sotto un'unica dashboard consolidata.

---

## 5. Criteri di successo dell'MVP

- Un titolare può registrarsi, configurare il proprio salone, inserire servizi e orari ed essere operativo in meno di 10 minuti.
- Un appuntamento con uno o più servizi viene registrato e aggiornato in pochi clic senza conflitti di orario rispetto a turni e assenze.
- Ogni collaboratore vede solo i dati del salone a cui appartiene e può eseguire solo le azioni previste dal proprio ruolo.
