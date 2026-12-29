# BarberDesk – Analisi funzionale

**Versione:** 2.0  
**Stato:** Documento funzionale in revisione  
**Progetto:** Gestionale per barber shop

---

## 1. Visione del progetto

BarberDesk è un gestionale web pensato per semplificare l'organizzazione e la gestione quotidiana di un barber shop.

Il sistema nasce per supportare un'attività inizialmente gestita da un solo barbiere, che lavora autonomamente e riceve appuntamenti principalmente tramite WhatsApp.

Il progetto dovrà poter accompagnare la crescita dell'attività: da un professionista indipendente a un barber shop strutturato con più collaboratori.

L'obiettivo è realizzare uno strumento semplice e intuitivo che permetta di centralizzare:

- Gestione degli appuntamenti.
- Anagrafica e storico dei clienti.
- Gestione dei servizi offerti.
- Gestione dei collaboratori e dei relativi orari.
- Catalogo dei prodotti destinati alla vendita e relative giacenze.
- Consultazione di statistiche e indicatori dell'attività.

Il gestionale dovrà essere utile anche a chi non ha particolare esperienza nell'utilizzo di software gestionali.

## 2. Obiettivi

Gli obiettivi principali sono:

1. Sostituire la gestione informale degli appuntamenti tramite WhatsApp con un'agenda centralizzata.
2. Avere un archivio unico dei clienti e delle relative informazioni.
3. Conoscere lo storico delle visite e dei servizi effettuati da ciascun cliente.
4. Gestire in maniera ordinata i servizi, i prezzi e le durate.
5. Organizzare il lavoro del titolare e dei collaboratori.
6. Tenere sotto controllo i prodotti disponibili per la vendita.
7. Consultare indicatori utili per comprendere l'andamento dell'attività.

BarberDesk non deve necessariamente automatizzare ogni aspetto del lavoro: nella prima versione deve soprattutto rendere più semplice e ordinata la gestione quotidiana.

## 3. Utenti e ruoli

### 3.1 Owner

L'owner è il proprietario dell'attività.

È importante considerare che non svolge esclusivamente un ruolo imprenditoriale o amministrativo: è anche un barbiere che lavora quotidianamente nel salone e gestisce i propri appuntamenti.

Di conseguenza, nell'utilizzo operativo del gestionale, l'owner deve essere trattato come un normale collaboratore.

Deve poter:

- Visualizzare la propria agenda.
- Gestire i propri appuntamenti.
- Consultare i propri orari e la propria disponibilità.
- Accedere alle informazioni dei clienti.
- Utilizzare le funzionalità operative del gestionale.

In aggiunta, dispone delle funzionalità amministrative per gestire l'attività:

- Gestione dei collaboratori.
- Gestione dei servizi e dei prodotti.
- Consultazione delle statistiche complessive.
- Consultazione degli indicatori economici.
- Gestione delle impostazioni dell'attività.

### 3.2 Collaboratore

Il collaboratore è un operatore che lavora all'interno del barber shop.

Può:

- Consultare la propria agenda.
- Visualizzare gli appuntamenti assegnati.
- Gestire gli appuntamenti secondo i permessi assegnati.
- Consultare e gestire le informazioni dei clienti secondo i permessi assegnati.
- Visualizzare i servizi disponibili.

Ogni collaboratore deve avere una propria disponibilità lavorativa, indipendente da quella degli altri operatori.

### 3.3 Crescita dell'attività

Il sistema deve supportare almeno il seguente scenario:

- Un owner.
- Due collaboratori.
- Tre operatori complessivi.

L'owner deve essere conteggiato tra gli operatori quando si gestiscono disponibilità, appuntamenti e statistiche.

---

## 4. Dashboard

La dashboard è la schermata principale del gestionale.

Deve fornire una panoramica immediata della situazione del barber shop e delle attività della giornata.

### 4.1 Riepilogo giornaliero

La dashboard deve mostrare:

