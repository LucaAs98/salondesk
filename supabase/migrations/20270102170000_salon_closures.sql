-- =========================================================
-- SalonDesk - Chiusure programmate del salone
-- =========================================================
-- Tabella per gestire le chiusure del salone (ferie, festività, ecc.)
-- con controlli su appuntamenti esistenti.
-- =========================================================

CREATE TABLE public.salon_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  is_recurring boolean NOT NULL DEFAULT false,
  recurrence_rule text, -- rrule per ricorrenze (es. FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25)
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT salon_closures_valid_period CHECK (ends_at > starts_at)
);

CREATE INDEX salon_closures_salon_period_idx
  ON public.salon_closures(salon_id, starts_at, ends_at);

ALTER TABLE public.salon_closures ENABLE ROW LEVEL SECURITY;

-- Lettura: tutti i membri del salone
CREATE POLICY salon_closures_select_member
  ON public.salon_closures FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

-- Scrittura: solo OWNER/ADMIN
CREATE POLICY salon_closures_insert_admin
  ON public.salon_closures FOR INSERT TO authenticated
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

CREATE POLICY salon_closures_update_admin
  ON public.salon_closures FOR UPDATE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

CREATE POLICY salon_closures_delete_admin
  ON public.salon_closures FOR DELETE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.salon_closures TO authenticated;