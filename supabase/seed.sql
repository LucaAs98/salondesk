-- ============================================================================
-- SalonDesk - Local / Demo Seed Data
-- ============================================================================
-- Dati dimostrativi realistici per il salone "Atelier Brera Barber & Hair".
-- Eseguito automaticamente da `supabase db reset` (config.jsonc -> db.seed)
-- oppure manualmente (senza cancellare gli utenti Auth) con:
--   npx supabase db query -f supabase/seed.sql
--
-- Il seed ricrea da zero il salone demo (id fisso ...0001) con dati relativi
-- alla data odierna: clienti, servizi, orari, assenze e un calendario fitto di
-- appuntamenti generati solo nei giorni/orari di apertura e senza sovrapposizioni.
--
-- Gestione utenti Auth (nessun UUID inventato, nessun inserimento in auth.users):
--   1. Proprietario: cerca `owner@salondesk.local` in auth.users,
--      oppure usa il primo utente registrato localmente in auth.users.
--   2. Collaboratore ADMIN: cerca `marco.barber@salondesk.local` (o il secondo).
--   3. Collaboratore STAFF: cerca `luca.stylist@salondesk.local` (o il terzo).
--   Se auth.users è vuoto, il seed termina senza errori.
--   I nomi visualizzati vengono salvati in memberships.full_name; se l'utente
--   Auth non ha già `full_name` nei metadata, viene impostato anche lì
--   (solo per l'ambiente locale) così da mostrare il nome anche nell'app.
-- ============================================================================

DO $$
DECLARE
  v_salon_id uuid := '10000000-0000-4000-8000-000000000001';

  v_owner_user_id uuid;
  v_admin_user_id uuid;
  v_staff_user_id uuid;

  v_owner_name text := 'Luca Bernardi';
  v_admin_name text := 'Marco Bellini';
  v_staff_name text := 'Sofia Marini';
  v_existing_name text;

  v_owner_membership_id uuid := '10000000-0000-4000-8000-000000000011';
  v_admin_membership_id uuid := '10000000-0000-4000-8000-000000000012';
  v_staff_membership_id uuid := '10000000-0000-4000-8000-000000000013';

  v_eff_admin_membership_id uuid;
  v_eff_staff_membership_id uuid;

  v_base_day timestamp;
  v_now timestamptz := now();
  v_day_offset integer;
  v_day timestamp;
  v_dow integer;
  v_sched record;
  v_combo record;
  v_service record;
  v_cursor integer;
  v_end integer;
  v_slot_key text;
  v_rand bigint;
  v_combo_id integer;
  v_duration integer;
  v_gap integer;
  v_customer_seq integer;
  v_status public.appointment_status;
  v_status_rand bigint;
  v_starts_ts timestamptz;
  v_ends_ts timestamptz;
  v_appt_seq integer := 0;
  v_appt_id uuid;
  v_note text;
  v_notes text[] := ARRAY[
    'Cliente abituale',
    'Prima visita',
    'Confermato per messaggio',
    'Richiesta piega morbida',
    'Preferisce orario pomeridiano',
    'Usa prodotti senza siliconi',
    'Ritocco veloce',
    'Preferisce la stessa operatrice'
  ];
BEGIN
  -- --------------------------------------------------------------------------
  -- 1. Risoluzione utenti reali da auth.users
  -- --------------------------------------------------------------------------
  SELECT id INTO v_owner_user_id
  FROM auth.users
  WHERE email = 'owner@salondesk.local'
  LIMIT 1;

  IF v_owner_user_id IS NULL THEN
    SELECT id INTO v_owner_user_id
    FROM auth.users
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_owner_user_id IS NULL THEN
    RAISE NOTICE '[SalonDesk seed] Nessun utente in auth.users: seed saltato senza errori. Crea un utente di test locale (es. owner@salondesk.local) e riesegui il seed.';
    RETURN;
  END IF;

  SELECT id INTO v_admin_user_id
  FROM auth.users
  WHERE email = 'marco.barber@salondesk.local'
    AND id <> v_owner_user_id
  LIMIT 1;

  IF v_admin_user_id IS NULL THEN
    SELECT id INTO v_admin_user_id
    FROM auth.users
    WHERE id <> v_owner_user_id
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  SELECT id INTO v_staff_user_id
  FROM auth.users
  WHERE email = 'luca.stylist@salondesk.local'
    AND id <> v_owner_user_id
    AND (v_admin_user_id IS NULL OR id <> v_admin_user_id)
  LIMIT 1;

  IF v_staff_user_id IS NULL THEN
    SELECT id INTO v_staff_user_id
    FROM auth.users
    WHERE id <> v_owner_user_id
      AND (v_admin_user_id IS NULL OR id <> v_admin_user_id)
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  -- Nomi visualizzati: se l'utente ha già un full_name nei metadata lo
  -- rispettiamo, altrimenti assegniamo il nome demo e lo salviamo nei metadata.
  SELECT nullif(btrim(raw_user_meta_data->>'full_name'), '')
  INTO v_existing_name
  FROM auth.users
  WHERE id = v_owner_user_id;

  IF v_existing_name IS NOT NULL THEN
    v_owner_name := v_existing_name;
  ELSE
    UPDATE auth.users
    SET raw_user_meta_data = jsonb_set(
      coalesce(raw_user_meta_data, '{}'::jsonb),
      '{full_name}',
      to_jsonb(v_owner_name),
      true
    )
    WHERE id = v_owner_user_id;
  END IF;

  IF v_admin_user_id IS NOT NULL THEN
    SELECT nullif(btrim(raw_user_meta_data->>'full_name'), '')
    INTO v_existing_name
    FROM auth.users
    WHERE id = v_admin_user_id;

    IF v_existing_name IS NOT NULL THEN
      v_admin_name := v_existing_name;
    ELSE
      UPDATE auth.users
      SET raw_user_meta_data = jsonb_set(
        coalesce(raw_user_meta_data, '{}'::jsonb),
        '{full_name}',
        to_jsonb(v_admin_name),
        true
      )
      WHERE id = v_admin_user_id;
    END IF;
  END IF;

  IF v_staff_user_id IS NOT NULL THEN
    SELECT nullif(btrim(raw_user_meta_data->>'full_name'), '')
    INTO v_existing_name
    FROM auth.users
    WHERE id = v_staff_user_id;

    IF v_existing_name IS NOT NULL THEN
      v_staff_name := v_existing_name;
    ELSE
      UPDATE auth.users
      SET raw_user_meta_data = jsonb_set(
        coalesce(raw_user_meta_data, '{}'::jsonb),
        '{full_name}',
        to_jsonb(v_staff_name),
        true
      )
      WHERE id = v_staff_user_id;
    END IF;
  END IF;

  -- --------------------------------------------------------------------------
  -- 2. Pulizia e ricreazione del salone demo
  --    (ordine esplicito per rispettare le FK RESTRICT su servizi/clienti)
  -- --------------------------------------------------------------------------
  DELETE FROM public.appointment_services WHERE salon_id = v_salon_id;
  DELETE FROM public.appointments WHERE salon_id = v_salon_id;
  DELETE FROM public.time_off WHERE salon_id = v_salon_id;
  DELETE FROM public.staff_schedules WHERE salon_id = v_salon_id;
  DELETE FROM public.services WHERE salon_id = v_salon_id;
  DELETE FROM public.customers WHERE salon_id = v_salon_id;
  DELETE FROM public.memberships WHERE salon_id = v_salon_id;
  DELETE FROM public.salons WHERE id = v_salon_id;

  -- --------------------------------------------------------------------------
  -- 3. Salone dimostrativo (1)
  -- --------------------------------------------------------------------------
  INSERT INTO public.salons (
    id,
    name,
    slug,
    phone,
    email,
    address,
    timezone,
    created_by
  )
  VALUES (
    v_salon_id,
    'Atelier Brera Barber & Hair',
    'atelier-brera-milano',
    '+39 02 0000 0100',
    'info@atelierbrera.example.it',
    'Via Solferino 24, 20121 Milano (MI)',
    'Europe/Rome',
    v_owner_user_id
  );

  -- --------------------------------------------------------------------------
  -- 4. Collaboratori / Memberships (fino a 3, incluso il proprietario)
  -- --------------------------------------------------------------------------
  INSERT INTO public.memberships (id, salon_id, user_id, role, is_active, full_name)
  VALUES (
    v_owner_membership_id,
    v_salon_id,
    v_owner_user_id,
    'OWNER',
    true,
    v_owner_name
  );

  IF v_admin_user_id IS NOT NULL THEN
    INSERT INTO public.memberships (id, salon_id, user_id, role, is_active, full_name)
    VALUES (
      v_admin_membership_id,
      v_salon_id,
      v_admin_user_id,
      'ADMIN',
      true,
      v_admin_name
    );

    v_eff_admin_membership_id := v_admin_membership_id;
  ELSE
    v_eff_admin_membership_id := v_owner_membership_id;
    RAISE NOTICE '[SalonDesk seed] Utente collaboratore ADMIN (marco.barber@salondesk.local) non presente in auth.users: assegnazione temporanea al proprietario.';
  END IF;

  IF v_staff_user_id IS NOT NULL THEN
    INSERT INTO public.memberships (id, salon_id, user_id, role, is_active, full_name)
    VALUES (
      v_staff_membership_id,
      v_salon_id,
      v_staff_user_id,
      'STAFF',
      true,
      v_staff_name
    );

    v_eff_staff_membership_id := v_staff_membership_id;
  ELSE
    v_eff_staff_membership_id := v_eff_admin_membership_id;
    RAISE NOTICE '[SalonDesk seed] Utente collaboratore STAFF (luca.stylist@salondesk.local) non presente in auth.users: assegnazione temporanea a membership esistente.';
  END IF;

  -- --------------------------------------------------------------------------
  -- 5. Clienti italiani realistici (30)
  -- --------------------------------------------------------------------------
  INSERT INTO public.customers (id, salon_id, first_name, last_name, phone, email, notes)
  VALUES
    ('10000000-0000-4000-8000-000000000101', v_salon_id, 'Alessandro', 'Bianchi', '+39 333 000 0101', 'alessandro.bianchi@example.it', 'Preferisce taglio sfumato alto e barba corta.'),
    ('10000000-0000-4000-8000-000000000102', v_salon_id, 'Giulia', 'Moretti', '+39 333 000 0102', 'giulia.moretti@example.it', 'Capelli mossi, preferisce prodotti senza siliconi.'),
    ('10000000-0000-4000-8000-000000000103', v_salon_id, 'Lorenzo', 'Conti', '+39 333 000 0103', 'lorenzo.conti@example.it', 'Cliente abituale del sabato mattina.'),
    ('10000000-0000-4000-8000-000000000104', v_salon_id, 'Sofia', 'Rinaldi', '+39 333 000 0104', 'sofia.rinaldi@example.it', 'Balayage caldo ogni 3 mesi.'),
    ('10000000-0000-4000-8000-000000000105', v_salon_id, 'Matteo', 'Galli', '+39 333 000 0105', 'matteo.galli@example.it', 'Pelle sensibile, usare dopobarba lenitivo.'),
    ('10000000-0000-4000-8000-000000000106', v_salon_id, 'Chiara', 'Ferri', '+39 333 000 0106', 'chiara.ferri@example.it', 'Piega mossa con spazzola tonda.'),
    ('10000000-0000-4000-8000-000000000107', v_salon_id, 'Davide', 'Lombardi', '+39 333 000 0107', 'davide.lombardi@example.it', 'Taglio forbice, no macchinetta ai lati.'),
    ('10000000-0000-4000-8000-000000000108', v_salon_id, 'Francesca', 'Marchetti', '+39 333 000 0108', 'francesca.marchetti@example.it', NULL),
    ('10000000-0000-4000-8000-000000000109', v_salon_id, 'Federico', 'Esposito', '+39 333 000 0109', 'federico.esposito@example.it', 'Barba lunga da modellare a forbice.'),
    ('10000000-0000-4000-8000-000000000110', v_salon_id, 'Martina', 'De Luca', '+39 333 000 0110', 'martina.deluca@example.it', 'Richiede sempre appuntamento in pausa pranzo.'),
    ('10000000-0000-4000-8000-000000000111', v_salon_id, 'Simone', 'Romano', '+39 333 000 0111', 'simone.romano@example.it', NULL),
    ('10000000-0000-4000-8000-000000000112', v_salon_id, 'Elena', 'Fontana', '+39 333 000 0112', 'elena.fontana@example.it', 'Trattamento cute mensile.'),
    ('10000000-0000-4000-8000-000000000113', v_salon_id, 'Andrea', 'Ricci', '+39 333 000 0113', 'andrea.ricci@example.it', 'Rasatura panno caldo prima di eventi.'),
    ('10000000-0000-4000-8000-000000000114', v_salon_id, 'Valentina', 'Greco', '+39 333 000 0114', 'valentina.greco@example.it', 'Colore castano cenere 5.1.'),
    ('10000000-0000-4000-8000-000000000115', v_salon_id, 'Gabriele', 'Barbieri', '+39 333 000 0115', 'gabriele.barbieri@example.it', NULL),
    ('10000000-0000-4000-8000-000000000116', v_salon_id, 'Sara', 'Pellegrini', '+39 333 000 0116', 'sara.pellegrini@example.it', 'Preferisce olio argan a fine piega.'),
    ('10000000-0000-4000-8000-000000000117', v_salon_id, 'Tommaso', 'Caruso', '+39 333 000 0117', 'tommaso.caruso@example.it', 'Sfumatura bassa 1.5 mm.'),
    ('10000000-0000-4000-8000-000000000118', v_salon_id, 'Beatrice', 'Colombo', '+39 333 000 0118', 'beatrice.colombo@example.it', NULL),
    ('10000000-0000-4000-8000-000000000119', v_salon_id, 'Edoardo', 'Santoro', '+39 333 000 0119', 'edoardo.santoro@example.it', 'Combo taglio + barba ogni 3 settimane.'),
    ('10000000-0000-4000-8000-000000000120', v_salon_id, 'Camilla', 'Giordano', '+39 333 000 0120', 'camilla.giordano@example.it', 'Taglio bob pari.'),
    ('10000000-0000-4000-8000-000000000121', v_salon_id, 'Niccolò', 'Mancini', '+39 333 000 0121', 'niccolo.mancini@example.it', NULL),
    ('10000000-0000-4000-8000-000000000122', v_salon_id, 'Alice', 'Costa', '+39 333 000 0122', 'alice.costa@example.it', 'Schiariture naturali effetto sole.'),
    ('10000000-0000-4000-8000-000000000123', v_salon_id, 'Filippo', 'Rizzo', '+39 333 000 0123', 'filippo.rizzo@example.it', 'Preferisce appuntamento dopo le 17:30.'),
    ('10000000-0000-4000-8000-000000000124', v_salon_id, 'Giorgia', 'Leone', '+39 333 000 0124', 'giorgia.leone@example.it', NULL),
    ('10000000-0000-4000-8000-000000000125', v_salon_id, 'Pietro', 'Longo', '+39 333 000 0125', 'pietro.longo@example.it', 'Rifinitura basette e collo.'),
    ('10000000-0000-4000-8000-000000000126', v_salon_id, 'Beatrice', 'Villa', '+39 333 000 0126', 'beatrice.villa@example.it', 'Piega liscia con termoprotettore.'),
    ('10000000-0000-4000-8000-000000000127', v_salon_id, 'Stefano', 'Serra', '+39 333 000 0127', 'stefano.serra@example.it', NULL),
    ('10000000-0000-4000-8000-000000000128', v_salon_id, 'Ilaria', 'Testa', '+39 333 000 0128', 'ilaria.testa@example.it', 'Copertura ricrescita mensile.'),
    ('10000000-0000-4000-8000-000000000129', v_salon_id, 'Riccardo', 'Parisi', '+39 333 000 0129', 'riccardo.parisi@example.it', 'Usa cera opaca a tenuta media.'),
    ('10000000-0000-4000-8000-000000000130', v_salon_id, 'Veronica', 'Cattaneo', '+39 333 000 0130', 'veronica.cattaneo@example.it', 'Styling per cerimonie ed eventi.');

  -- --------------------------------------------------------------------------
  -- 6. Servizi (9 servizi con durate e prezzi differenti)
  -- --------------------------------------------------------------------------
  INSERT INTO public.services (id, salon_id, name, description, duration_minutes, price, is_active)
  VALUES
    ('10000000-0000-4000-8000-000000000201', v_salon_id, 'Taglio Uomo Classico', 'Consulenza, shampoo rinfrescante, taglio a forbice/macchinetta e styling finale.', 30, 25.00, true),
    ('10000000-0000-4000-8000-000000000202', v_salon_id, 'Taglio & Piega Donna', 'Shampoo specifico, maschera nutriente, taglio personalizzato e piega.', 45, 42.00, true),
    ('10000000-0000-4000-8000-000000000203', v_salon_id, 'Rasatura Tradizionale Panno Caldo', 'Rituale barba con panni caldi agli oli essenziali, rasatura a mano libera e balsamo.', 30, 22.00, true),
    ('10000000-0000-4000-8000-000000000204', v_salon_id, 'Rifinitura Barba & Contorni', 'Definizione linee guance e collo, regolazione lunghezza e olio idratante.', 20, 15.00, true),
    ('10000000-0000-4000-8000-000000000205', v_salon_id, 'Combo Taglio + Barba', 'Pacchetto completo taglio uomo sartoriale e rifinitura barba con panno caldo.', 45, 36.00, true),
    ('10000000-0000-4000-8000-000000000206', v_salon_id, 'Colore & Copertura Capelli', 'Colorazione professionale senza ammoniaca con trattamento post-colore.', 60, 55.00, true),
    ('10000000-0000-4000-8000-000000000207', v_salon_id, 'Schiariture / Balayage', 'Schiariture a mano libera con tonalizzante e ricostruzione protettiva.', 90, 95.00, true),
    ('10000000-0000-4000-8000-000000000208', v_salon_id, 'Trattamento Cute & Scrub', 'Detossinazione cutanea con scrub delicato, massaggio rilassante e fiala riequilibrante.', 25, 20.00, true),
    ('10000000-0000-4000-8000-000000000209', v_salon_id, 'Piega & Styling Evento', 'Lavaggio e styling elaborato per cerimonie, shooting o serate.', 35, 30.00, true);

  -- --------------------------------------------------------------------------
  -- 7. Orari settimanali collaboratori (Martedì-Sabato: day_of_week 2..6)
  --    0 = Domenica, 1 = Lunedì (chiuso), 2..6 = Mar..Sab
  -- --------------------------------------------------------------------------
  -- Proprietario: Mar-Ven 09:00-13:00 e 14:30-19:30, Sab 09:00-18:00
  INSERT INTO public.staff_schedules (id, membership_id, salon_id, day_of_week, start_minute, end_minute, is_active)
  VALUES
    ('10000000-0000-4000-8000-000000000401', v_owner_membership_id, v_salon_id, 2, 540, 780, true),
    ('10000000-0000-4000-8000-000000000402', v_owner_membership_id, v_salon_id, 2, 870, 1170, true),
    ('10000000-0000-4000-8000-000000000403', v_owner_membership_id, v_salon_id, 3, 540, 780, true),
    ('10000000-0000-4000-8000-000000000404', v_owner_membership_id, v_salon_id, 3, 870, 1170, true),
    ('10000000-0000-4000-8000-000000000405', v_owner_membership_id, v_salon_id, 4, 540, 780, true),
    ('10000000-0000-4000-8000-000000000406', v_owner_membership_id, v_salon_id, 4, 870, 1170, true),
    ('10000000-0000-4000-8000-000000000407', v_owner_membership_id, v_salon_id, 5, 540, 780, true),
    ('10000000-0000-4000-8000-000000000408', v_owner_membership_id, v_salon_id, 5, 870, 1170, true),
    ('10000000-0000-4000-8000-000000000409', v_owner_membership_id, v_salon_id, 6, 540, 1080, true);

  -- Collaboratore 2 (ADMIN): se presente come utente separato, Mar-Sab 09:30-13:00 / 15:00-19:00
  IF v_admin_user_id IS NOT NULL THEN
    INSERT INTO public.staff_schedules (id, membership_id, salon_id, day_of_week, start_minute, end_minute, is_active)
    VALUES
      ('10000000-0000-4000-8000-000000000411', v_eff_admin_membership_id, v_salon_id, 2, 570, 780, true),
      ('10000000-0000-4000-8000-000000000412', v_eff_admin_membership_id, v_salon_id, 2, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000413', v_eff_admin_membership_id, v_salon_id, 3, 570, 780, true),
      ('10000000-0000-4000-8000-000000000414', v_eff_admin_membership_id, v_salon_id, 3, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000415', v_eff_admin_membership_id, v_salon_id, 4, 570, 780, true),
      ('10000000-0000-4000-8000-000000000416', v_eff_admin_membership_id, v_salon_id, 4, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000417', v_eff_admin_membership_id, v_salon_id, 5, 570, 780, true),
      ('10000000-0000-4000-8000-000000000418', v_eff_admin_membership_id, v_salon_id, 5, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000419', v_eff_admin_membership_id, v_salon_id, 6, 540, 1080, true);
  END IF;

  -- Collaboratore 3 (STAFF): se presente come utente separato, Mer-Sab 10:00-14:00 / 15:30-19:30
  IF v_staff_user_id IS NOT NULL THEN
    INSERT INTO public.staff_schedules (id, membership_id, salon_id, day_of_week, start_minute, end_minute, is_active)
    VALUES
      ('10000000-0000-4000-8000-000000000421', v_eff_staff_membership_id, v_salon_id, 3, 600, 840, true),
      ('10000000-0000-4000-8000-000000000422', v_eff_staff_membership_id, v_salon_id, 3, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000423', v_eff_staff_membership_id, v_salon_id, 4, 600, 840, true),
      ('10000000-0000-4000-8000-000000000424', v_eff_staff_membership_id, v_salon_id, 4, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000425', v_eff_staff_membership_id, v_salon_id, 5, 600, 840, true),
      ('10000000-0000-4000-8000-000000000426', v_eff_staff_membership_id, v_salon_id, 5, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000427', v_eff_staff_membership_id, v_salon_id, 6, 540, 1110, true);
  END IF;

  -- --------------------------------------------------------------------------
  -- 8. Assenze e ferie (4)
  -- --------------------------------------------------------------------------
  v_base_day := date_trunc('day', now() AT TIME ZONE 'Europe/Rome');

  INSERT INTO public.time_off (id, membership_id, salon_id, starts_at, ends_at, reason)
  VALUES
    (
      '10000000-0000-4000-8000-000000000501',
      v_owner_membership_id,
      v_salon_id,
      (v_base_day - interval '10 days' + time '09:00') AT TIME ZONE 'Europe/Rome',
      (v_base_day - interval '10 days' + time '13:00') AT TIME ZONE 'Europe/Rome',
      'Corso di aggiornamento taglio sartoriale'
    ),
    (
      '10000000-0000-4000-8000-000000000502',
      v_eff_admin_membership_id,
      v_salon_id,
      (v_base_day + interval '8 days' + time '09:00') AT TIME ZONE 'Europe/Rome',
      (v_base_day + interval '10 days' + time '19:30') AT TIME ZONE 'Europe/Rome',
      'Ferie programmate'
    ),
    (
      '10000000-0000-4000-8000-000000000503',
      v_eff_staff_membership_id,
      v_salon_id,
      (v_base_day + interval '4 days' + time '14:30') AT TIME ZONE 'Europe/Rome',
      (v_base_day + interval '4 days' + time '19:30') AT TIME ZONE 'Europe/Rome',
      'Permesso personale pomeridiano'
    ),
    (
      '10000000-0000-4000-8000-000000000504',
      v_owner_membership_id,
      v_salon_id,
      (v_base_day + interval '18 days' + time '09:00') AT TIME ZONE 'Europe/Rome',
      (v_base_day + interval '20 days' + time '19:30') AT TIME ZONE 'Europe/Rome',
      'Chiusura ponte festivo'
    );

  -- --------------------------------------------------------------------------
  -- 9. Appuntamenti realistici e calendario fitto
  --    Generati da -14 a +21 giorni, solo nei giorni/orari di apertura dello
  --    staff, evitando sovrapposizioni e assenze. Durata = somma dei servizi.
  -- --------------------------------------------------------------------------
  DROP TABLE IF EXISTS pg_temp.seed_service_combos;

  CREATE TEMP TABLE pg_temp.seed_service_combos (
    combo_id integer PRIMARY KEY,
    service1_seq integer NOT NULL,
    service2_seq integer,
    total_duration integer NOT NULL
  ) ON COMMIT DROP;

  INSERT INTO pg_temp.seed_service_combos (
    combo_id,
    service1_seq,
    service2_seq,
    total_duration
  )
  SELECT
    c.combo_id,
    c.service1_seq,
    c.service2_seq,
    s1.duration_minutes + coalesce(s2.duration_minutes, 0)
  FROM (
    VALUES
      (1, 1, NULL),
      (2, 2, NULL),
      (3, 3, NULL),
      (4, 4, NULL),
      (5, 5, NULL),
      (6, 6, NULL),
      (7, 7, NULL),
      (8, 8, NULL),
      (9, 9, NULL),
      (10, 1, 4),
      (11, 1, 8),
      (12, 5, 8),
      (13, 6, 8)
  ) AS c(combo_id, service1_seq, service2_seq)
  JOIN public.services s1
    ON s1.id = ('10000000-0000-4000-8000-0000000002' || lpad(c.service1_seq::text, 2, '0'))::uuid
  LEFT JOIN public.services s2
    ON c.service2_seq IS NOT NULL
   AND s2.id = ('10000000-0000-4000-8000-0000000002' || lpad(c.service2_seq::text, 2, '0'))::uuid;

  FOR v_day_offset IN -14..21 LOOP
    v_day := v_base_day + make_interval(days => v_day_offset);
    v_dow := EXTRACT(DOW FROM v_day)::integer;

    -- Domenica (0) e lunedì (1) sono chiusi; escluse le festività fisse principali
    CONTINUE WHEN v_dow NOT BETWEEN 2 AND 6;
    CONTINUE WHEN (EXTRACT(MONTH FROM v_day) = 12 AND EXTRACT(DAY FROM v_day) IN (25, 26))
      OR (EXTRACT(MONTH FROM v_day) = 1 AND EXTRACT(DAY FROM v_day) = 1)
      OR (EXTRACT(MONTH FROM v_day) = 8 AND EXTRACT(DAY FROM v_day) = 15);

    FOR v_sched IN
      SELECT ss.membership_id, ss.start_minute, ss.end_minute
      FROM public.staff_schedules ss
      WHERE ss.salon_id = v_salon_id
        AND ss.day_of_week = v_dow
        AND ss.is_active = true
      ORDER BY ss.membership_id, ss.start_minute
    LOOP
      v_cursor := v_sched.start_minute
        + 10
        + mod(abs(hashtext(v_day::text || '|' || v_sched.membership_id::text)::bigint), 20)::integer;
      v_end := v_sched.end_minute;

      WHILE v_cursor <= v_end - 20 LOOP
        v_slot_key := v_day::text || '|' || v_sched.membership_id::text || '|' || v_cursor::text;
        v_rand := mod(abs(hashtext(v_slot_key)::bigint), 1000);

        -- Circa il 60% degli slot candidati viene occupato
        IF mod(v_rand, 100) >= 60 THEN
          v_cursor := v_cursor + 20;
          CONTINUE;
        END IF;

        v_combo_id := 1 + ((v_rand / 100) % 13)::integer;
        SELECT * INTO v_combo
        FROM pg_temp.seed_service_combos
        WHERE combo_id = v_combo_id;
        v_duration := v_combo.total_duration;

        IF v_cursor + v_duration > v_end THEN
          v_cursor := v_cursor + 15;
          CONTINUE;
        END IF;

        v_starts_ts := (v_day + make_interval(mins => v_cursor)) AT TIME ZONE 'Europe/Rome';
        v_ends_ts := (v_day + make_interval(mins => v_cursor + v_duration)) AT TIME ZONE 'Europe/Rome';

        IF EXISTS (
          SELECT 1
          FROM public.time_off t
          WHERE t.salon_id = v_salon_id
            AND t.membership_id = v_sched.membership_id
            AND t.starts_at < v_ends_ts
            AND t.ends_at > v_starts_ts
        ) THEN
          v_cursor := v_cursor + v_duration + 15;
          CONTINUE;
        END IF;

        v_appt_seq := v_appt_seq + 1;
        v_appt_id := ('10000000-0000-4000-8000-' || lpad(to_hex(v_appt_seq), 12, '0'))::uuid;
        v_customer_seq := 1 + ((v_appt_seq - 1) % 30);

        v_status_rand := mod(abs(hashtext('status|' || v_slot_key)::bigint), 100);
        IF v_ends_ts < v_now THEN
          IF v_status_rand < 84 THEN
            v_status := 'COMPLETED';
          ELSIF v_status_rand < 93 THEN
            v_status := 'CANCELLED';
          ELSE
            v_status := 'NO_SHOW';
          END IF;
        ELSIF v_starts_ts <= v_now THEN
          v_status := 'CONFIRMED';
        ELSIF v_status_rand < 68 THEN
          v_status := 'CONFIRMED';
        ELSE
          v_status := 'SCHEDULED';
        END IF;

        IF mod(abs(hashtext('note|' || v_slot_key)::bigint), 100) < 32 THEN
          v_note := v_notes[1 + mod(abs(hashtext('note2|' || v_slot_key)::bigint), array_length(v_notes, 1))::integer];
        ELSE
          v_note := NULL;
        END IF;

        INSERT INTO public.appointments (
          id,
          salon_id,
          customer_id,
          staff_id,
          starts_at,
          ends_at,
          status,
          notes
        )
        VALUES (
          v_appt_id,
          v_salon_id,
          ('10000000-0000-4000-8000-0000000001' || lpad(v_customer_seq::text, 2, '0'))::uuid,
          v_sched.membership_id,
          v_starts_ts,
          v_ends_ts,
          v_status,
          v_note
        );

        SELECT name, price, duration_minutes INTO v_service
        FROM public.services
        WHERE id = ('10000000-0000-4000-8000-0000000002' || lpad(v_combo.service1_seq::text, 2, '0'))::uuid;

        INSERT INTO public.appointment_services (
          id,
          salon_id,
          appointment_id,
          service_id,
          service_name,
          unit_price,
          duration_minutes,
          quantity
        )
        VALUES (
          ('20000000-0000-4000-8000-' || lpad(to_hex(v_appt_seq * 10 + 1), 12, '0'))::uuid,
          v_salon_id,
          v_appt_id,
          ('10000000-0000-4000-8000-0000000002' || lpad(v_combo.service1_seq::text, 2, '0'))::uuid,
          v_service.name,
          v_service.price,
          v_service.duration_minutes,
          1
        );

        IF v_combo.service2_seq IS NOT NULL THEN
          SELECT name, price, duration_minutes INTO v_service
          FROM public.services
          WHERE id = ('10000000-0000-4000-8000-0000000002' || lpad(v_combo.service2_seq::text, 2, '0'))::uuid;

          INSERT INTO public.appointment_services (
            id,
            salon_id,
            appointment_id,
            service_id,
            service_name,
            unit_price,
            duration_minutes,
            quantity
          )
          VALUES (
            ('20000000-0000-4000-8000-' || lpad(to_hex(v_appt_seq * 10 + 2), 12, '0'))::uuid,
            v_salon_id,
            v_appt_id,
            ('10000000-0000-4000-8000-0000000002' || lpad(v_combo.service2_seq::text, 2, '0'))::uuid,
            v_service.name,
            v_service.price,
            v_service.duration_minutes,
            1
          );
        END IF;

        v_gap := 20 + mod(abs(hashtext('gap|' || v_slot_key)::bigint), 25)::integer;
        v_cursor := v_cursor + v_duration + v_gap;
      END LOOP;
    END LOOP;
  END LOOP;

  DROP TABLE IF EXISTS pg_temp.seed_service_combos;

  RAISE NOTICE '[SalonDesk seed] Seed completato per il salone % (owner user_id=%, % appuntamenti generati).',
    v_salon_id,
    v_owner_user_id,
    v_appt_seq;
END
$$;