- Data corrente.
- Numero di appuntamenti della giornata.
- Numero di appuntamenti completati.
- Numero di appuntamenti ancora da svolgere.
- Prossimi appuntamenti.
- Eventuali appuntamenti annullati o contrassegnati come no-show.

### 4.2 Prossimi appuntamenti

Deve essere presente una sezione dedicata ai prossimi clienti.

Per ogni appuntamento devono essere visibili:

- Orario.
- Nome e cognome del cliente.
- Servizio prenotato.
- Operatore assegnato.
- Stato dell'appuntamento.

Se l'utente è un collaboratore, la dashboard deve dare priorità ai suoi appuntamenti.

L'owner, oltre alla propria agenda, deve poter consultare la situazione complessiva del salone.

### 4.3 Indicatori economici

La dashboard deve mostrare indicatori calcolati automaticamente a partire dalle prenotazioni.

Non deve essere prevista alcuna gestione dei pagamenti o della cassa.

Gli indicatori previsti sono:

**Incasso previsto mensile**

Somma dei prezzi delle prenotazioni appartenenti al mese corrente, escludendo quelle annullate e quelle contrassegnate come no-show.

Gli appuntamenti completati rimangono inclusi nel calcolo.

**Incasso potenziale giornaliero**

Somma dei prezzi di tutti gli appuntamenti previsti nella giornata, escludendo quelli annullati e quelli contrassegnati come no-show.

**Valore dei servizi completati mensile**

Somma dei prezzi degli appuntamenti completati nel mese corrente, fino alla data odierna.

Questi indicatori rappresentano valori derivati dall'attività registrata nel gestionale e non devono essere presentati come una contabilità degli incassi effettivamente ricevuti.

### 4.4 Accesso rapido

La dashboard deve permettere di raggiungere rapidamente le operazioni più comuni:

- Nuovo appuntamento.
- Nuovo cliente.
- Consultazione agenda.
- Consultazione clienti.

---

## 5. Agenda e appuntamenti

L'agenda è una delle funzionalità centrali di BarberDesk.

Deve consentire al titolare e ai collaboratori di organizzare il lavoro quotidiano.

### 5.1 Visualizzazione dell'agenda

L'agenda deve prevedere almeno:

- Visualizzazione giornaliera.
- Visualizzazione settimanale.

La visualizzazione deve consentire di individuare facilmente gli appuntamenti, gli orari liberi e gli eventuali conflitti.

Quando sono presenti più operatori, deve essere possibile distinguere gli appuntamenti di ciascun collaboratore.

### 5.2 Inserimento degli appuntamenti

Nell'MVP gli appuntamenti vengono inseriti manualmente dal titolare o dagli utenti autorizzati.

Il flusso tipico è il seguente:

1. Il cliente contatta il barbiere tramite WhatsApp o altro canale.
2. Il titolare concorda giorno, orario e servizio.
3. Il titolare inserisce l'appuntamento in BarberDesk.
4. Il sistema associa l'appuntamento al cliente, al servizio e all'operatore.
5. L'appuntamento viene visualizzato nell'agenda.

Il sistema non deve richiedere al cliente di utilizzare un portale esterno per prenotare.

### 5.3 Dati dell'appuntamento

Ogni appuntamento deve contenere:

- Cliente.
- Data.
- Ora di inizio.
- Ora di fine, calcolata in base alla durata del servizio.
- Uno o più servizi prenotati.
- Operatore assegnato.
- Prezzo previsto.
- Stato dell'appuntamento.
- Eventuali note.

Il prezzo deve essere registrato nell'appuntamento al momento della prenotazione, in modo da mantenere lo storico del valore concordato anche se il listino viene modificato successivamente.

### 5.4 Stati dell'appuntamento

Ogni appuntamento deve poter assumere uno dei seguenti stati:

| Stato | Descrizione |
|---|---|
| Prenotato | Appuntamento inserito e ancora da svolgere. |
| Completato | Il servizio è stato effettivamente svolto. |
| Annullato | Appuntamento annullato. |
| No-show | Il cliente non si è presentato. |

