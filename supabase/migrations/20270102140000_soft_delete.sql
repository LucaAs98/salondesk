-- =========================================================
-- SalonDesk - Soft delete per entita' con storico
-- =========================================================
-- Clienti, servizi, saloni e membership non vengono piu'
-- cancellati fisicamente dalle azioni applicative: viene
-- valorizzato deleted_at. Gli appuntamenti e lo storico
-- (appointment_services, join con customers) restano intatti.
--
-- Le membership e i servizi eliminati vengono anche
-- disattivati, cosi' le policy RLS e le query esistenti
-- smettono immediatamente di considerarli attivi.
-- =========================================================

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.salons
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS customers_salon_not_deleted_idx
  ON public.customers(salon_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS services_salon_not_deleted_idx
  ON public.services(salon_id)
  WHERE deleted_at IS NULL;

-- =========================================================
-- Helper RLS: ignorano anche le membership eliminate
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_salon_member(p_salon_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.salon_id = p_salon_id
      AND m.user_id = (SELECT auth.uid())
      AND m.is_active = true
      AND m.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.has_salon_role(
  p_salon_id uuid,
  p_roles public.membership_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.salon_id = p_salon_id
      AND m.user_id = (SELECT auth.uid())
      AND m.is_active = true
      AND m.deleted_at IS NULL
      AND m.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_membership(
  p_membership_id uuid,
  p_salon_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    public.has_salon_role(
      p_salon_id,
      ARRAY['OWNER', 'ADMIN']::public.membership_role[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.memberships m
      WHERE m.id = p_membership_id
        AND m.salon_id = p_salon_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
        AND m.deleted_at IS NULL
    );
$$;

-- =========================================================
-- RPC: eliminazione logica di un salone (solo super admin)
-- =========================================================
-- Elimina logicamente il salone e tutti i dati collegati,
-- disattivando membership e servizi. Appuntamenti e storico
-- restano nel database per eventuale ripristino/audit.

CREATE OR REPLACE FUNCTION public.admin_delete_salon(p_salon_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  UPDATE public.salons
  SET deleted_at = COALESCE(deleted_at, now())
  WHERE id = p_salon_id;

  UPDATE public.memberships
  SET deleted_at = COALESCE(deleted_at, now()),
      is_active = false
  WHERE salon_id = p_salon_id;

  UPDATE public.services
  SET deleted_at = COALESCE(deleted_at, now()),
      is_active = false
  WHERE salon_id = p_salon_id;

  UPDATE public.customers
  SET deleted_at = COALESCE(deleted_at, now())
  WHERE salon_id = p_salon_id;
END;
$$;
