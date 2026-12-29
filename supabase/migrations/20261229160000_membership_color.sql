-- =========================================================
-- SalonDesk - Colore del collaboratore
-- =========================================================
-- Colore identificativo dell'operatore, selezionabile dalle
-- impostazioni del salone. Il valore e' un indice (1-6) della
-- palette CSS --staff-1 ... --staff-6; NULL significa che il
-- colore verra' assegnato automaticamente in base alla
-- posizione nell'elenco dei collaboratori.
-- =========================================================

ALTER TABLE public.memberships
  ADD COLUMN color_index int2;

-- Backfill: assegna i colori ciclicando sulla palette,
-- in ordine di creazione, per ogni salone.
WITH ordered AS (
  SELECT
    id,
    (ROW_NUMBER() OVER (PARTITION BY salon_id ORDER BY created_at) - 1) % 6 AS next_color
  FROM public.memberships
)
UPDATE public.memberships m
SET color_index = next_color + 1
FROM ordered o
WHERE m.id = o.id;

ALTER TABLE public.memberships
  ADD CONSTRAINT memberships_color_index_check CHECK (color_index BETWEEN 1 AND 6);