Gli appuntamenti completati, annullati e no-show devono rimanere nello storico.

### 5.5 Modifica e annullamento

Gli utenti autorizzati devono poter:

- Modificare data e orario.
- Cambiare il servizio prenotato.
- Cambiare operatore.
- Modificare le note.
- Annullare un appuntamento.
- Contrassegnare un appuntamento come completato.
- Contrassegnare un appuntamento come no-show.

Le modifiche devono aggiornare automaticamente l'agenda e gli indicatori collegati.

### 5.6 Controllo delle disponibilità

Il sistema deve impedire o segnalare:

- Sovrapposizioni di appuntamenti per lo stesso operatore.
- Prenotazioni al di fuori dell'orario lavorativo.
- Prenotazioni durante pause o periodi di indisponibilità.
- Prenotazioni durante chiusure e festività.

---

## 6. Clienti

La sezione clienti deve contenere l'archivio centralizzato delle persone che frequentano il barber shop.

L'obiettivo è evitare di dover ricostruire manualmente lo storico dei clienti e permettere al titolare di avere sempre a disposizione le informazioni necessarie.

### 6.1 Anagrafica cliente

Per la creazione di un cliente sono previsti i seguenti campi:

| Campo | Obbligatorietà |
|---|---|
| Nome | Obbligatorio |
| Cognome | Obbligatorio |
| Numero di telefono | Obbligatorio |
| Email | Facoltativo |
| Note | Facoltativo |

Il numero di telefono deve essere utilizzato come informazione di contatto principale.

### 6.2 Informazioni generate automaticamente

Tutte le informazioni derivabili dalle attività effettuate nel gestionale devono essere calcolate automaticamente.

Non devono essere richieste manualmente durante la creazione del cliente.

Esempi:

- Data della prima visita.
- Data dell'ultima visita.
- Numero totale di appuntamenti.
- Numero di appuntamenti completati.
- Numero di appuntamenti annullati.
- Numero di no-show.
- Servizi effettuati.
- Operatori che hanno seguito il cliente.
- Storico degli appuntamenti.
- Valore complessivo dei servizi completati.

Questi dati devono aggiornarsi automaticamente quando vengono inseriti o modificati appuntamenti.

### 6.3 Scheda cliente

Ogni cliente deve avere una propria scheda contenente:

**Informazioni personali**
- Nome.
- Cognome.
- Telefono.
- Email.
- Note.

**Riepilogo attività**
- Prima visita.
- Ultima visita.
- Numero di appuntamenti.
- Numero di servizi completati.

**Storico**
- Data e orario degli appuntamenti.
- Servizi prenotati.
- Operatore.
- Prezzo.
- Stato dell'appuntamento.

### 6.4 Ricerca clienti

Deve essere possibile cercare un cliente attraverso:

- Nome.
- Cognome.
- Numero di telefono.

Il sistema deve inoltre evitare, per quanto possibile, la creazione accidentale di clienti duplicati.

### 6.5 Modifica ed eliminazione

Gli utenti autorizzati devono poter modificare i dati anagrafici e le note.

La gestione dell'eliminazione dovrà tenere conto degli appuntamenti storici collegati al cliente, evitando di compromettere la consultazione dello storico.

---

## 7. Servizi

La sezione servizi permette di gestire il listino delle prestazioni offerte dal barber shop.

### 7.1 Catalogo servizi

Per ogni servizio devono essere previsti:

- Nome.
- Descrizione facoltativa.
- Categoria.
- Prezzo.
- Durata prevista.
- Stato attivo/non attivo.

Esempi di categorie:

- Capelli.
- Barba.
- Capelli e barba.
- Trattamenti.

### 7.2 Gestione del listino

L'owner deve poter:

- Creare un servizio.
- Modificare un servizio.
- Modificare prezzo e durata.
- Attivare o disattivare un servizio.

Un servizio non più offerto non dovrebbe essere eliminato se già utilizzato in appuntamenti precedenti.

