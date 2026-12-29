-- =========================================================
-- SalonDesk - Semplificazione stati appuntamento
-- =========================================================
-- Rimuove lo stato CONFIRMED: gli appuntamenti confermati
-- tornano allo stato operativo unico SCHEDULED (Programmato).
-- =========================================================

ALTER TABLE public.appointments ALTER COLUMN status DROP DEFAULT;

UPDATE public.appointments
SET status = 'SCHEDULED'
WHERE status = 'CONFIRMED';

ALTER TYPE public.appointment_status RENAME TO appointment_status_old;

CREATE TYPE public.appointment_status AS ENUM (
  'SCHEDULED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW'
);

ALTER TABLE public.appointments
  ALTER COLUMN status TYPE public.appointment_status
  USING status::text::public.appointment_status;

ALTER TABLE public.appointments ALTER COLUMN status SET DEFAULT 'SCHEDULED';

DROP TYPE public.appointment_status_old;
