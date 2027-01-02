-- =========================================================
-- SalonDesk - Super amministratori e gestione saloni
-- =========================================================
-- I super admin possono vedere/gestire tutti i saloni e le
-- relative membership, indipendentemente dal salone a cui
-- sono associati come utenti normali.
--
-- L'elenco dei super admin e' configurabile dalla tabella
-- public.super_admins (confronto per email, case-insensitive).
-- Di default sono abilitati gli account di test di Luca.
-- =========================================================

CREATE TABLE public.super_admins (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT super_admins_email_lowercase CHECK (email = lower(email))
);

ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;

-- Nessuna policy: la tabella e' accessibile solo tramite le
-- funzioni SECURITY DEFINER qui sotto (e dal service_role).
REVOKE ALL ON public.super_admins FROM anon, authenticated;

INSERT INTO public.super_admins (email)
VALUES ('luca@test.com'), ('luca@test.it')
ON CONFLICT (email) DO NOTHING;

-- =========================================================
-- HELPER: is_super_admin()
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.super_admins sa
    JOIN auth.users u ON lower(u.email) = sa.email
    WHERE u.id = (SELECT auth.uid())
      AND u.email_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- =========================================================
-- RPC: elenco utenti (solo super admin)
-- =========================================================

CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (id uuid, email text, full_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    u.id,
    u.email::text,
    nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), '') AS full_name
  FROM auth.users u
  WHERE public.is_super_admin()
  ORDER BY lower(u.email);
$$;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

-- =========================================================
-- RPC: eliminazione completa di un salone (solo super admin)
-- =========================================================
-- Le FK con ON DELETE RESTRICT tra appointments/customers e
-- appointments/services richiedono un ordine esplicito di
-- cancellazione. La funzione esegue tutto in modo atomico.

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

  DELETE FROM public.appointment_services WHERE salon_id = p_salon_id;
  DELETE FROM public.appointments WHERE salon_id = p_salon_id;
  DELETE FROM public.time_off WHERE salon_id = p_salon_id;
  DELETE FROM public.staff_schedules WHERE salon_id = p_salon_id;
  DELETE FROM public.services WHERE salon_id = p_salon_id;
  DELETE FROM public.customers WHERE salon_id = p_salon_id;
  DELETE FROM public.memberships WHERE salon_id = p_salon_id;
  DELETE FROM public.salons WHERE id = p_salon_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_salon(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_salon(uuid) TO authenticated;

-- =========================================================
-- RLS: accesso completo ai super admin
-- =========================================================

CREATE POLICY salons_select_super_admin
  ON public.salons FOR SELECT TO authenticated
  USING (public.is_super_admin());

CREATE POLICY salons_update_super_admin
  ON public.salons FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY salons_delete_super_admin
  ON public.salons FOR DELETE TO authenticated
  USING (public.is_super_admin());

CREATE POLICY memberships_select_super_admin
  ON public.memberships FOR SELECT TO authenticated
  USING (public.is_super_admin());

CREATE POLICY memberships_insert_super_admin
  ON public.memberships FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY memberships_update_super_admin
  ON public.memberships FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY memberships_delete_super_admin
  ON public.memberships FOR DELETE TO authenticated
  USING (public.is_super_admin());