### 7.3 Servizi multipli

Un appuntamento può comprendere più servizi.

Ad esempio:

- Taglio capelli.
- Regolazione barba.

Il sistema deve calcolare automaticamente la durata complessiva e il prezzo totale previsto.

---

## 8. Collaboratori e personale

Questa sezione permette di gestire le persone che lavorano nel barber shop.

L'owner è incluso tra gli operatori e deve avere una propria scheda operativa.

### 8.1 Anagrafica collaboratore

Per ogni operatore devono essere gestite le informazioni necessarie alla sua identificazione e organizzazione.

Tra queste:

- Nome e cognome.
- Recapiti.
- Ruolo.
- Stato attivo/non attivo.

### 8.2 Gestione degli operatori

L'owner deve poter:

- Aggiungere collaboratori.
- Modificare i dati dei collaboratori.
- Attivare o disattivare un collaboratore.
- Gestire le relative disponibilità.
- Consultare gli appuntamenti assegnati.

### 8.3 Owner come operatore

L'owner deve essere presente nell'elenco degli operatori, proprio come gli altri collaboratori.

Deve poter essere selezionato durante la creazione di un appuntamento e deve avere una propria agenda e una propria disponibilità.

La sua presenza non deve essere gestita attraverso un'agenda separata o un meccanismo diverso da quello degli altri operatori.

---

## 9. Orari e disponibilità

Il sistema deve consentire di definire quando ogni operatore è disponibile a ricevere appuntamenti.

Questa funzionalità è fondamentale per evitare sovrapposizioni e prenotazioni in orari non lavorativi.

### 9.1 Orari settimanali

Per ogni operatore devono poter essere configurati:

- Giorni lavorativi.
- Orario di inizio.
- Orario di fine.
- Eventuali pause.
- Giorni non lavorativi.

Ogni operatore deve poter avere orari differenti.

L'owner deve essere gestito esattamente come gli altri collaboratori.

### 9.2 Festività, ferie e chiusure

Deve essere presente una funzionalità denominata, ad esempio, **Aggiungi festività / ferie / chiusura**.

Questa funzione deve permettere di inserire periodi nei quali non è possibile prenotare appuntamenti.

Le tipologie previste sono:

- Festività.
- Ferie.
- Chiusura straordinaria.

La chiusura può riguardare:

- L'intero barber shop.
- Un singolo operatore.

Deve essere possibile specificare una data o un intervallo di date.

Il sistema deve tenere conto automaticamente di queste indisponibilità durante la creazione degli appuntamenti.

---

## 10. Prodotti e inventario

BarberDesk deve permettere di gestire i prodotti che il barber shop mette in vendita ai propri clienti.

È importante distinguere i prodotti vendibili dagli strumenti e dai materiali utilizzati per svolgere il lavoro quotidiano.

### 10.1 Prodotti destinati alla vendita

Questa sezione contiene esclusivamente i prodotti che possono essere acquistati dai clienti.

Esempi:

- Cere per capelli.
- Gel.
- Shampoo.
- Oli per barba.
- Balsami.
- Prodotti per lo styling.

Per ogni prodotto devono essere previsti:

- Nome.
- Descrizione facoltativa.
- Categoria.
- Prezzo di vendita.
- Quantità disponibile.
- Stato attivo/non attivo.

### 10.2 Inventario dei prodotti vendibili

Il sistema deve consentire di conoscere la quantità disponibile di ogni prodotto.

Devono essere previste operazioni per:

- Inserire nuovi prodotti.
- Modificare le informazioni.
- Registrare nuovi carichi.
- Registrare le vendite.
- Aggiornare automaticamente le giacenze.
- Consultare la quantità disponibile.

La vendita di un prodotto deve comportare la diminuzione della relativa giacenza.

Non è necessario gestire il pagamento della vendita: il sistema registra il prodotto venduto e aggiorna l'inventario, senza occuparsi di contanti, carte o altre modalità di pagamento.

