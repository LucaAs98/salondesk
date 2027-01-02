-- =========================================================
-- SalonDesk - Soft delete per le assenze dei dipendenti
-- =========================================================
-- Le assenze eliminate dalla sezione Dipendenti vengono
-- marcate con deleted_at e ignorate da disponibilita,
-- agenda e liste operative, mantenendo lo storico.
-- =========================================================

ALTER TABLE public.time_off
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS time_off_membership_period_active_idx
  ON public.time_off(membership_id, starts_at, ends_at)
  WHERE deleted_at IS NULL;
