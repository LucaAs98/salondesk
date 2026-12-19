-- ============================================================================
-- SalonDesk - Local Development Seed Data
-- ============================================================================
-- Destinato esclusivamente all'ambiente di sviluppo locale.
-- Eseguito automaticamente da `supabase db reset` (config.jsonc -> db.seed)
-- o manualmente con `supabase db seed`.
--
-- Gestione utenti Auth (nessun UUID inventato, nessun inserimento in auth.users):
--   1. Proprietario (obbligatorio): cerca `owner@salondesk.local` in auth.users,
--      oppure usa il primo utente registrato localmente in auth.users.
--      Se auth.users è vuoto, il seed termina senza errori (non blocca
--      `supabase db reset`).
--   2. Collaboratore 2 (ADMIN): cerca `marco.barber@salondesk.local` (o il
--      secondo utente in auth.users).
--   3. Collaboratore 3 (STAFF): cerca `luca.stylist@salondesk.local` (o il
--      terzo utente in auth.users).
--   Se i collaboratori 2 e 3 non sono ancora presenti in auth.users, gli
--   appuntamenti, gli orari e le assenze restano comunque coerenti usando le
--   membership disponibili e verranno associati correttamente rieseguendo
--   il seed dopo aver creato gli utenti.
-- ============================================================================