### 10.3 Storico delle vendite

Deve essere possibile consultare le vendite dei prodotti effettuate nel tempo.

Queste informazioni saranno utilizzate anche per le statistiche.

### 10.4 Attrezzature e materiali di lavoro

Gli strumenti e i materiali utilizzati per svolgere i servizi non devono essere confusi con i prodotti destinati alla vendita.

Esempi:

- Forbici.
- Mantelle.
- Pettini.
- Attrezzature da taglio.
- Dopobarba e materiali utilizzati durante il servizio.

Questi elementi non fanno parte del catalogo dei prodotti vendibili e non devono essere inclusi nell'inventario commerciale dell'MVP.

Un'eventuale gestione separata delle attrezzature e dei materiali potrà essere valutata in futuro.

---

## 11. Statistiche e report

BarberDesk deve mettere a disposizione statistiche che aiutino il titolare a comprendere l'andamento dell'attività.

Nell'MVP questa sezione deve rimanere semplice, con priorità inferiore rispetto ad agenda, clienti e gestione operativa.

### 11.1 Statistiche sugli appuntamenti

Possibilità di consultare:

- Numero di appuntamenti.
- Appuntamenti completati.
- Appuntamenti annullati.
- No-show.
- Distribuzione degli appuntamenti per periodo.
- Appuntamenti per collaboratore.

### 11.2 Statistiche sui servizi

Possibilità di consultare:

- Servizi più richiesti.
- Numero di volte in cui è stato effettuato ciascun servizio.
- Valore dei servizi completati.
- Distribuzione dei servizi per periodo.
- Servizi effettuati dai singoli operatori.

### 11.3 Statistiche sui clienti

Possibilità di consultare:

- Numero totale di clienti.
- Nuovi clienti in un determinato periodo.
- Clienti che ritornano.
- Clienti più frequenti.
- Frequenza delle visite.

### 11.4 Statistiche sui prodotti

Possibilità di consultare:

- Prodotti più venduti.
- Quantità vendute.
- Valore delle vendite.
- Giacenze disponibili.

### 11.5 Indicatori economici

Gli indicatori economici disponibili sono quelli derivati automaticamente dalle prenotazioni e dai servizi registrati.

Non è prevista una gestione della contabilità o degli incassi effettivi.

---

## 12. Funzionalità escluse dall'MVP

Le seguenti funzionalità non devono essere sviluppate nella prima versione.

Potranno essere considerate in successive evoluzioni del prodotto.

### 12.1 Prenotazioni online

In futuro il cliente potrà:

- Consultare i servizi disponibili.
- Visualizzare gli orari liberi.
- Selezionare un operatore.
- Prenotare autonomamente.
- Ricevere una conferma della prenotazione.

Nell'MVP tutti gli appuntamenti vengono inseriti manualmente dagli utenti autorizzati.

### 12.2 Integrazione WhatsApp

Possibili evoluzioni:

- Integrazione con WhatsApp Business.
- Invio automatico di conferme.
- Promemoria degli appuntamenti.
- Gestione delle richieste di prenotazione.

Nell'MVP WhatsApp rimane un canale esterno utilizzato per concordare gli appuntamenti.

### 12.3 Notifiche automatiche

Possibili evoluzioni:

- Promemoria ai clienti.
- Conferme automatiche.
- Notifiche di modifica o annullamento.
- Notifiche ai collaboratori.

### 12.4 Marketing e fidelizzazione

Possibili evoluzioni:

- Programmi fedeltà.
- Raccolta punti.
- Promozioni.
- Comunicazioni ai clienti.
- Campagne di marketing.

### 12.5 Gift card e abbonamenti

Possibilità future di vendere buoni regalo, pacchetti di servizi e abbonamenti.

### 12.6 Commissioni dei collaboratori

Possibilità di definire percentuali o compensi per i servizi effettuati dai singoli operatori.

### 12.7 Gestione avanzata dei turni

