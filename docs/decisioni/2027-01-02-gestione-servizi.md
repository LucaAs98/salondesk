# Decisione: gestione dei servizi e impatto sugli appuntamenti

**Data:** 2027-01-02  
**Stato:** Adottata

## Contesto

La sezione Servizi permette di gestire il listino del salone in modo semplice, come per i Clienti.
Un servizio può essere già associato ad appuntamenti esistenti (anche storici): modifiche o
eliminazioni non devono compromettere prezzi, durate e storico delle prenotazioni già registrate.

Lo schema `appointment_services` conserva già uno snapshot di `service_name`, `unit_price`,
`duration_minutes` e `quantity`, con FK `service_id` verso `services` in `ON DELETE RESTRICT`.

## Decisione

1. **Campi del servizio**: nome (obbligatorio), descrizione (facoltativa), durata in minuti
   (intero > 0, max 1440), prezzo (≥ 0, max 99999999.99), stato attivo/non attivo. Non viene
   introdotta la categoria, non presente a DB.
2. **Modifica di nome, prezzo o durata**: aggiorna solo il listino (`services`). Gli appuntamenti
   esistenti mantengono nome, prezzo e durata memorizzati in `appointment_services`; le nuove
   prenotazioni usano i valori aggiornati. Nella UI di modifica è mostrato un avviso esplicito.
3. **Disattivazione** (`is_active = false`): il servizio non è più selezionabile nei nuovi
   appuntamenti (la creazione appuntamento filtra già `is_active = true`), ma resta visibile nello
   storico e negli appuntamenti esistenti. È il modo consigliato per rimuovere un servizio non più
   offerto.
4. **Eliminazione**: consentita solo per servizi mai associati ad appuntamenti. Se il servizio è
   referenziato, la FK `ON DELETE RESTRICT` blocca l'operazione (codice `23503`) e la UI mostra un
   messaggio che invita a disattivarlo.
5. **Permessi**: tutti i membri del salone possono consultare il listino; solo `OWNER` e `ADMIN`
   possono creare, modificare ed eliminare (UI in sola lettura per `STAFF` e controllo ruolo anche
   nelle Server Actions, oltre alle policy RLS esistenti).

## Conseguenze

- Lo storico degli appuntamenti e gli indicatori economici non cambiano quando il listino viene
  aggiornato.
- Non viene modificata automaticamente la durata (`ends_at`) degli appuntamenti già prenotati se
  cambia la durata del servizio.
- Eventuali modifiche ai servizi di un appuntamento già esistente restano fuori da questa fase e
  potranno essere gestite in futuro ricalcolando durata e disponibilità.

## File correlati

- `src/lib/services/{types,validation,queries,actions}.ts`
- `src/app/dashboard/services/page.tsx`
- `src/components/services/services-workspace.tsx`