DO $$
DECLARE
  v_salon_id uuid := '10000000-0000-4000-8000-000000000001';

  v_owner_user_id uuid;
  v_admin_user_id uuid;
  v_staff_user_id uuid;

  v_owner_membership_id uuid := '10000000-0000-4000-8000-000000000011';
  v_admin_membership_id uuid := '10000000-0000-4000-8000-000000000012';
  v_staff_membership_id uuid := '10000000-0000-4000-8000-000000000013';

  v_eff_admin_membership_id uuid;
  v_eff_staff_membership_id uuid;

  v_base_day timestamp;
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

  -- --------------------------------------------------------------------------
  -- 2. Salone dimostrativo (1)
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
  )
  ON CONFLICT (id) DO NOTHING;

  -- --------------------------------------------------------------------------
  -- 3. Collaboratori / Memberships (fino a 3, incluso il proprietario)
  -- --------------------------------------------------------------------------
  INSERT INTO public.memberships (id, salon_id, user_id, role, is_active)
  VALUES (v_owner_membership_id, v_salon_id, v_owner_user_id, 'OWNER', true)
  ON CONFLICT (salon_id, user_id) DO NOTHING;

  SELECT id INTO v_owner_membership_id
  FROM public.memberships
  WHERE salon_id = v_salon_id AND user_id = v_owner_user_id;

  IF v_admin_user_id IS NOT NULL THEN
    INSERT INTO public.memberships (id, salon_id, user_id, role, is_active)
    VALUES (v_admin_membership_id, v_salon_id, v_admin_user_id, 'ADMIN', true)
    ON CONFLICT (salon_id, user_id) DO NOTHING;

    SELECT id INTO v_admin_membership_id
    FROM public.memberships
    WHERE salon_id = v_salon_id AND user_id = v_admin_user_id;

    v_eff_admin_membership_id := v_admin_membership_id;
  ELSE
    v_eff_admin_membership_id := v_owner_membership_id;
    RAISE NOTICE '[SalonDesk seed] Utente collaboratore ADMIN (marco.barber@salondesk.local) non presente in auth.users: assegnazione temporanea al proprietario.';
  END IF;

  IF v_staff_user_id IS NOT NULL THEN
    INSERT INTO public.memberships (id, salon_id, user_id, role, is_active)
    VALUES (v_staff_membership_id, v_salon_id, v_staff_user_id, 'STAFF', true)
    ON CONFLICT (salon_id, user_id) DO NOTHING;

    SELECT id INTO v_staff_membership_id
    FROM public.memberships
    WHERE salon_id = v_salon_id AND user_id = v_staff_user_id;

    v_eff_staff_membership_id := v_staff_membership_id;
  ELSE
    v_eff_staff_membership_id := v_eff_admin_membership_id;
    RAISE NOTICE '[SalonDesk seed] Utente collaboratore STAFF (luca.stylist@salondesk.local) non presente in auth.users: assegnazione temporanea a membership esistente.';
  END IF;

  -- --------------------------------------------------------------------------
  -- 4. Clienti italiani realistici (30)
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
    ('10000000-0000-4000-8000-000000000130', v_salon_id, 'Veronica', 'Cattaneo', '+39 333 000 0130', 'veronica.cattaneo@example.it', 'Styling per cerimonie ed eventi.')
  ON CONFLICT (id) DO NOTHING;

  -- --------------------------------------------------------------------------
  -- 5. Servizi (9 servizi con durate e prezzi differenti)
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
    ('10000000-0000-4000-8000-000000000209', v_salon_id, 'Piega & Styling Evento', 'Lavaggio e styling elaborato per cerimonie, shooting o serate.', 35, 30.00, true)
  ON CONFLICT (id) DO NOTHING;

  -- --------------------------------------------------------------------------
  -- 6. Orari settimanali collaboratori (Martedì-Sabato: day_of_week 2..6)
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
    ('10000000-0000-4000-8000-000000000409', v_owner_membership_id, v_salon_id, 6, 540, 1080, true)
  ON CONFLICT (id) DO NOTHING;

  -- Collaboratore 2 (ADMIN): se presente come utente separato, Mar-Sab 09:30-19:00
  IF v_admin_user_id IS NOT NULL THEN
    INSERT INTO public.staff_schedules (id, membership_id, salon_id, day_of_week, start_minute, end_minute, is_active)
    VALUES
      ('10000000-0000-4000-8000-000000000411', v_eff_admin_membership_id, v_salon_id, 2, 570, 810, true),
      ('10000000-0000-4000-8000-000000000412', v_eff_admin_membership_id, v_salon_id, 2, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000413', v_eff_admin_membership_id, v_salon_id, 3, 570, 810, true),
      ('10000000-0000-4000-8000-000000000414', v_eff_admin_membership_id, v_salon_id, 3, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000415', v_eff_admin_membership_id, v_salon_id, 4, 570, 810, true),
      ('10000000-0000-4000-8000-000000000416', v_eff_admin_membership_id, v_salon_id, 4, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000417', v_eff_admin_membership_id, v_salon_id, 5, 570, 810, true),
      ('10000000-0000-4000-8000-000000000418', v_eff_admin_membership_id, v_salon_id, 5, 900, 1140, true),
      ('10000000-0000-4000-8000-000000000419', v_eff_admin_membership_id, v_salon_id, 6, 540, 1080, true)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Collaboratore 3 (STAFF): se presente come utente separato, Mer-Sab 10:00-19:30
  IF v_staff_user_id IS NOT NULL THEN
    INSERT INTO public.staff_schedules (id, membership_id, salon_id, day_of_week, start_minute, end_minute, is_active)
    VALUES
      ('10000000-0000-4000-8000-000000000421', v_eff_staff_membership_id, v_salon_id, 3, 600, 840, true),
      ('10000000-0000-4000-8000-000000000422', v_eff_staff_membership_id, v_salon_id, 3, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000423', v_eff_staff_membership_id, v_salon_id, 4, 600, 840, true),
      ('10000000-0000-4000-8000-000000000424', v_eff_staff_membership_id, v_salon_id, 4, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000425', v_eff_staff_membership_id, v_salon_id, 5, 600, 840, true),
      ('10000000-0000-4000-8000-000000000426', v_eff_staff_membership_id, v_salon_id, 5, 930, 1170, true),
      ('10000000-0000-4000-8000-000000000427', v_eff_staff_membership_id, v_salon_id, 6, 540, 1110, true)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- --------------------------------------------------------------------------
  -- 7. Assenze e ferie (4)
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
    )
  ON CONFLICT (id) DO NOTHING;

  -- --------------------------------------------------------------------------
  -- 8. Appuntamenti (45 distribuiti tra passato e futuro) + righe servizi
  -- --------------------------------------------------------------------------
  DROP TABLE IF EXISTS pg_temp.seed_appointments;

  CREATE TEMP TABLE pg_temp.seed_appointments (
    seq_no integer NOT NULL,
    day_offset integer NOT NULL,
    start_hhmm text NOT NULL,
    duration_min integer NOT NULL,
    status_text text NOT NULL,
    customer_seq integer NOT NULL,
    staff_key text NOT NULL,
    notes text,
    service1_seq integer NOT NULL,
    service1_qty integer NOT NULL,
    service2_seq integer,
    service2_qty integer
  ) ON COMMIT DROP;

  INSERT INTO pg_temp.seed_appointments
  VALUES
    -- Appuntamenti passati (22: da -14 giorni a -1 giorno)
    (1,  -14, '09:30', 30, 'COMPLETED', 1,  'owner', 'Taglio regolare mensile',               1, 1, NULL, NULL),
    (2,  -14, '10:30', 45, 'COMPLETED', 2,  'admin', 'Taglio e piega classica',               2, 1, NULL, NULL),
    (3,  -14, '11:30', 45, 'COMPLETED', 3,  'staff', NULL,                                    5, 1, NULL, NULL),
    (4,  -13, '10:00', 30, 'COMPLETED', 5,  'owner', 'Panno caldo e balsamo lenitivo',        3, 1, NULL, NULL),
    (5,  -13, '15:00', 60, 'COMPLETED', 14, 'admin', 'Ritocco colore radici',                 6, 1, NULL, NULL),
    (6,  -12, '09:00', 55, 'COMPLETED', 7,  'owner', 'Taglio forbice + trattamento cute',     1, 1, 8,    1),
    (7,  -12, '16:00', 20, 'NO_SHOW',   15, 'staff', 'Cliente non presentato senza preavviso',4, 1, NULL, NULL),
    (8,  -11, '11:00', 90, 'COMPLETED', 4,  'admin', 'Balayage miele + gloss',                7, 1, NULL, NULL),
    (9,  -11, '17:00', 30, 'CANCELLED', 11, 'staff', 'Annullato dal cliente per imprevisto',  1, 1, NULL, NULL),
    (10, -10, '15:00', 45, 'COMPLETED', 19, 'admin', NULL,                                    5, 1, NULL, NULL),
    (11, -9,  '10:00', 35, 'COMPLETED', 6,  'staff', 'Piega morbida',                         9, 1, NULL, NULL),
    (12, -9,  '12:00', 30, 'COMPLETED', 13, 'owner', NULL,                                    3, 1, NULL, NULL),
    (13, -8,  '14:30', 45, 'COMPLETED', 20, 'admin', 'Bob pari con leggera scalatura',        2, 1, NULL, NULL),
    (14, -7,  '09:30', 45, 'COMPLETED', 9,  'owner', 'Barba lunga modellata',                 5, 1, NULL, NULL),
    (15, -6,  '11:00', 25, 'COMPLETED', 12, 'staff', 'Scrub cute mensile',                    8, 1, NULL, NULL),
    (16, -6,  '16:30', 60, 'COMPLETED', 28, 'admin', 'Copertura ricrescita',                  6, 1, NULL, NULL),
    (17, -5,  '10:00', 30, 'COMPLETED', 17, 'owner', NULL,                                    1, 1, NULL, NULL),
    (18, -4,  '15:30', 50, 'COMPLETED', 23, 'staff', 'Taglio + rifinitura barba',             1, 1, 4,    1),
    (19, -3,  '09:30', 45, 'COMPLETED', 16, 'admin', NULL,                                    2, 1, NULL, NULL),
    (20, -2,  '11:30', 30, 'CANCELLED', 21, 'owner', 'Spostato alla settimana prossima',      1, 1, NULL, NULL),
    (21, -2,  '17:00', 45, 'COMPLETED', 29, 'staff', 'Combo pre-weekend',                     5, 1, NULL, NULL),
    (22, -1,  '10:30', 35, 'COMPLETED', 30, 'admin', 'Styling per evento serale',             9, 1, NULL, NULL),

    -- Appuntamenti futuri (23: da oggi +1 giorno a +14 giorni)
    (23, 1,   '09:30', 30, 'CONFIRMED', 1,  'owner', 'Taglio abituale',                       1, 1, NULL, NULL),
    (24, 1,   '10:30', 45, 'CONFIRMED', 6,  'admin', NULL,                                    2, 1, NULL, NULL),
    (25, 1,   '11:30', 45, 'CONFIRMED', 3,  'staff', 'Combo taglio e barba',                  5, 1, NULL, NULL),
    (26, 1,   '15:00', 90, 'CONFIRMED', 22, 'admin', 'Schiariture naturali',                  7, 1, NULL, NULL),
    (27, 2,   '09:30', 30, 'CONFIRMED', 5,  'owner', NULL,                                    3, 1, NULL, NULL),
    (28, 2,   '11:00', 20, 'SCHEDULED', 25, 'staff', 'Rifinitura rapida',                     4, 1, NULL, NULL),
    (29, 2,   '16:00', 60, 'CONFIRMED', 14, 'admin', 'Colore 5.1',                            6, 1, NULL, NULL),
    (30, 3,   '10:00', 55, 'CONFIRMED', 7,  'owner', 'Taglio forbice + trattamento cute',     1, 1, 8,    1),
    (31, 3,   '14:30', 35, 'SCHEDULED', 10, 'staff', 'Piega veloce pausa pranzo',             9, 1, NULL, NULL),
    (32, 4,   '09:30', 45, 'CONFIRMED', 19, 'owner', NULL,                                    5, 1, NULL, NULL),
    (33, 4,   '11:30', 45, 'SCHEDULED', 18, 'admin', NULL,                                    2, 1, NULL, NULL),
    (34, 5,   '10:00', 30, 'CONFIRMED', 13, 'owner', 'Rasatura completa',                     3, 1, NULL, NULL),
    (35, 5,   '16:00', 30, 'SCHEDULED', 27, 'staff', NULL,                                    1, 1, NULL, NULL),
    (36, 6,   '09:30', 60, 'CONFIRMED', 28, 'admin', 'Ritocco colore',                        6, 1, NULL, NULL),
    (37, 6,   '15:30', 45, 'SCHEDULED', 24, 'staff', NULL,                                    2, 1, NULL, NULL),
    (38, 7,   '10:30', 45, 'CONFIRMED', 9,  'owner', 'Barba e taglio',                        5, 1, NULL, NULL),
    (39, 8,   '11:00', 25, 'SCHEDULED', 12, 'staff', 'Trattamento riequilibrante',            8, 1, NULL, NULL),
    (40, 9,   '15:00', 30, 'SCHEDULED', 21, 'owner', 'Recupero appuntamento annullato',       1, 1, NULL, NULL),
    (41, 10,  '10:00', 90, 'CONFIRMED', 4,  'admin', 'Balayage + piega',                      7, 1, NULL, NULL),
    (42, 11,  '16:30', 50, 'SCHEDULED', 23, 'staff', 'Taglio + rifinitura barba',             1, 1, 4,    1),
    (43, 12,  '09:30', 35, 'CONFIRMED', 26, 'admin', 'Piega liscia',                          9, 1, NULL, NULL),
    (44, 13,  '11:30', 30, 'SCHEDULED', 29, 'owner', NULL,                                    1, 1, NULL, NULL),
    (45, 14,  '15:30', 45, 'SCHEDULED', 30, 'admin', 'Taglio + piega pre-evento',             2, 1, NULL, NULL);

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
  SELECT
    ('10000000-0000-4000-8000-0000000003' || lpad(sa.seq_no::text, 2, '0'))::uuid,
    v_salon_id,
    ('10000000-0000-4000-8000-0000000001' || lpad(sa.customer_seq::text, 2, '0'))::uuid,
    CASE sa.staff_key
      WHEN 'owner' THEN v_owner_membership_id
      WHEN 'admin' THEN v_eff_admin_membership_id
      ELSE v_eff_staff_membership_id
    END,
    (v_base_day + make_interval(days => sa.day_offset) + sa.start_hhmm::time) AT TIME ZONE 'Europe/Rome',
    (v_base_day + make_interval(days => sa.day_offset) + sa.start_hhmm::time + make_interval(mins => sa.duration_min)) AT TIME ZONE 'Europe/Rome',
    sa.status_text::public.appointment_status,
    sa.notes
  FROM pg_temp.seed_appointments sa
  ON CONFLICT (id) DO NOTHING;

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
  SELECT
    ('10000000-0000-4000-8000-000000001' || lpad(sa.seq_no::text, 3, '0'))::uuid,
    v_salon_id,
    ('10000000-0000-4000-8000-0000000003' || lpad(sa.seq_no::text, 2, '0'))::uuid,
    s1.id,
    s1.name,
    s1.price,
    s1.duration_minutes,
    sa.service1_qty
  FROM pg_temp.seed_appointments sa
  JOIN public.services s1
    ON s1.id = ('10000000-0000-4000-8000-0000000002' || lpad(sa.service1_seq::text, 2, '0'))::uuid
  UNION ALL
  SELECT
    ('10000000-0000-4000-8000-000000002' || lpad(sa.seq_no::text, 3, '0'))::uuid,
    v_salon_id,
    ('10000000-0000-4000-8000-0000000003' || lpad(sa.seq_no::text, 2, '0'))::uuid,
    s2.id,
    s2.name,
    s2.price,
    s2.duration_minutes,
    sa.service2_qty
  FROM pg_temp.seed_appointments sa
  JOIN public.services s2
    ON sa.service2_seq IS NOT NULL
   AND s2.id = ('10000000-0000-4000-8000-0000000002' || lpad(sa.service2_seq::text, 2, '0'))::uuid
  ON CONFLICT (id) DO NOTHING;

  RAISE NOTICE '[SalonDesk seed] Seed completato per il salone % (owner user_id=%).', v_salon_id, v_owner_user_id;
END
$$;