Funzionalità più evolute per la pianificazione dei turni, la gestione delle assenze e l'organizzazione del personale.

### 12.8 Gestione fiscale e pagamenti

Sono escluse:

- Gestione della cassa.
- Registrazione dei pagamenti.
- Gestione di contanti e carte.
- Pagamenti misti.
- Rimborsi.
- Apertura e chiusura cassa.
- Integrazione POS.
- Integrazione con registratori telematici.
- Gestione fiscale e contabile.

BarberDesk non deve essere considerato un software di contabilità o un sistema di pagamento.

### 12.9 Gestione di più sedi

Possibilità futura di gestire più barber shop con personale, appuntamenti e statistiche separati.

### 12.10 Applicazione mobile

Possibile realizzazione di un'applicazione mobile dedicata ai collaboratori o ai clienti.

### 12.11 Backup ed esportazione

Backup automatici configurabili ed esportazione dei dati in formati esterni non rientrano tra le funzionalità richieste per l'MVP.

---

## 13. Struttura di navigazione dell'MVP

La navigazione principale proposta è la seguente:

| Sezione | Contenuto |
|---|---|
| Dashboard | Riepilogo giornata, prossimi appuntamenti e indicatori. |
| Agenda | Calendario giornaliero e settimanale. |
| Clienti | Anagrafica e storico clienti. |
| Servizi | Catalogo e listino delle prestazioni. |
| Collaboratori | Gestione degli operatori. |
| Orari e disponibilità | Orari settimanali, ferie, festività e chiusure. |
| Prodotti | Catalogo dei prodotti vendibili e inventario. |
| Statistiche | Report su appuntamenti, servizi, clienti e prodotti. |

L'owner avrà accesso alle funzionalità amministrative aggiuntive, ma continuerà a utilizzare le funzionalità operative come qualsiasi altro operatore.

---

## 14. Priorità funzionali dell'MVP

Le funzionalità non hanno tutte la stessa priorità.

| Priorità | Area | Obiettivo |
|---|---|---|
| Alta | Agenda | Gestire gli appuntamenti quotidiani. |
| Alta | Clienti | Creare e consultare l'anagrafica e lo storico. |
| Alta | Servizi | Gestire listino, prezzi e durate. |
| Alta | Collaboratori | Gestire gli operatori e le assegnazioni. |
| Alta | Orari e disponibilità | Evitare prenotazioni in orari non disponibili. |
| Media | Prodotti | Gestire catalogo, vendite e giacenze. |
| Media | Dashboard | Mostrare una panoramica utile della giornata. |
| Bassa | Statistiche | Consultare indicatori e report essenziali. |

La prima versione deve privilegiare il corretto funzionamento delle attività quotidiane rispetto alla quantità di funzionalità disponibili.

---

## 15. Principi guida del prodotto

Durante la progettazione e lo sviluppo di BarberDesk dovranno essere rispettati alcuni principi.

### Semplicità

Le operazioni più frequenti devono richiedere pochi passaggi.

### Centralizzazione

Le informazioni relative a clienti, appuntamenti, servizi e collaboratori devono essere disponibili in un unico sistema.

### Automazione dei dati

Le informazioni che possono essere ricavate dalle attività effettuate nel gestionale devono essere calcolate automaticamente.

L'utente non deve dover compilare manualmente dati già deducibili dallo storico.

### Coerenza

Le informazioni devono essere aggiornate in modo coerente tra le diverse sezioni.

Ad esempio, completare un appuntamento deve aggiornare automaticamente lo storico del cliente e gli indicatori relativi ai servizi completati.

### Crescita progressiva

Il sistema deve nascere semplice, ma non deve essere progettato in modo da impedire l'introduzione futura di funzionalità più avanzate.

### Priorità all'attività quotidiana

BarberDesk deve prima di tutto aiutare il barbiere a organizzare il proprio lavoro e quello dei collaboratori.

Le funzionalità amministrative e statistiche devono supportare questa finalità, senza complicare inutilmente l'utilizzo quotidiano.